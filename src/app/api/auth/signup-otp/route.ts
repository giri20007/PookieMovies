import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  createOtpChallengeToken,
  getClientIp,
  getUserByEmail,
  hashOtp,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  pingDatabase,
  sendOtpEmail,
  storeDel,
  storeGet,
  storeSet,
} from "../../../../lib/authServer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = normalizeEmail(String(body.email || ""));
    const password = String(body.password || "");
    const name = String(body.name || "").trim();

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (name.length < 2) {
      return NextResponse.json(
        { error: "Name must be at least 2 characters." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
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
              "Database unavailable: check MONGODB_URI in Vercel.",
          },
          { status: 503 }
        );
      }
    }

    const existing = await getUserByEmail(email);
    if (existing && existing.emailVerified) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    // Signup OTP limits: 5/hour per email, 20/hour per IP.
    const ip = getClientIp(req);
    const emailOk = await checkRateLimit(`otp_send_signup_${email}`, 5, 3600);
    const ipOk = await checkRateLimit(`otp_send_ip_${ip}`, 20, 3600);
    if (!emailOk || !ipOk) {
      return NextResponse.json(
        { error: "Too many codes requested. Try again later." },
        { status: 429 }
      );
    }

    // Rate limit OTP sends to 1 every 45 seconds per email
    const rlKey = `pookiem_otp_rl_signup_${email}`;
    const rlActive = await storeGet(rlKey);
    if (rlActive) {
      return NextResponse.json(
        { error: "Please wait 45 seconds before requesting a new code." },
        { status: 429 }
      );
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const otpRecord = {
      codeHash: hashOtp(email, "signup", code),
      pendingName: name.slice(0, 32),
      pendingPasswordHash: hashPassword(password),
      attempts: 0,
      expiresAt: Date.now() + 10 * 60 * 1000,
    };

    const otpKey = `pookiem_otp_signup_${email}`;
    await storeSet(otpKey, JSON.stringify(otpRecord), 600);
    await storeSet(rlKey, "1", 45);

    const otpToken = createOtpChallengeToken({
      email,
      purpose: "signup",
      codeHash: otpRecord.codeHash,
      pendingName: otpRecord.pendingName,
      pendingPasswordHash: otpRecord.pendingPasswordHash,
      expiresAt: otpRecord.expiresAt,
    });

    const mailRes = await sendOtpEmail({
      toEmail: email,
      code,
      purpose: "signup",
      recipientName: name,
    });

    if (!mailRes.ok) {
      await storeDel(rlKey);
      return NextResponse.json(
        {
          error: mailRes.error || "Failed to send OTP verification email.",
          missingConfig: Boolean(mailRes.missingConfig),
        },
        { status: mailRes.missingConfig ? 503 : 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      email,
      otpToken,
      message: "Verification code sent to your email.",
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
