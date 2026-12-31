import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  checkRateLimit,
  getClientIp,
  createOtpChallengeToken,
  getUserByEmail,
  hashOtp,
  isValidEmail,
  normalizeEmail,
  pingDatabase,
  sendOtpEmail,
  signSessionToken,
  storeDel,
  storeGet,
  storeSet,
  toSafeUser,
  verifyPassword,
} from "../../../../lib/authServer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action === "send-otp" ? "send-otp" : "password";
    const email = normalizeEmail(String(body.email || ""));

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    if (process.env.NODE_ENV === "production") {
      const dbStatus = await pingDatabase();
      if (!dbStatus.ok) {
        return NextResponse.json(
          {
            error:
              dbStatus.error ||
              "Database unavailable: check MONGODB_URI in Vercel.",
          },
          { status: 503 }
        );
      }
    }

    const ip = getClientIp(req);
    const user = await getUserByEmail(email);

    if (action === "send-otp") {
      const purpose = body.purpose === "reset" ? "reset" : "login";
      // OTP send limits: 5/hour per email, 20/hour per IP (plus 45s gap below).
      const emailOk = await checkRateLimit(`otp_send_${purpose}_${email}`, 5, 3600);
      const ipOk = await checkRateLimit(`otp_send_ip_${ip}`, 20, 3600);
      if (!emailOk || !ipOk) {
        return NextResponse.json(
          { error: "Too many codes requested. Try again later." },
          { status: 429 }
        );
      }
      if (!user) {
        // Generic reply: do not reveal whether this email has an account.
        return NextResponse.json({
          ok: true,
          email,
          purpose,
          message: "If an account exists for this email, a code has been sent.",
        });
      }

      const rlKey = `pookiem_otp_rl_${purpose}_${email}`;
      if (await storeGet(rlKey)) {
        return NextResponse.json(
          { error: "Please wait 45 seconds before requesting another code." },
          { status: 429 }
        );
      }

      const code = crypto.randomInt(100000, 1000000).toString();
      const otpRecord = {
        codeHash: hashOtp(email, purpose, code),
        attempts: 0,
        expiresAt: Date.now() + 10 * 60 * 1000,
      };
      await storeSet(`pookiem_otp_${purpose}_${email}`, JSON.stringify(otpRecord), 600);
      await storeSet(rlKey, "1", 45);

      const otpToken = createOtpChallengeToken({
        email,
        purpose,
        codeHash: otpRecord.codeHash,
        expiresAt: otpRecord.expiresAt,
      });

      const mailRes = await sendOtpEmail({
        toEmail: email,
        code,
        purpose,
        recipientName: user.name,
      });

      if (!mailRes.ok) {
        await storeDel(rlKey);
        return NextResponse.json(
          {
            error: mailRes.error || "Could not send code.",
            missingConfig: Boolean(mailRes.missingConfig),
          },
          { status: mailRes.missingConfig ? 503 : 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        email,
        purpose,
        otpToken,
        message: "Verification code sent to your email.",
      });
    }

    // Standard Email + Password sign in
    // Login limits: 10 tries / 15 min per IP+email, 30 / 15 min per IP.
    const loginOk = await checkRateLimit(`login_${ip}_${email}`, 10, 900);
    const loginIpOk = await checkRateLimit(`login_ip_${ip}`, 30, 900);
    if (!loginOk || !loginIpOk) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Wait 15 minutes and try again." },
        { status: 429 }
      );
    }
    const password = String(body.password || "");
    if (!password) {
      return NextResponse.json({ error: "Enter your password." }, { status: 400 });
    }

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!user.passwordHash) {
      // Generic error: do not reveal how this account signs in.
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = signSessionToken(user.id);
    const res = NextResponse.json({ ok: true, user: toSafeUser(user) });
    res.cookies.set({
      ...buildSessionCookieOptions(req),
      value: token,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid sign-in request." }, { status: 400 });
  }
}
