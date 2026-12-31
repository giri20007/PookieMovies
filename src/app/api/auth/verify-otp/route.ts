import { NextRequest, NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  checkRateLimit,
  getClientIp,
  createNewUserRecord,
  getUserByEmail,
  hashOtp,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  pingDatabase,
  safeCompareHex,
  saveUser,
  signSessionToken,
  storeDel,
  storeGet,
  storeIncrement,
  toSafeUser,
  verifyOtpChallengeToken,
} from "../../../../lib/authServer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = normalizeEmail(String(body.email || ""));
    const code = String(body.code || "").replace(/\s+/g, "");
    const purpose = (body.purpose === "login" || body.purpose === "reset"
      ? body.purpose
      : "signup") as "signup" | "login" | "reset";
    const newPassword = String(body.newPassword || "");

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Enter the 6-digit verification code." },
        { status: 400 }
      );
    }
    if (purpose === "reset" && newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const verifyOk = await checkRateLimit(
      `otp_verify_${getClientIp(req)}_${email}`,
      20,
      3600
    );
    if (!verifyOk) {
      return NextResponse.json(
        { error: "Too many verification attempts. Try again later." },
        { status: 429 }
      );
    }

    const otpKey = `pookiem_otp_${purpose}_${email}`;
    const raw = await storeGet(otpKey);
    let otpRecord: any = null;
    let fromRedis = false;

    if (raw) {
      otpRecord = JSON.parse(raw);
      fromRedis = true;
    } else if (typeof body.otpToken === "string" && body.otpToken) {
      const verifiedToken = verifyOtpChallengeToken(body.otpToken);
      if (
        verifiedToken &&
        verifiedToken.email === email &&
        verifiedToken.purpose === purpose
      ) {
        otpRecord = { ...verifiedToken };
      }
    }

    if (!otpRecord) {
      return NextResponse.json(
        { error: "Verification code expired or not found. Request a new code." },
        { status: 400 }
      );
    }

    if (Date.now() > Number(otpRecord.expiresAt || 0)) {
      if (fromRedis) await storeDel(otpKey);
      return NextResponse.json(
        { error: "Verification code has expired. Request a new one." },
        { status: 400 }
      );
    }

    // Count EVERY verify attempt server-side, keyed by this exact code.
    // This also covers the signed-token fallback: deleting the stored OTP
    // record can no longer reset the counter and reopen guessing.
    // Increment happens before comparing, so parallel guesses cannot race.
    const attemptsKey = `pookiem_otp_attempts_${purpose}_${email}_${String(
      otpRecord.codeHash || ""
    ).slice(0, 24)}`;
    const ttlLeft = Math.max(
      60,
      Math.ceil((Number(otpRecord.expiresAt || 0) - Date.now()) / 1000)
    );
    const attemptCount = await storeIncrement(attemptsKey, ttlLeft);
    if (attemptCount === null) {
      // Fail closed: never verify a code when attempts cannot be counted.
      return NextResponse.json(
        { error: "Verification unavailable right now. Try again shortly." },
        { status: 503 }
      );
    }
    if (attemptCount > 5) {
      if (fromRedis) await storeDel(otpKey);
      return NextResponse.json(
        { error: "Too many wrong attempts. Request a new verification code." },
        { status: 429 }
      );
    }

    const incomingHash = hashOtp(email, purpose, code);
    if (!safeCompareHex(incomingHash, String(otpRecord.codeHash || ""))) {
      const triesLeft = Math.max(0, 5 - attemptCount);
      return NextResponse.json(
        {
          error: `Incorrect code (${triesLeft} ${
            triesLeft === 1 ? "try" : "tries"
          } left).`,
        },
        { status: 400 }
      );
    }

    if (process.env.NODE_ENV === "production") {
      const dbStatus = await pingDatabase();
      if (!dbStatus.ok) {
        return NextResponse.json(
          {
            error:
              dbStatus.error ||
              "Database connection unavailable: check MONGODB_URI in Vercel.",
          },
          { status: 503 }
        );
      }
    }

    // Code verified cleanly — consume OTP
    if (fromRedis) await storeDel(otpKey);
    await storeDel(attemptsKey);
    await storeDel(`pookiem_otp_rl_${purpose}_${email}`);

    let user = await getUserByEmail(email);

    if (purpose === "signup") {
      if (!user) {
        user = createNewUserRecord({
          email,
          name: otpRecord.pendingName || email.split("@")[0],
          provider: "email",
          passwordHash: otpRecord.pendingPasswordHash,
          emailVerified: true,
        });
      } else {
        user.name = otpRecord.pendingName || user.name;
        user.passwordHash = otpRecord.pendingPasswordHash || user.passwordHash;
        user.emailVerified = true;
        if (!user.authProviders.includes("email")) {
          user.authProviders.push("email");
        }
      }
      user = await saveUser(user);
    } else if (purpose === "login") {
      if (!user) {
        return NextResponse.json(
          { error: "No account found for this email." },
          { status: 404 }
        );
      }
      user.emailVerified = true;
      if (!user.authProviders.includes("email")) {
        user.authProviders.push("email");
      }
      user = await saveUser(user);
    } else if (purpose === "reset") {
      if (!user) {
        return NextResponse.json(
          { error: "No account found for this email." },
          { status: 404 }
        );
      }
      user.passwordHash = hashPassword(newPassword);
      user.emailVerified = true;
      if (!user.authProviders.includes("email")) {
        user.authProviders.push("email");
      }
      user = await saveUser(user);
    }

    if (!user) {
      return NextResponse.json({ error: "Account could not be loaded." }, { status: 500 });
    }

    const token = signSessionToken(user.id);
    const res = NextResponse.json({ ok: true, user: toSafeUser(user) });
    res.cookies.set({
      ...buildSessionCookieOptions(req),
      value: token,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid verification request." }, { status: 400 });
  }
}
