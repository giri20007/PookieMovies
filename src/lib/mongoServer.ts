import { Db, MongoClient } from "mongodb";

const MONGODB_URI = (process.env.MONGODB_URI || process.env.MONGO_URI || "").trim();
const EXPLICIT_DB_NAME = (process.env.MONGODB_DB || "").trim();

const globalMongo = globalThis as unknown as {
  __pookiemMongoClientPromise?: Promise<MongoClient>;
  __pookiemMongoIndexed?: boolean;
};

export function isMongoConfigured(): boolean {
  return Boolean(MONGODB_URI && /^mongodb(\+srv)?:\/\//i.test(MONGODB_URI));
}

function resolveDbName(): string {
  if (EXPLICIT_DB_NAME) return EXPLICIT_DB_NAME;
  try {
    // Parse optional database segment from URI path before query params
    const match = MONGODB_URI.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/i);
    if (match?.[1]) {
      const candidate = decodeURIComponent(match[1]).trim();
      if (candidate) return candidate;
    }
  } catch {}
  return "pookiem";
}

async function getClient(): Promise<MongoClient | null> {
  if (!isMongoConfigured()) return null;

  if (!globalMongo.__pookiemMongoClientPromise) {
    const client = new MongoClient(MONGODB_URI, {
      maxPoolSize: 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 6000,
      connectTimeoutMS: 6000,
      socketTimeoutMS: 15000,
    });
    globalMongo.__pookiemMongoClientPromise = client.connect().catch((err) => {
      globalMongo.__pookiemMongoClientPromise = undefined;
      throw err;
    });
  }

  return globalMongo.__pookiemMongoClientPromise;
}

async function ensureIndexes(db: Db): Promise<void> {
  if (globalMongo.__pookiemMongoIndexed) return;
  try {
    await Promise.all([
      db.collection("users").createIndex({ id: 1 }, { unique: true }),
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("kv_store").createIndex({ key: 1 }, { unique: true }),
      db
        .collection("kv_store")
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("party_rooms").createIndex({ room: 1 }, { unique: true }),
      db
        .collection("party_rooms")
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    globalMongo.__pookiemMongoIndexed = true;
  } catch {
    // Ignore duplicate/concurrent cold-start index creation race
  }
}

export async function getMongoDb(): Promise<Db | null> {
  const client = await getClient();
  if (!client) return null;
  const db = client.db(resolveDbName());
  await ensureIndexes(db);
  return db;
}

export async function pingMongo(): Promise<{ ok: boolean; error?: string }> {
  if (!isMongoConfigured()) {
    return { ok: false, error: "MONGODB_URI is not configured." };
  }
  try {
    const db = await getMongoDb();
    if (!db) return { ok: false, error: "Could not initialize MongoDB client." };
    await db.command({ ping: 1 });
    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || "MongoDB connection failed.",
    };
  }
}
