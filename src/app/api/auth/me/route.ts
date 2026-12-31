import { NextResponse } from "next/server";
import {
  getAuthenticatedUser,
  isDbConfigured,
  isEmailOtpConfigured,
  isGoogleConfigured,
  pingDatabase,
  toSafeUser,
} from "../../../../lib/authServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const [user, dbStatus] = await Promise.all([
    getAuthenticatedUser(),
    pingDatabase(),
  ]);
  return NextResponse.json(
    {
      user: user ? toSafeUser(user) : null,
      providers: {
        googleEnabled: isGoogleConfigured(),
        emailOtpEnabled: isEmailOtpConfigured(),
        redisEnabled: isDbConfigured(),
        redisHealthy: dbStatus.ok,
        dbProvider: dbStatus.provider,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    }
  );
}
