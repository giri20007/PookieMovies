"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

function GoogleLogoSvg() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

type AuthScreenMode =
  | "signin"
  | "signup"
  | "signup-otp"
  | "login-otp-request"
  | "login-otp-verify"
  | "reset-request"
  | "reset-verify";

export function AuthFormPanel({ embedded = false }: { embedded?: boolean }) {
  const {
    authModalOpen,
    authModalMode,
    authModalReason,
    authExternalError,
    clearAuthExternalError,
    providers,
    closeAuthModal,
    handleAuthSuccess,
  } = useAuth();

  const [screen, setScreen] = useState<AuthScreenMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (!embedded && !authModalOpen) return;
    setScreen(authModalMode === "signup" ? "signup" : "signin");
    setErrorMsg(authExternalError || "");
    setInfoMsg("");
    setOtpCode("");
    setOtpToken("");
  }, [embedded, authModalOpen, authModalMode, authExternalError]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = window.setTimeout(() => setResendTimer((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendTimer]);

  if (!embedded && !authModalOpen) return null;

  const startGoogleOAuth = () => {
    clearAuthExternalError();
    if (!providers.googleEnabled) {
      setErrorMsg(
        "Google Sign-In needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET added in Vercel environment variables."
      );
      return;
    }
    const currentPath =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : "/";
    window.location.href = `/api/auth/google?next=${encodeURIComponent(currentPath)}`;
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "password", email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Sign in failed.");
        return;
      }
      if (json.user) await handleAuthSuccess(json.user);
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/signup-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not send verification code.");
        return;
      }
      setOtpToken(typeof json.otpToken === "string" ? json.otpToken : "");
      setScreen("signup-otp");
      setInfoMsg(`Enter the 6-digit code sent to ${email.trim().toLowerCase()}`);
      setResendTimer(45);
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleRequestLoginOrResetOtp = async (
    purpose: "login" | "reset",
    e?: React.FormEvent
  ) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-otp", email, purpose }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not send code.");
        return;
      }
      setOtpToken(typeof json.otpToken === "string" ? json.otpToken : "");
      setScreen(purpose === "reset" ? "reset-verify" : "login-otp-verify");
      setInfoMsg(`Enter the 6-digit code sent to ${email.trim().toLowerCase()}`);
      setResendTimer(45);
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (
    purpose: "signup" | "login" | "reset",
    e: React.FormEvent
  ) => {
    e.preventDefault();
    setErrorMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          code: otpCode,
          purpose,
          otpToken,
          ...(purpose === "reset" ? { newPassword } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Code verification failed.");
        return;
      }
      if (json.user) await handleAuthSuccess(json.user);
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const isOtpVerifyScreen =
    screen === "signup-otp" ||
    screen === "login-otp-verify" ||
    screen === "reset-verify";

  const inputClass =
    "w-full h-11 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/35 text-[13px] font-medium text-[#1b0a12] placeholder:text-[#1b0a12]/40 transition-colors focus:outline-none";

  const cardBody = (
    <div
      onClick={embedded ? undefined : (e) => e.stopPropagation()}
      className={
        embedded
          ? "relative w-full max-w-[400px] mx-auto rounded-3xl bg-[#fffafc] border border-[#1b0a12]/10 shadow-[0_24px_60px_rgba(27,10,18,0.08)] p-6 sm:p-8 space-y-5"
          : "poster-unfold relative w-full max-w-[420px] max-h-[90vh] overflow-y-auto rounded-3xl bg-[#fffafc] border border-[#1b0a12]/12 shadow-[0_28px_70px_rgba(27,10,18,0.32)] p-6 sm:p-8 space-y-5"
      }
    >
      {!embedded && (
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-5 right-5 p-1.5 rounded-full text-[#1b0a12]/45 hover:text-[#1b0a12] hover:bg-[#f5eef1] transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Clean Title & Subtitle */}
      <div className={embedded ? "space-y-1 text-center" : "space-y-1 pr-8"}>
        <h2 className="text-2xl font-bold text-[#1b0a12] tracking-tight">
          {screen === "signup" || screen === "signup-otp"
            ? "Create account"
            : screen === "reset-request" || screen === "reset-verify"
            ? "Reset password"
            : screen === "login-otp-request" || screen === "login-otp-verify"
            ? "Email verification"
            : "Sign in"}
        </h2>
        <p className="text-xs text-[#1b0a12]/55 leading-relaxed">
          {authModalReason || "Sync your watchlist, preferences, and Couple Rooms."}
        </p>
      </div>

      {/* Underline Tab Switcher */}
      {(screen === "signin" || screen === "signup") && (
        <div className="grid grid-cols-2 border-b border-[#1b0a12]/10">
          <button
            type="button"
            onClick={() => {
              setScreen("signin");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`pb-2.5 text-xs font-semibold transition-colors relative ${
              screen === "signin"
                ? "text-[#1b0a12]"
                : "text-[#1b0a12]/45 hover:text-[#1b0a12]/75"
            }`}
          >
            <span>Sign in</span>
            {screen === "signin" && (
              <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-[#ff4d7c]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setScreen("signup");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`pb-2.5 text-xs font-semibold transition-colors relative ${
              screen === "signup"
                ? "text-[#1b0a12]"
                : "text-[#1b0a12]/45 hover:text-[#1b0a12]/75"
            }`}
          >
            <span>Create account</span>
            {screen === "signup" && (
              <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-[#ff4d7c]" />
            )}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#fff1f4] border border-[#ff4d7c]/35 text-xs font-medium text-[#be123c]">
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#f5eef1] text-xs font-medium text-[#1b0a12]">
          {infoMsg}
        </div>
      )}

      {/* Google Button + Hairline Divider */}
      {(screen === "signin" || screen === "signup") && (
        <>
          <button
            type="button"
            onClick={startGoogleOAuth}
            className="w-full h-11 px-4 rounded-xl bg-white hover:bg-[#faf6f8] border border-[#1b0a12]/15 hover:border-[#1b0a12]/30 shadow-[0_1px_2px_rgba(27,10,18,0.05)] text-[13px] font-semibold text-[#1b0a12] inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.99]"
          >
            <GoogleLogoSvg />
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="h-[1px] flex-1 bg-[#1b0a12]/10" />
            <span className="text-[11px] font-medium text-[#1b0a12]/40">or</span>
            <div className="h-[1px] flex-1 bg-[#1b0a12]/10" />
          </div>
        </>
      )}

      {/* Sign In Form */}
      {screen === "signin" && (
        <form onSubmit={handlePasswordSignIn} className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#1b0a12]/70 block">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#1b0a12]/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`${inputClass} pl-10 pr-3.5`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#1b0a12]/70">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setInfoMsg("");
                  setScreen("reset-request");
                }}
                className="text-[11px] font-medium text-[#1b0a12]/55 hover:text-[#ff4d7c] transition-colors"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#1b0a12]/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`${inputClass} pl-10 pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1b0a12]/40 hover:text-[#1b0a12]"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-xl bg-[#1b0a12] hover:bg-[#ff4d7c] text-[#fffafc] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Sign in</span>
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                setInfoMsg("");
                setScreen("login-otp-request");
              }}
              className="text-xs font-medium text-[#1b0a12]/55 hover:text-[#ff4d7c] transition-colors"
            >
              Sign in with one-time email code
            </button>
          </div>
        </form>
      )}

      {/* Create Account */}
      {screen === "signup" && (
        <form onSubmit={handleSignupSendOtp} className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#1b0a12]/70 block">
              Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#1b0a12]/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={2}
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className={`${inputClass} pl-10 pr-3.5`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#1b0a12]/70 block">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#1b0a12]/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`${inputClass} pl-10 pr-3.5`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#1b0a12]/70 block">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#1b0a12]/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className={`${inputClass} pl-10 pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1b0a12]/40 hover:text-[#1b0a12]"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Continue</span>
          </button>
        </form>
      )}

      {/* Request Login OTP / Password Reset OTP */}
      {(screen === "login-otp-request" || screen === "reset-request") && (
        <form
          onSubmit={(e) =>
            handleRequestLoginOrResetOtp(
              screen === "reset-request" ? "reset" : "login",
              e
            )
          }
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#1b0a12]/70 block">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#1b0a12]/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`${inputClass} pl-10 pr-3.5`}
              />
            </div>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setScreen("signin");
                setErrorMsg("");
              }}
              className="h-11 px-4 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-xs font-semibold text-[#1b0a12] inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 h-11 rounded-xl bg-[#1b0a12] hover:bg-[#ff4d7c] text-[#fffafc] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Send code</span>
            </button>
          </div>
        </form>
      )}

      {/* Verify 6-Digit OTP Screen */}
      {isOtpVerifyScreen && (
        <form
          onSubmit={(e) =>
            handleVerifyOtp(
              screen === "signup-otp"
                ? "signup"
                : screen === "reset-verify"
                ? "reset"
                : "login",
              e
            )
          }
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#1b0a12]/70 block">
              6-digit verification code
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              className="w-full h-12 px-4 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/35 font-mono text-2xl font-bold tracking-[0.4em] text-center text-[#1b0a12] focus:outline-none transition-colors"
            />
          </div>

          {screen === "reset-verify" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#1b0a12]/70 block">
                New password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className={`${inputClass} px-3.5`}
              />
            </div>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                setInfoMsg("");
                setScreen(
                  screen === "signup-otp"
                    ? "signup"
                    : screen === "reset-verify"
                    ? "reset-request"
                    : "login-otp-request"
                );
              }}
              className="h-11 px-4 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-xs font-semibold text-[#1b0a12] inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="submit"
              disabled={busy || otpCode.length < 6}
              className="flex-1 h-11 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>
                {screen === "signup-otp"
                  ? "Verify & join"
                  : screen === "reset-verify"
                  ? "Update password"
                  : "Verify & sign in"}
              </span>
            </button>
          </div>

          <div className="text-center pt-1">
            <button
              type="button"
              disabled={busy || resendTimer > 0}
              onClick={() => {
                if (screen === "signup-otp") handleSignupSendOtp();
                else
                  handleRequestLoginOrResetOtp(
                    screen === "reset-verify" ? "reset" : "login"
                  );
              }}
              className="text-xs font-medium text-[#1b0a12]/55 hover:text-[#ff4d7c] disabled:opacity-45 transition-colors"
            >
              {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
    </div>
  );

  if (embedded) return cardBody;

  return (
    <div
      onClick={closeAuthModal}
      className="fixed inset-0 z-[105] bg-[#1b0a12]/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      {cardBody}
    </div>
  );
}

export function AuthModal() {
  return <AuthFormPanel />;
}
