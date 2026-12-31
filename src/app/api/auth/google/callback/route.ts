import { NextRequest, NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  createNewUserRecord,
  getPublicOrigin,
  getUserByEmail,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  pingDatabase,
  saveUser,
  signSessionToken,
  verifyAndConsumeOAuthState,
} from "../../../../../lib/authServer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const url = new URL(req.url);
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const oauthErr = url.searchParams.get("error");

  const redirectBackWithError = (errKey: string, nextPath: string = "/") => {
    const dest = new URL(nextPath, origin);
    dest.searchParams.set("auth_error", errKey);
    return NextResponse.redirect(dest.toString());
  };

  if (oauthErr) {
    return redirectBackWithError("google_cancelled");
  }

  if (!code || !state) {
    return redirectBackWithError("google_invalid_state");
  }

  const stateCheck = await verifyAndConsumeOAuthState(state);
  if (!stateCheck.valid) {
    return redirectBackWithError("google_invalid_state", stateCheck.next);
  }
  const safeNext = stateCheck.next;

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }).toString(),
    });

    if (!tokenRes.ok) {
      return redirectBackWithError("google_token_failed", safeNext);
    }

    const tokenJson = await tokenRes.json();
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return redirectBackWithError("google_token_failed", safeNext);
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (!userInfoRes.ok) {
      return redirectBackWithError("google_profile_failed", safeNext);
    }

    const info = await userInfoRes.json();
    const email = String(info.email || "").trim().toLowerCase();
    if (!email) {
      return redirectBackWithError("google_no_email", safeNext);
    }

    if (process.env.NODE_ENV === "production") {
      const dbStatus = await pingDatabase();
      if (!dbStatus.ok) {
        return redirectBackWithError("google_db_unavailable", safeNext);
      }
    }

    let user = await getUserByEmail(email);
    if (!user) {
      user = createNewUserRecord({
        email,
        name: String(info.name || info.given_name || email.split("@")[0]),
        provider: "google",
        avatarUrl: info.picture || null,
        emailVerified: true,
      });
    } else {
      if (!user.authProviders.includes("google")) {
        user.authProviders.push("google");
      }
      if (!user.avatarUrl && info.picture) {
        user.avatarUrl = info.picture;
      }
      user.emailVerified = true;
    }

    user = await saveUser(user);
    const sessionToken = signSessionToken(user.id);

    const dest = !user.onboardingCompleted
      ? new URL("/onboarding", origin)
      : new URL(safeNext, origin);
    if (!user.onboardingCompleted && safeNext !== "/" && !safeNext.startsWith("/onboarding")) {
      dest.searchParams.set("next", safeNext);
    }
    const res = NextResponse.redirect(dest.toString());
    res.cookies.set({
      ...buildSessionCookieOptions(req),
      value: sessionToken,
    });
    return res;
  } catch {
    return redirectBackWithError("google_callback_error", safeNext);
  }
}
