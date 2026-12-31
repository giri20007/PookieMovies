import { NextRequest, NextResponse } from "next/server";
import {
  createOAuthState,
  getPublicOrigin,
  GOOGLE_CLIENT_ID,
  isGoogleConfigured,
} from "../../../../lib/authServer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const reqUrl = new URL(req.url);
  const nextParam = reqUrl.searchParams.get("next") || "/";
  const safeNext = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  if (!isGoogleConfigured()) {
    const errUrl = new URL(safeNext, origin);
    errUrl.searchParams.set("auth_error", "google_not_configured");
    return NextResponse.redirect(errUrl.toString());
  }

  const state = await createOAuthState(safeNext);
  const redirectUri = `${origin}/api/auth/google/callback`;

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(authUrl.toString());
}
