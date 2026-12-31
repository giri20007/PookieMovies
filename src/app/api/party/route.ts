import { NextRequest, NextResponse } from "next/server";
import { getMongoDb, isMongoConfigured } from "../../../lib/mongoServer";

const REDIS_URL = (process.env.UPSTASH_REDIS_REST_URL || "").trim();
const REDIS_TOKEN = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();

async function redisCmd(args: any[]) {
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
  return json.result;
}

const MAX_BODY_BYTES = 32 * 1024;
const MAX_MEMBERS = 20;

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0]?.trim() || req.headers.get("x-real-ip")?.trim() || "unknown";
}

// Fixed-window counter in the same Mongo/Redis the room state uses.
// Fail-open on store error so Watch Together keeps working.
async function partyRateOk(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  try {
    if (isMongoConfigured()) {
      const db = await getMongoDb();
      if (!db) return true;
      const col = db.collection("kv_store");
      const now = new Date();
      const raw: any = await col.findOneAndUpdate(
        { key, expiresAt: { $gt: now } },
        { $inc: { count: 1 }, $set: { updatedAt: now } },
        { returnDocument: "after" }
      );
      const doc = raw?.value ?? raw;
      if (typeof doc?.count === "number") return doc.count <= limit;
      await col.updateOne(
        { key },
        { $set: { key, count: 1, expiresAt: new Date(Date.now() + windowSeconds * 1000), updatedAt: now }, $unset: { val: "" } },
        { upsert: true }
      );
      return true;
    }
    if (REDIS_URL && REDIS_TOKEN) {
      const count = await redisCmd(["INCR", key]);
      if (typeof count !== "number") return true;
      if (count === 1) await redisCmd(["EXPIRE", key, windowSeconds]);
      return count <= limit;
    }
  } catch {}
  return true;
}

function capStrings(obj: any, maxLen: number): any {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
  const out: any = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = typeof v === "string" ? v.slice(0, maxLen) : v;
  }
  return out;
}

function cappedField(value: any, maxBytes = 8192): any {
  try {
    return JSON.stringify(value).length <= maxBytes ? value : undefined;
  } catch {
    return undefined;
  }
}

function mergeRoomState(existing: any, body: any) {
  const members = { ...(existing.members || {}) };
  if (body.member && typeof body.member.id === "string") {
    const id = body.member.id.slice(0, 64);
    // Cap room size: existing members can update, new ones stop at the cap.
    if (members[id] || Object.keys(members).length < MAX_MEMBERS) {
      members[id] = capStrings({ ...body.member, id }, 200);
    }
  }
  const mascots = { ...(existing.mascots || {}) };
  if (body.mascotPose && typeof body.mascotPose.senderId === "string") {
    const sid = body.mascotPose.senderId.slice(0, 64);
    if (mascots[sid] || Object.keys(mascots).length < MAX_MEMBERS) {
      mascots[sid] = capStrings({ ...body.mascotPose, senderId: sid }, 200);
    }
  }
  const movie = body.movie !== undefined ? cappedField(body.movie) : undefined;
  const playback =
    body.playback !== undefined ? cappedField(body.playback) : undefined;
  return {
    ...existing,
    ...(movie !== undefined ? { movie } : {}),
    ...(playback !== undefined ? { playback } : {}),
    ...(body.navTarget !== undefined
      ? { navTarget: cappedField(body.navTarget, 2048) }
      : {}),
    ...(body.partnerControl !== undefined
      ? { partnerControl: cappedField(body.partnerControl, 2048) }
      : {}),
    members,
    mascots,
    messages: body.message
      ? [...(existing.messages || []), capStrings(body.message, 500)].slice(-60)
      : existing.messages || [],
    reactions: body.reaction
      ? [...(existing.reactions || []), capStrings(body.reaction, 200)].slice(-20)
      : existing.reactions || [],
    updatedAt: Date.now(),
  };
}

export async function GET(req: NextRequest) {
  const room = (new URL(req.url).searchParams.get("room") || "")
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");

  if (!room || room.length < 4 || room.length > 32) {
    return NextResponse.json({ error: "Missing room" }, { status: 400 });
  }
  if (!(await partyRateOk(`pookiem_rl_party_get_${clientIp(req)}_${room}`, 240, 60))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      if (db) {
        const doc = await db
          .collection("party_rooms")
          .findOne({ room }, { projection: { _id: 0, expiresAt: 0, room: 0 } });
        return NextResponse.json({ mode: "cloud", state: doc || null });
      }
    } catch {
      return NextResponse.json({ mode: "p2p" });
    }
  }

  if (!REDIS_URL || !REDIS_TOKEN) {
    return NextResponse.json({ mode: "p2p" });
  }

  try {
    const raw = await redisCmd(["GET", `pookiem_party_${room}`]);
    const state = raw ? JSON.parse(raw) : null;
    return NextResponse.json({ mode: "cloud", state });
  } catch {
    return NextResponse.json({ mode: "p2p" });
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request too large" }, { status: 413 });
    }
    const body = JSON.parse(rawBody || "{}");
    const room = String(body.room || "")
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    if (!room || room.length < 4 || room.length > 32) {
      return NextResponse.json({ error: "Missing room" }, { status: 400 });
    }
    const ip = clientIp(req);
    if (!(await partyRateOk(`pookiem_rl_party_post_${ip}_${room}`, 120, 60))) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    if (isMongoConfigured()) {
      try {
        const db = await getMongoDb();
        if (db) {
          const foundDoc = await db
            .collection("party_rooms")
            .findOne({ room }, { projection: { _id: 0, expiresAt: 0, room: 0 } });
          const existing = foundDoc || {
            messages: [],
            reactions: [],
            members: {},
            mascots: {},
          };
          const isNewRoom = !foundDoc;
          if (
            isNewRoom &&
            !(await partyRateOk(`pookiem_rl_party_create_${ip}`, 10, 3600))
          ) {
            return NextResponse.json(
              { error: "Too many rooms created. Try again later." },
              { status: 429 }
            );
          }
          const next = mergeRoomState(existing, body);
          const expiresAt = new Date(Date.now() + 14400 * 1000);
          await db
            .collection("party_rooms")
            .updateOne({ room }, { $set: { room, ...next, expiresAt } }, { upsert: true });
          return NextResponse.json({ mode: "cloud", state: next });
        }
      } catch {
        return NextResponse.json({ mode: "p2p" }, { status: 500 });
      }
    }

    if (!REDIS_URL || !REDIS_TOKEN) {
      return NextResponse.json({ mode: "p2p" });
    }

    const key = `pookiem_party_${room}`;
    const existingRaw = await redisCmd(["GET", key]);
    const existing = existingRaw
      ? JSON.parse(existingRaw)
      : { messages: [], reactions: [], members: {}, mascots: {} };

    if (
      !existing.updatedAt &&
      !(await partyRateOk(`pookiem_rl_party_create_${ip}`, 10, 3600))
    ) {
      return NextResponse.json(
        { error: "Too many rooms created. Try again later." },
        { status: 429 }
      );
    }
    const next = mergeRoomState(existing, body);

    await redisCmd(["SET", key, JSON.stringify(next), "EX", 14400]);
    return NextResponse.json({ mode: "cloud", state: next });
  } catch {
    return NextResponse.json({ mode: "p2p" }, { status: 500 });
  }
}
