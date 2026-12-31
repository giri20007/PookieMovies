import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import nodemailer from "nodemailer";
import { getMongoDb, isMongoConfigured, pingMongo } from "./mongoServer";

const REDIS_URL = (process.env.UPSTASH_REDIS_REST_URL || "").trim();
const REDIS_TOKEN = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
const GMAIL_USER = (process.env.GMAIL_USER || process.env.SMTP_USER || "").trim();
const GMAIL_APP_PASSWORD = (
  process.env.GMAIL_APP_PASSWORD ||
  process.env.GMAIL_PASS ||
  process.env.SMTP_PASS ||
  ""
)
  .replace(/\s+/g, "")
  .trim();
const RESEND_API_KEY = (process.env.RESEND_API_KEY || "").trim();
const RESEND_FROM = (process.env.RESEND_FROM || "PookieM <onboarding@resend.dev>").trim();

export const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();
export const GOOGLE_CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET || "").trim();

export const SESSION_COOKIE = "pookiem_session";
export const OAUTH_STATE_COOKIE = "pookiem_oauth_state";
export const OAUTH_NEXT_COOKIE = "pookiem_oauth_next";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

export interface UserPreferences {
  favoriteGenres: string[];
  preferredLanguages: string[];
  defaultQuality: "auto" | "1080p" | "720p";
  autoplayNext: boolean;
  defaultRole: "pookie" | "poriki";
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  avatarBg: string;
  avatarIcon: string;
  bio: string;
  authProviders: ("email" | "google")[];
  passwordHash?: string;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  preferences: UserPreferences;
  watchlist: any[];
  continueWatching: any[];
  roomsCreatedCount?: number;
  watchSeconds?: number;
  createdAt: number;
  updatedAt: number;
}

export type SafeUser = Omit<UserRecord, "passwordHash">;

export const DEFAULT_PREFERENCES: UserPreferences = {
  favoriteGenres: [],
  preferredLanguages: ["English"],
  defaultQuality: "auto",
  autoplayNext: true,
  defaultRole: "pookie",
};

const AVATAR_COLORS = ["#ff4d7c", "#1b0a12", "#ec4899", "#8b5cf6", "#f59e0b", "#10b981"];

function getSecret(): string {
  // Fail closed: AUTH_SECRET only. Never derive the signing secret from a
  // database URI or Redis token — if those leak, sessions could be forged.
  const raw = (process.env.AUTH_SECRET || "").trim();
  if (!raw) {
    throw new Error(
      "AUTH_SECRET is not configured. Add AUTH_SECRET in Vercel Environment Variables."
    );
  }
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function isRedisConfigured(): boolean {
  return Boolean(REDIS_URL && REDIS_TOKEN);
}

export function isDbConfigured(): boolean {
  return isMongoConfigured() || isRedisConfigured();
}

export function isGoogleConfigured(): boolean {
  return Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);
}

export function isEmailOtpConfigured(): boolean {
  return Boolean((GMAIL_USER && GMAIL_APP_PASSWORD) || RESEND_API_KEY);
}

// Local dev memory store fallback if neither MongoDB nor Redis vars are set outside production
const globalMem = globalThis as unknown as {
  __pookiemMemStore?: Map<string, { val: string; exp?: number }>;
};

function getMemStore() {
  if (!globalMem.__pookiemMemStore) {
    globalMem.__pookiemMemStore = new Map();
  }
  return globalMem.__pookiemMemStore;
}

export async function pingRedis(): Promise<boolean> {
  if (isMongoConfigured()) {
    const m = await pingMongo();
    return m.ok;
  }
  if (!isRedisConfigured()) return false;
  try {
    const res = await fetch(REDIS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["PING"]),
      cache: "no-store",
    });
    if (!res.ok) return false;
    const json = await res.json();
    return json?.result === "PONG";
  } catch {
    return false;
  }
}

export async function pingDatabase(): Promise<{
  ok: boolean;
  provider: "mongodb" | "redis" | "memory";
  error?: string;
}> {
  if (isMongoConfigured()) {
    const m = await pingMongo();
    return { ok: m.ok, provider: "mongodb", error: m.error };
  }
  if (isRedisConfigured()) {
    const rOk = await pingRedis();
    return {
      ok: rOk,
      provider: "redis",
      ...(rOk ? {} : { error: "Upstash Redis unreachable." }),
    };
  }
  return {
    ok: process.env.NODE_ENV !== "production",
    provider: "memory",
    error: "Add MONGODB_URI in Vercel Environment Variables.",
  };
}

export async function storeGet(key: string): Promise<string | null> {
  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      if (!db) return null;
      const doc = await db.collection("kv_store").findOne({ key });
      if (!doc) return null;
      if (doc.expiresAt && new Date(doc.expiresAt).getTime() <= Date.now()) {
        await db.collection("kv_store").deleteOne({ key }).catch(() => {});
        return null;
      }
      return typeof doc.val === "string" ? doc.val : null;
    } catch {
      return null;
    }
  }
  if (isRedisConfigured()) {
    try {
      const res = await fetch(REDIS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${REDIS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["GET", key]),
        cache: "no-store",
      });
      if (!res.ok) return null;
      const json = await res.json();
      if (json?.error) return null;
      return typeof json.result === "string" ? json.result : null;
    } catch {
      return null;
    }
  }
  const entry = getMemStore().get(key);
  if (!entry) return null;
  if (entry.exp && Date.now() > entry.exp) {
    getMemStore().delete(key);
    return null;
  }
  return entry.val;
}

export async function storeSet(key: string, val: string, ttlSeconds?: number): Promise<boolean> {
  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      if (!db) return false;
      const expiresAt = ttlSeconds
        ? new Date(Date.now() + ttlSeconds * 1000)
        : null;
      await db.collection("kv_store").updateOne(
        { key },
        expiresAt
          ? { $set: { key, val, expiresAt, updatedAt: new Date() } }
          : {
              $set: { key, val, updatedAt: new Date() },
              $unset: { expiresAt: "" },
            },
        { upsert: true }
      );
      return true;
    } catch {
      return false;
    }
  }
  if (isRedisConfigured()) {
    try {
      const cmd = ttlSeconds ? ["SET", key, val, "EX", ttlSeconds] : ["SET", key, val];
      const res = await fetch(REDIS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${REDIS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(cmd),
        cache: "no-store",
      });
      if (!res.ok) return false;
      const json = await res.json();
      return !json?.error && json?.result === "OK";
    } catch {
      return false;
    }
  }
  getMemStore().set(key, {
    val,
    exp: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
  });
  return true;
}

export async function storeDel(key: string): Promise<void> {
  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      await db?.collection("kv_store").deleteOne({ key });
    } catch {}
    return;
  }
  if (isRedisConfigured()) {
    try {
      await fetch(REDIS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${REDIS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["DEL", key]),
        cache: "no-store",
      });
    } catch {}
    return;
  }
  getMemStore().delete(key);
}

// Atomic counter with TTL. Returns new count, or null if store unavailable.
// Used for OTP attempts and rate limits so parallel requests cannot race past a limit.
export async function storeIncrement(
  key: string,
  ttlSeconds: number
): Promise<number | null> {
  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      if (!db) return null;
      const col = db.collection("kv_store");
      const now = new Date();
      const inc = async () => {
        const raw: any = await col.findOneAndUpdate(
          { key, expiresAt: { $gt: now } },
          { $inc: { count: 1 }, $set: { updatedAt: now } },
          { returnDocument: "after" }
        );
        const doc = raw?.value ?? raw;
        return typeof doc?.count === "number" ? doc.count : null;
      };
      const existing = await inc();
      if (existing !== null) return existing;
      try {
        await col.updateOne(
          { key },
          {
            $set: {
              key,
              count: 1,
              expiresAt: new Date(Date.now() + ttlSeconds * 1000),
              updatedAt: now,
            },
            $unset: { val: "" },
          },
          { upsert: true }
        );
        return 1;
      } catch {
        // Another request created the counter first; increment that one.
        return await inc();
      }
    } catch {
      return null;
    }
  }
  if (isRedisConfigured()) {
    try {
      const cmd = async (args: any[]) => {
        const res = await fetch(REDIS_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${REDIS_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(args),
          cache: "no-store",
        });
        if (!res.ok) return null;
        const json = await res.json();
        return json?.error ? null : json?.result;
      };
      const count = await cmd(["INCR", key]);
      if (typeof count !== "number") return null;
      if (count === 1) await cmd(["EXPIRE", key, ttlSeconds]);
      return count;
    } catch {
      return null;
    }
  }
  const mem = getMemStore();
  const entry = mem.get(key);
  const count =
    entry && (!entry.exp || Date.now() <= entry.exp)
      ? Number(entry.val || "0") + 1
      : 1;
  mem.set(key, {
    val: String(count),
    exp:
      entry && entry.exp && Date.now() <= entry.exp
        ? entry.exp
        : Date.now() + ttlSeconds * 1000,
  });
  return count;
}

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for") || "";
  const first = fwd.split(",")[0]?.trim();
  return first || req.headers.get("x-real-ip")?.trim() || "unknown";
}

// Fixed-window rate limit using the atomic counter. Fail-open on store
// error (returns true) so a store outage does not lock everyone out of
// login; OTP attempt counting itself stays fail-closed in verify-otp.
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const count = await storeIncrement(`pookiem_rl_${key}`, windowSeconds);
  if (count === null) {
    console.warn("rate limit store unavailable, allowing request", key);
    return true;
  }
  return count <= limit;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, hex] = storedHash.split(":");
  if (!salt || !hex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const target = Buffer.from(hex, "hex");
    if (derived.length !== target.length) return false;
    return crypto.timingSafeEqual(derived, target);
  } catch {
    return false;
  }
}

export function hashOtp(email: string, purpose: string, code: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${purpose}:${normalizeEmail(email)}:${code.trim()}`)
    .digest("hex");
}

export function safeCompareHex(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, "hex");
    const bufB = Buffer.from(b, "hex");
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export interface SignedOtpChallenge {
  email: string;
  purpose: "signup" | "login" | "reset";
  codeHash: string;
  pendingName?: string;
  pendingPasswordHash?: string;
  expiresAt: number;
}

export function createOtpChallengeToken(record: SignedOtpChallenge): string {
  const payload = Buffer.from(JSON.stringify(record)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyOtpChallengeToken(token: string): SignedOtpChallenge | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed?.email || !parsed?.codeHash || typeof parsed.expiresAt !== "number") {
      return null;
    }
    return parsed as SignedOtpChallenge;
  } catch {
    return null;
  }
}

export function signSessionToken(uid: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed?.uid || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return String(parsed.uid);
  } catch {
    return null;
  }
}

export async function createOAuthState(nextPath: string): Promise<string> {
  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
  const nonce = crypto.randomBytes(16).toString("hex");
  const storedInRedis = await storeSet(`pookiem_oauth_nonce_${nonce}`, "1", 600);
  const payload = Buffer.from(
    JSON.stringify({
      n: nonce,
      next: safeNext,
      exp: Date.now() + 10 * 60 * 1000,
      r: storedInRedis ? 1 : 0,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export async function verifyAndConsumeOAuthState(
  stateToken: string
): Promise<{ valid: boolean; next: string }> {
  const parts = stateToken.split(".");
  if (parts.length !== 2) return { valid: false, next: "/" };
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return { valid: false, next: "/" };
    }
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed?.n || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return { valid: false, next: "/" };
    }
    const safeNext =
      typeof parsed.next === "string" &&
      parsed.next.startsWith("/") &&
      !parsed.next.startsWith("//")
        ? parsed.next
        : "/";

    if (parsed.r === 1) {
      const nonceKey = `pookiem_oauth_nonce_${String(parsed.n)}`;
      const exists = await storeGet(nonceKey);
      if (!exists) return { valid: false, next: safeNext };
      await storeDel(nonceKey);
    }

    return { valid: true, next: safeNext };
  } catch {
    return { valid: false, next: "/" };
  }
}

export function toSafeUser(user: UserRecord): SafeUser {
  const { passwordHash: _omit, ...rest } = user;
  return {
    ...rest,
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(rest.preferences || {}),
    },
    watchlist: Array.isArray(rest.watchlist) ? rest.watchlist : [],
    continueWatching: Array.isArray(rest.continueWatching) ? rest.continueWatching : [],
    roomsCreatedCount: typeof rest.roomsCreatedCount === "number" ? rest.roomsCreatedCount : 0,
    watchSeconds: typeof rest.watchSeconds === "number" ? rest.watchSeconds : 0,
  };
}

export async function getUserById(uid: string): Promise<UserRecord | null> {
  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      if (!db) return null;
      const doc = await db
        .collection<UserRecord>("users")
        .findOne({ id: uid }, { projection: { _id: 0 } });
      return (doc as UserRecord | null) || null;
    } catch {
      return null;
    }
  }
  const raw = await storeGet(`pookiem_user_${uid}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserRecord;
  } catch {
    return null;
  }
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  const norm = normalizeEmail(email);
  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      if (!db) return null;
      const doc = await db
        .collection<UserRecord>("users")
        .findOne({ email: norm }, { projection: { _id: 0 } });
      return (doc as UserRecord | null) || null;
    } catch {
      return null;
    }
  }
  const uid = await storeGet(`pookiem_email_${norm}`);
  if (!uid) return null;
  return getUserById(uid);
}

export async function saveUser(user: UserRecord): Promise<UserRecord> {
  const updated: UserRecord = {
    ...user,
    email: normalizeEmail(user.email),
    updatedAt: Date.now(),
  };
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    if (!db) throw new Error("MongoDB unavailable.");
    await db
      .collection<UserRecord>("users")
      .updateOne({ id: updated.id }, { $set: updated }, { upsert: true });
    return updated;
  }
  await storeSet(`pookiem_user_${updated.id}`, JSON.stringify(updated));
  await storeSet(`pookiem_email_${updated.email}`, updated.id);
  return updated;
}

export function createNewUserRecord(params: {
  email: string;
  name: string;
  provider: "email" | "google";
  passwordHash?: string;
  avatarUrl?: string | null;
  emailVerified: boolean;
}): UserRecord {
  const uid = `u_${crypto.randomBytes(10).toString("hex")}`;
  const colorIdx = crypto.randomInt(0, AVATAR_COLORS.length);
  const cleanName = params.name.trim().slice(0, 32) || params.email.split("@")[0] || "Pookie";

  return {
    id: uid,
    email: normalizeEmail(params.email),
    name: cleanName,
    avatarUrl: params.avatarUrl || null,
    avatarBg: AVATAR_COLORS[colorIdx],
    avatarIcon: "bow",
    bio: "",
    authProviders: [params.provider],
    ...(params.passwordHash ? { passwordHash: params.passwordHash } : {}),
    emailVerified: params.emailVerified,
    onboardingCompleted: false,
    preferences: { ...DEFAULT_PREFERENCES },
    watchlist: [],
    continueWatching: [],
    roomsCreatedCount: 0,
    watchSeconds: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export async function getAuthenticatedUser(): Promise<UserRecord | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const uid = verifySessionToken(token);
  if (!uid) return null;
  return getUserById(uid);
}

export function buildSessionCookieOptions(req?: NextRequest) {
  const isProd =
    process.env.NODE_ENV === "production" ||
    req?.headers.get("x-forwarded-proto") === "https";
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProd,
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  };
}

export function getPublicOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  if (host) return `${proto}://${host}`;
  return new URL(req.url).origin;
}

export async function sendOtpEmail(params: {
  toEmail: string;
  code: string;
  purpose: "signup" | "login" | "reset";
  recipientName?: string;
}): Promise<{ ok: boolean; error?: string; missingConfig?: boolean }> {
  if (!isEmailOtpConfigured()) {
    return {
      ok: false,
      missingConfig: true,
      error:
        "Email OTP delivery is not configured yet. Add GMAIL_USER and GMAIL_APP_PASSWORD in Vercel or sign in with Google.",
    };
  }

  const subjectMap = {
    signup: "Your PookieM verification code",
    login: "Your PookieM sign-in code",
    reset: "Reset your PookieM password",
  };

  const titleMap = {
    signup: "Verify your email",
    login: "One-time sign-in code",
    reset: "Reset your password",
  };

  const nameGreeting = params.recipientName
    ? `Hi ${params.recipientName.replace(/[<>&"]/g, "")},`
    : "Hey there,";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#f7dce6; padding:32px 16px; color:#1b0a12;">
      <div style="max-width:440px; margin:0 auto; background:#fffafc; border:2px solid #1b0a12; border-radius:24px; padding:28px;">
        <div style="font-size:22px; font-weight:800; letter-spacing:0.5px; margin-bottom:8px;">
          Pookie<span style="color:#ff4d7c;">M</span>
        </div>
        <h1 style="font-size:20px; margin:0 0 12px 0; color:#1b0a12;">${titleMap[params.purpose]}</h1>
        <p style="font-size:14px; line-height:1.5; margin:0 0 20px 0; color:#1b0a12;">
          ${nameGreeting} enter the 6-digit verification code below. It expires in 10 minutes.
        </p>
        <div style="background:#fcebf1; border:2px solid #1b0a12; border-radius:16px; padding:16px; text-align:center; font-family:monospace; font-size:30px; font-weight:800; letter-spacing:8px; color:#1b0a12;">
          ${params.code}
        </div>
        <p style="font-size:12px; color:#6b4c5a; margin:20px 0 0 0;">
          If you didn't request this code, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  // Prefer user's Gmail SMTP App Password (works for any recipient with no custom domain needed)
  if (GMAIL_USER && GMAIL_APP_PASSWORD) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: GMAIL_USER,
          pass: GMAIL_APP_PASSWORD,
        },
      });
      await transporter.sendMail({
        from: `PookieM <${GMAIL_USER}>`,
        to: params.toEmail,
        subject: subjectMap[params.purpose],
        html,
      });
      return { ok: true };
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || "Gmail SMTP failed to send verification email.",
      };
    }
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: RESEND_FROM,
        to: [params.toEmail],
        subject: subjectMap[params.purpose],
        html,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return {
        ok: false,
        error: `Could not send verification email (${res.status}): ${text.slice(0, 120)}`,
      };
    }

    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || "Failed to reach email service" };
  }
}
