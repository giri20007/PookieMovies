import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "../../../../lib/authServer";

export async function POST(req: NextRequest) {
  const isProd =
    process.env.NODE_ENV === "production" ||
    req.headers.get("x-forwarded-proto") === "https";
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 0,
  });
  return res;
}
