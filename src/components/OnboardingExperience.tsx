"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  Heart,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  AVATAR_ICONS,
  AVATAR_SWATCHES,
  GENRE_OPTIONS,
  LANGUAGE_OPTIONS,
  compressAvatarFile,
} from "./OnboardingModal";
import {
  AnimatedBat2D,
  AnimatedButterfly2D,
  CinemaMoodStage2D,
  IdentityStage2D,
  TheaterPreviewStage2D,
} from "./OnboardingScenes";
import { PookieBowSvg, PorikiBatSvg } from "./TravelingBow";
import { SectionHeading } from "./SectionHeading";
import { ThemeToggle } from "../context/ThemeContext";

const STEP_ITEMS = [
  { num: 1, label: "Profile", heading: "Your Profile" },
  { num: 2, label: "Partner", heading: "Your Companion" },
  { num: 3, label: "Taste", heading: "Your Taste" },
  { num: 4, label: "Player", heading: "Theater Setup" },
];

const ICON_GLYPHS: Record<string, React.ReactNode> = {
  bow: <Sparkles className="w-4 h-4" />,
  bat: <Star className="w-4 h-4" />,
  heart: <Heart className="w-4 h-4" />,
  sparkle: <Sparkles className="w-4 h-4" />,
  crown: <Crown className="w-4 h-4" />,
  star: <Star className="w-4 h-4" />,
};

export default function OnboardingExperience() {
  const router = useRouter();
  const { user, loading, updateProfile, openAuthModal } = useAuth();

  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState<string>("");
  const [bio, setBio] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarBg, setAvatarBg] = useState<string>("#ff4d7c");
  const [avatarIcon, setAvatarIcon] = useState<string>("bow");
  const [defaultRole, setDefaultRole] = useState<"pookie" | "poriki">("pookie");
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([
    "Romance",
    "Action",
  ]);
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>([
    "English",
  ]);
  const [defaultQuality, setDefaultQuality] = useState<
    "auto" | "1080p" | "720p"
  >("auto");
  const [autoplayNext, setAutoplayNext] = useState<boolean>(true);

  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [justSelectedRole, setJustSelectedRole] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [finishing, setFinishing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hydratedFromUser, setHydratedFromUser] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const roleBurstRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const nextParam = new URLSearchParams(window.location.search).get("next");
      if (
        nextParam &&
        nextParam.startsWith("/") &&
        !nextParam.startsWith("/onboarding")
      ) {
        sessionStorage.setItem("pookiem_post_onboarding_url", nextParam);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!user || hydratedFromUser) return;
    setName(user.name || "");
    setBio(user.bio || "");
    setAvatarUrl(user.avatarUrl || null);
    setAvatarBg(user.avatarBg || "#ff4d7c");
    setAvatarIcon(user.avatarIcon || "bow");
    setDefaultRole(user.preferences?.defaultRole || "pookie");
    setFavoriteGenres(
      user.preferences?.favoriteGenres?.length
        ? user.preferences.favoriteGenres
        : ["Romance", "Action"]
    );
    setPreferredLanguages(
      user.preferences?.preferredLanguages?.length
        ? user.preferences.preferredLanguages
        : ["English"]
    );
    setDefaultQuality(user.preferences?.defaultQuality || "auto");
    setAutoplayNext(user.preferences?.autoplayNext ?? true);
    setHydratedFromUser(true);
  }, [user, hydratedFromUser]);

  const pulseTyping = () => {
    setIsTyping(true);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => setIsTyping(false), 650);
  };

  const selectCompanion = (nextRole: "pookie" | "poriki") => {
    setDefaultRole(nextRole);
    if (!avatarUrl) {
      if (nextRole === "pookie" && avatarIcon === "bat") setAvatarIcon("bow");
      if (nextRole === "poriki" && avatarIcon === "bow") setAvatarIcon("bat");
    }
    setJustSelectedRole(true);
    if (roleBurstRef.current) window.clearTimeout(roleBurstRef.current);
    roleBurstRef.current = window.setTimeout(() => setJustSelectedRole(false), 750);
  };

  const navigateAfterSave = () => {
    let dest = "/";
    try {
      const saved = sessionStorage.getItem("pookiem_post_onboarding_url");
      if (saved && saved.startsWith("/") && !saved.startsWith("/onboarding")) {
        dest = saved;
      }
      sessionStorage.removeItem("pookiem_post_onboarding_url");
    } catch {}
    router.replace(dest);
  };

  const handleAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressAvatarFile(file);
      setAvatarUrl(compressed);
    } catch (err: any) {
      setError(err?.message || "Could not process selected photo.");
    }
  };

  const toggleItem = (
    item: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(
      list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
    );
  };

  const handleComplete = async (skipMode = false) => {
    setError(null);
    const trimmedName = (name || user?.name || "Movie Lover").trim();
    if (!skipMode && step === 1 && !trimmedName) {
      setError("Please enter your display name first.");
      return;
    }

    setSaving(true);
    const res = await updateProfile({
      name: trimmedName,
      bio: bio.trim(),
      avatarUrl,
      avatarBg,
      avatarIcon,
      onboardingCompleted: true,
      preferences: {
        defaultRole,
        favoriteGenres,
        preferredLanguages,
        defaultQuality,
        autoplayNext,
      },
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error || "Could not save your setup. Please try again.");
      return;
    }

    setFinishing(true);
    setTimeout(() => {
      navigateAfterSave();
    }, 850);
  };

  const goNext = () => {
    setError(null);
    if (step === 1 && !name.trim()) {
      setError("Please enter a display name to continue.");
      return;
    }
    if (step < 4) {
      setStep((s) => s + 1);
    } else {
      handleComplete(false);
    }
  };

  const goBack = () => {
    setError(null);
    if (step > 1) setStep((s) => s - 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5">
        <div className="w-full max-w-md rounded-[30px] bg-[#fffafc]/85 p-8 shadow-[0_20px_50px_rgba(27,10,18,0.08)] text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#ff4d7c]/18 animate-pulse mb-4" />
          <div className="h-4 w-44 mx-auto rounded-full bg-[#1b0a12]/10 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md rounded-[30px] bg-[#fffafc]/92 backdrop-blur-xl p-7 shadow-[0_24px_60px_rgba(27,10,18,0.1)] text-center">
          <div className="mx-auto mb-3 is-flying inline-block">
            <PookieBowSvg mood="cuddle" sizeClass="w-16 h-12" />
          </div>
          <h1 className="font-display text-2xl text-[#1b0a12] tracking-wide mb-1.5">
            Sign in to set up your profile
          </h1>
          <p className="text-sm text-[#6a4c59] mb-6">
            Save your avatar, mascot companion, and favorite genres across devices.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() =>
                openAuthModal({
                  reason: "Sign in to set up your PookieM profile",
                  defaultMode: "signin",
                })
              }
              className="px-6 py-3 rounded-full bg-[#1b0a12] text-[#fffafc] font-bold text-sm hover:bg-[#ff4d7c] transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="px-6 py-3 rounded-full bg-[#f7dce6] text-[#1b0a12] font-bold text-sm hover:bg-[#f2cddc] transition-colors cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeStepMeta = STEP_ITEMS[step - 1] || STEP_ITEMS[0];
  const travelerLeftPct = ((step - 1) / 3) * 75 + 12.5;

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 sm:px-6 pt-4 pb-6 sm:py-7 overflow-x-hidden">
      {/* Celebratory Finish Overlay */}
      {finishing && (
        <div className="fixed inset-0 z-50 bg-[#f7dce6]/95 backdrop-blur-md flex flex-col items-center justify-center px-6 text-center">
          <div className="onb-confetti-pop flex flex-col items-center">
            <div className="mb-3 is-flying onb-mascot-hover">
              {defaultRole === "poriki" ? (
                <PorikiBatSvg mood="cuddle" sizeClass="w-24 h-20" />
              ) : (
                <PookieBowSvg mood="cuddle" sizeClass="w-24 h-20" />
              )}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-[#1b0a12] tracking-wide mb-1.5">
              Welcome, {name.trim() || "Pookie"}
            </h2>
            <p className="text-sm text-[#6a4c59] font-medium">
              Opening PookieM now...
            </p>
          </div>
        </div>
      )}

      {/* Top Brand + Signature Dark Ink-Capsule Step Bar */}
      <header className="w-full max-w-2xl mx-auto">
        <div className="relative flex items-center justify-center mb-2">
          <div className="absolute left-0 top-1/2 -translate-y-1/2">
            <ThemeToggle variant="inline" />
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="PookieM"
            className="font-display text-4xl sm:text-5xl tracking-wide text-[#fff9fc] leading-none select-none cursor-pointer"
          >
            {"PookieM".split("").map((ch, idx) => (
              <span
                key={idx}
                className={`pookiem-letter ${
                  ch === "M"
                    ? "pkm-logo-m"
                    : "text-[#fff9fc] drop-shadow-[0_2.5px_0_rgba(27,10,18,0.4)]"
                }`}
                style={{ animationDelay: `${idx * 65}ms` }}
              >
                {ch}
              </span>
            ))}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleComplete(true)}
            className="absolute right-0 top-1/2 -translate-y-1/2 text-xs font-bold text-[#1b0a12]/70 hover:text-[#1b0a12] px-3.5 py-1.5 rounded-full bg-[#fffafc]/80 shadow-sm transition-colors cursor-pointer"
          >
            Skip
          </button>
        </div>

        {/* Gliding Mascot + Signature Ink-Capsule Step Switcher */}
        <div className="relative pt-7">
          {/* Mascot flying smoothly above active capsule slot */}
          <div
            className="absolute top-0 -translate-x-1/2 transition-all duration-500 ease-out pointer-events-none is-flying z-20"
            style={{ left: `${travelerLeftPct}%` }}
          >
            {defaultRole === "poriki" ? (
              <PorikiBatSvg mood="cuddle" sizeClass="w-8 h-6" />
            ) : (
              <PookieBowSvg mood="cuddle" sizeClass="w-8 h-6" />
            )}
          </div>

          <div className="ink-capsule relative grid grid-cols-4 rounded-full p-1">
            {/* Sliding Hot-Pink Active Pill */}
            <div
              className="ink-capsule-pill absolute top-1 bottom-1 rounded-full transition-all duration-500 ease-out pointer-events-none"
              style={{
                width: "calc(25% - 4px)",
                left: `calc(${(step - 1) * 25}% + 2px)`,
              }}
            />

            {STEP_ITEMS.map((item) => {
              const active = step === item.num;
              const unlocked = item.num <= step || Boolean(name.trim());
              return (
                <button
                  key={item.num}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (unlocked) {
                      setError(null);
                      setStep(item.num);
                    }
                  }}
                  className={`relative z-10 py-1.5 text-center text-xs font-bold rounded-full transition-colors cursor-pointer ${
                    active
                      ? "text-[#fffafc]"
                      : unlocked
                      ? "text-[#fffafc]/70 hover:text-[#fffafc]"
                      : "text-[#fffafc]/35 cursor-not-allowed"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Open-Stage Content */}
      <main className="w-full max-w-2xl mx-auto my-auto py-4 sm:py-6">
        <div
          key={step}
          className="onb-scene-enter rounded-[30px] bg-[#fffafc]/86 backdrop-blur-xl shadow-[0_22px_55px_rgba(27,10,18,0.09)] p-5 sm:p-7"
        >
          {/* Spawning Display Step Title */}
          <div className="mb-4">
            <SectionHeading
              key={`heading-${step}`}
              title={activeStepMeta.heading}
              showArrow={false}
              hideLine
            />
          </div>

          {/* STEP 1: ORBITING AVATAR & LIVE NAME STAGE */}
          {step === 1 && (
            <div className="space-y-5">
              <IdentityStage2D
                name={name}
                bio={bio}
                avatarUrl={avatarUrl}
                avatarBg={avatarBg}
                avatarIcon={avatarIcon}
                role={defaultRole}
                isTyping={isTyping}
                onUploadClick={() => fileInputRef.current?.click()}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />

              {/* Color Swatches & Icon Pickers */}
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex items-center justify-center gap-2.5 flex-wrap">
                  {AVATAR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        setAvatarUrl(null);
                        setAvatarBg(hex);
                      }}
                      className={`w-7 h-7 rounded-full transition-all cursor-pointer ${
                        !avatarUrl && avatarBg === hex
                          ? "scale-115 ring-2 ring-[#1b0a12] ring-offset-2 ring-offset-[#fffafc]"
                          : "hover:scale-105 opacity-85"
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Color ${hex}`}
                    />
                  ))}

                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl(null)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#ff4d7c] hover:underline ml-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                {!avatarUrl && (
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {AVATAR_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => setAvatarIcon(ic.id)}
                        title={ic.label}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                          avatarIcon === ic.id
                            ? "bg-[#1b0a12] text-[#fffafc] shadow-sm scale-105"
                            : "bg-[#f7dce6]/65 text-[#5a3d49] hover:bg-[#f7dce6]"
                        }`}
                      >
                        {ICON_GLYPHS[ic.id]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Clean Plush Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div>
                  <label className="block text-xs font-bold text-[#1b0a12]/80 mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      pulseTyping();
                    }}
                    maxLength={32}
                    placeholder="Enter your name"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#fffafc] border border-[#1b0a12]/12 shadow-[0_4px_14px_rgba(27,10,18,0.04)] text-[#1b0a12] placeholder-[#9c7888] font-semibold text-sm focus:outline-none focus:border-[#ff4d7c] focus:ring-2 focus:ring-[#ff4d7c]/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1b0a12]/80 mb-1.5">
                    Bio <span className="font-normal text-[#8e6c7b]">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => {
                      setBio(e.target.value);
                      pulseTyping();
                    }}
                    maxLength={90}
                    placeholder="Short note or mood"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#fffafc] border border-[#1b0a12]/12 shadow-[0_4px_14px_rgba(27,10,18,0.04)] text-[#1b0a12] placeholder-[#9c7888] font-medium text-sm focus:outline-none focus:border-[#ff4d7c] focus:ring-2 focus:ring-[#ff4d7c]/20 transition-all"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: 2D COMPANION DIORAMA SELECTOR */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#6a4c59]">
                Pick your floating mascot — your partner sees it beside your cursor in Watch Together rooms.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Female -> Rose Dawn Butterfly */}
                <button
                  type="button"
                  onClick={() => selectCompanion("pookie")}
                  className={`group relative rounded-[26px] p-3 text-left transition-all duration-300 cursor-pointer ${
                    defaultRole === "pookie"
                      ? "bg-[#fffafc] ring-2 ring-[#ff4d7c] shadow-[0_14px_34px_rgba(255,77,124,0.2)] -translate-y-0.5"
                      : "bg-[#f7dce6]/35 hover:bg-[#fffafc]/70"
                  }`}
                >
                  <AnimatedButterfly2D
                    active={defaultRole === "pookie"}
                    justSelected={justSelectedRole && defaultRole === "pookie"}
                  />
                  <div className="px-2 pt-3 pb-1 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-base font-extrabold text-[#1b0a12]">
                        Female
                      </div>
                      <div className="text-xs text-[#6a4c59]">
                        Pink butterfly companion
                      </div>
                    </div>
                    {defaultRole === "pookie" && (
                      <span className="w-6 h-6 rounded-full bg-[#ff4d7c] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </button>

                {/* Male -> Moonlight Bat */}
                <button
                  type="button"
                  onClick={() => selectCompanion("poriki")}
                  className={`group relative rounded-[26px] p-3 text-left transition-all duration-300 cursor-pointer ${
                    defaultRole === "poriki"
                      ? "bg-[#fffafc] ring-2 ring-[#1b0a12] shadow-[0_14px_34px_rgba(27,10,18,0.16)] -translate-y-0.5"
                      : "bg-[#f7dce6]/35 hover:bg-[#fffafc]/70"
                  }`}
                >
                  <AnimatedBat2D
                    active={defaultRole === "poriki"}
                    justSelected={justSelectedRole && defaultRole === "poriki"}
                  />
                  <div className="px-2 pt-3 pb-1 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-base font-extrabold text-[#1b0a12]">
                        Male
                      </div>
                      <div className="text-xs text-[#6a4c59]">
                        Midnight bat companion
                      </div>
                    </div>
                    {defaultRole === "poriki" && (
                      <span className="w-6 h-6 rounded-full bg-[#1b0a12] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PROJECTOR MOOD & GENRES */}
          {step === 3 && (
            <div className="space-y-5">
              <CinemaMoodStage2D selectedGenres={favoriteGenres} />

              <div>
                <div className="text-xs font-bold text-[#1b0a12]/80 mb-2">
                  Favorite Genres
                </div>
                <div className="flex flex-wrap gap-2">
                  {GENRE_OPTIONS.map((g, idx) => {
                    const active = favoriteGenres.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() =>
                          toggleItem(g, favoriteGenres, setFavoriteGenres)
                        }
                        style={{ animationDelay: `${idx * 22}ms` }}
                        className={`onb-chip-in px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                          active
                            ? "bg-[#ff4d7c] text-[#fffafc] shadow-[0_6px_16px_rgba(255,77,124,0.28)] scale-[1.03]"
                            : "bg-[#f7dce6]/65 text-[#3f222f] hover:bg-[#f7dce6]"
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[#1b0a12]/80 mb-2">
                  Preferred Audio
                </div>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_OPTIONS.map((lang, idx) => {
                    const active = preferredLanguages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() =>
                          toggleItem(
                            lang,
                            preferredLanguages,
                            setPreferredLanguages
                          )
                        }
                        style={{ animationDelay: `${(idx + 4) * 22}ms` }}
                        className={`onb-chip-in px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                          active
                            ? "bg-[#1b0a12] text-[#fffafc] shadow-[0_6px_14px_rgba(27,10,18,0.2)] scale-[1.03]"
                            : "bg-[#f7dce6]/65 text-[#3f222f] hover:bg-[#f7dce6]"
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: MINI THEATER & INK-CAPSULE QUALITY SWITCHER */}
          {step === 4 && (
            <div className="space-y-5">
              <TheaterPreviewStage2D
                quality={defaultQuality}
                autoplayNext={autoplayNext}
                role={defaultRole}
              />

              <div>
                <div className="text-xs font-bold text-[#1b0a12]/80 mb-2">
                  Default Quality
                </div>
                <div className="ink-capsule-compact relative grid grid-cols-3 rounded-full p-1">
                  <div
                    className="ink-capsule-compact-pill absolute top-1 bottom-1 rounded-full transition-all duration-300 ease-out pointer-events-none"
                    style={{
                      width: "calc(33.3333% - 4px)",
                      left:
                        defaultQuality === "auto"
                          ? "2px"
                          : defaultQuality === "1080p"
                          ? "calc(33.3333% + 2px)"
                          : "calc(66.6666% + 2px)",
                    }}
                  />
                  {(["auto", "1080p", "720p"] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setDefaultQuality(q)}
                      className={`relative z-10 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        defaultQuality === q
                          ? "text-[#fffafc]"
                          : "text-[#fffafc]/70 hover:text-[#fffafc]"
                      }`}
                    >
                      {q === "auto" ? "Auto" : q}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAutoplayNext((v) => !v)}
                className="w-full flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#f7dce6]/50 hover:bg-[#f7dce6]/75 transition-colors text-left cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-[#1b0a12]">
                    Autoplay next episode
                  </div>
                  <div className="text-xs text-[#6a4c59]">
                    Start the next episode automatically
                  </div>
                </div>
                <div
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    autoplayNext ? "bg-[#ff4d7c]" : "bg-[#cdb4bf]"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      autoplayNext ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </div>
              </button>
            </div>
          )}

          {/* Error Notice */}
          {error && (
            <div className="mt-4 px-4 py-2 rounded-xl bg-[#ff4d7c]/12 text-[#c81d4e] text-xs font-semibold text-center">
              {error}
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-6 pt-4 border-t border-[#1b0a12]/10 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 1 || saving}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-bold transition-all cursor-pointer ${
                step === 1
                  ? "opacity-0 pointer-events-none"
                  : "bg-[#f7dce6]/75 text-[#1b0a12] hover:bg-[#f7dce6]"
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={goNext}
              className="ink-capsule inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-[#fffafc] text-sm font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
            >
              <span>
                {saving
                  ? "Saving..."
                  : step === 4
                  ? "Finish"
                  : "Continue"}
              </span>
              {!saving &&
                (step === 4 ? (
                  <Check className="w-4 h-4 text-[#ff4d7c]" />
                ) : (
                  <ArrowRight className="w-4 h-4 text-[#ff4d7c]" />
                ))}
            </button>
          </div>
        </div>
      </main>

      <div className="h-1" />
    </div>
  );
}
