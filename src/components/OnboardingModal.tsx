"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Heart,
  Sparkles,
  Crown,
  Star,
  X,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Pencil,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export async function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const size = 220;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export const AVATAR_SWATCHES = [
  "#ff4d7c",
  "#1b0a12",
  "#ec4899",
  "#8b5cf6",
  "#f59e0b",
  "#10b981",
];

export const AVATAR_ICONS = [
  { id: "bow", label: "Butterfly" },
  { id: "bat", label: "Bat" },
  { id: "heart", label: "Heart" },
  { id: "sparkle", label: "Sparkle" },
  { id: "crown", label: "Crown" },
  { id: "star", label: "Star" },
];

export const GENRE_OPTIONS = [
  "Action",
  "Romance",
  "Thriller",
  "Comedy",
  "Sci-Fi",
  "Anime",
  "Horror",
  "Drama",
  "Fantasy",
  "Mystery",
  "Crime",
  "Adventure",
];

export const LANGUAGE_OPTIONS = [
  "English",
  "Hindi",
  "Tamil",
  "Telugu",
  "Malayalam",
  "Japanese",
  "Korean",
];

export function UserAvatarBadge({
  name,
  avatarUrl,
  avatarBg,
  avatarIcon,
  size = "md",
}: {
  name: string;
  avatarUrl?: string | null;
  avatarBg?: string;
  avatarIcon?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "lg"
      ? "w-16 h-16 text-xl"
      : size === "sm"
      ? "w-9 h-9 text-xs"
      : "w-12 h-12 text-base";

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${dim} rounded-full object-cover ring-2 ring-[#fffafc] shadow-[0_6px_18px_rgba(27,10,18,0.16)] shrink-0`}
      />
    );
  }

  const renderGlyph = () => {
    switch (avatarIcon) {
      case "heart":
        return <Heart className="w-1/2 h-1/2 fill-current" />;
      case "sparkle":
        return <Sparkles className="w-1/2 h-1/2" />;
      case "crown":
        return <Crown className="w-1/2 h-1/2" />;
      case "star":
        return <Star className="w-1/2 h-1/2 fill-current" />;
      case "bat":
        return (
          <svg viewBox="0 0 24 14" className="w-3/5 h-3/5 fill-current" aria-hidden="true">
            <path d="M12 3l1.5-2 1 2c3-1.5 6.5 0 8.5 4-2.5 1-4.5 2-6 4.5-1.5-1.5-3-1-5 1-2-2-3.5-2.5-5-1C5.5 9 3.5 8 1 7c2-4 5.5-5.5 8.5-4l1-2L12 3z" />
          </svg>
        );
      case "bow":
      default:
        return (
          <span className="font-display tracking-wide">
            {(name || "P").trim().charAt(0).toUpperCase()}
          </span>
        );
    }
  };

  return (
    <div
      className={`${dim} rounded-full ring-2 ring-[#fffafc] shadow-[0_6px_18px_rgba(27,10,18,0.16)] text-[#fffafc] flex items-center justify-center shrink-0 select-none`}
      style={{ backgroundColor: avatarBg || "#ff4d7c" }}
    >
      {renderGlyph()}
    </div>
  );
}

function ProfileFieldsSection({
  name,
  setName,
  bio,
  setBio,
  avatarUrl,
  setAvatarUrl,
  avatarBg,
  setAvatarBg,
  avatarIcon,
  setAvatarIcon,
  defaultRole,
  setDefaultRole,
  onPhotoError,
}: {
  name: string;
  setName: (v: string) => void;
  bio: string;
  setBio: (v: string) => void;
  avatarUrl?: string | null;
  setAvatarUrl: (v: string | null) => void;
  avatarBg: string;
  setAvatarBg: (v: string) => void;
  avatarIcon: string;
  setAvatarIcon: (v: string) => void;
  defaultRole: "pookie" | "poriki";
  setDefaultRole: (v: "pookie" | "poriki") => void;
  onPhotoError?: (msg: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onPhotoError?.("Please choose an image file.");
      return;
    }
    try {
      const compressed = await compressAvatarFile(file);
      setAvatarUrl(compressed);
      onPhotoError?.("");
    } catch {
      onPhotoError?.("Could not load that image. Try another photo.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#f5eef1]">
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="relative rounded-full focus:outline-none group"
            title="Change profile photo"
            aria-label="Change profile photo"
          >
            <UserAvatarBadge
              name={name}
              avatarUrl={avatarUrl}
              avatarBg={avatarBg}
              avatarIcon={avatarIcon}
              size="lg"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#fffafc] border border-[#1b0a12]/20 shadow-sm flex items-center justify-center text-[#1b0a12] group-hover:bg-[#ff4d7c] group-hover:text-[#fffafc] group-hover:border-[#ff4d7c] transition-colors">
              <Pencil className="w-3 h-3" />
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {AVATAR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setAvatarBg(hex)}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  avatarBg === hex
                    ? "border-[#1b0a12] scale-110"
                    : "border-transparent hover:scale-105"
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Color ${hex}`}
              />
            ))}
            {avatarUrl && (
              <button
                type="button"
                onClick={() => setAvatarUrl(null)}
                className="ml-1 text-[11px] font-semibold text-[#ff4d7c] hover:underline"
              >
                Remove photo
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {AVATAR_ICONS.map((ic) => (
              <button
                key={ic.id}
                type="button"
                onClick={() => {
                  setAvatarIcon(ic.id);
                  if (avatarUrl) setAvatarUrl(null);
                }}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                  avatarIcon === ic.id && !avatarUrl
                    ? "bg-[#1b0a12] text-[#fffafc]"
                    : "bg-[#fffafc] text-[#1b0a12]/70 hover:text-[#1b0a12]"
                }`}
              >
                {ic.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-[#1b0a12]/70 block">
          Display name
        </label>
        <input
          type="text"
          maxLength={32}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="w-full h-11 px-3.5 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/35 text-[13px] font-semibold text-[#1b0a12] focus:outline-none transition-colors"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-[#1b0a12]/70 block">
          Bio
        </label>
        <input
          type="text"
          maxLength={140}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Late night thrillers & rom-coms..."
          className="w-full h-11 px-3.5 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/35 text-[13px] font-medium text-[#1b0a12] focus:outline-none transition-colors"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-[#1b0a12]/70 block">
          Gender
        </label>
        <div className="grid grid-cols-2 gap-1.5 bg-[#f5eef1] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setDefaultRole("pookie")}
            className={`py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              defaultRole === "pookie"
                ? "bg-[#ff4d7c] text-[#fffafc]"
                : "text-[#1b0a12]/65 hover:text-[#1b0a12]"
            }`}
          >
            <svg viewBox="0 0 24 18" className="w-3.5 h-3 fill-current" aria-hidden="true">
              <path d="M12 9C9 3 2 1 1 6c-.8 4 4 8 11 5 7 3 11.8-1 11-5-1-5-8-3-11 3z" />
            </svg>
            <span>Female</span>
          </button>
          <button
            type="button"
            onClick={() => setDefaultRole("poriki")}
            className={`py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              defaultRole === "poriki"
                ? "bg-[#1b0a12] text-[#fffafc]"
                : "text-[#1b0a12]/65 hover:text-[#1b0a12]"
            }`}
          >
            <svg viewBox="0 0 24 14" className="w-4 h-2.5 fill-current" aria-hidden="true">
              <path d="M12 3l1.5-2 1 2c3-1.5 6.5 0 8.5 4-2.5 1-4.5 2-6 4.5-1.5-1.5-3-1-5 1-2-2-3.5-2.5-5-1C5.5 9 3.5 8 1 7c2-4 5.5-5.5 8.5-4l1-2L12 3z" />
            </svg>
            <span>Male</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function PreferencesFieldsSection({
  favoriteGenres,
  toggleGenre,
  preferredLanguages,
  toggleLanguage,
  defaultQuality,
  setDefaultQuality,
  autoplayNext,
  setAutoplayNext,
}: {
  favoriteGenres: string[];
  toggleGenre: (g: string) => void;
  preferredLanguages: string[];
  toggleLanguage: (l: string) => void;
  defaultQuality: "auto" | "1080p" | "720p";
  setDefaultQuality: (q: "auto" | "1080p" | "720p") => void;
  autoplayNext: boolean;
  setAutoplayNext: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-[#1b0a12]/70">
            Favorite genres
          </label>
          <span className="text-[11px] text-[#1b0a12]/45">
            {favoriteGenres.length}/6 selected
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GENRE_OPTIONS.map((g) => {
            const selected = favoriteGenres.includes(g);
            return (
              <button
                key={g}
                type="button"
                onClick={() => toggleGenre(g)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors inline-flex items-center gap-1 ${
                  selected
                    ? "bg-[#ff4d7c] text-[#fffafc]"
                    : "bg-[#f5eef1] text-[#1b0a12]/75 hover:bg-[#eadce1]"
                }`}
              >
                {selected && <Check className="w-3 h-3" />}
                <span>{g}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium text-[#1b0a12]/70 block">
          Preferred audio languages
        </label>
        <div className="flex flex-wrap gap-1.5">
          {LANGUAGE_OPTIONS.map((lang) => {
            const selected = preferredLanguages.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                onClick={() => toggleLanguage(lang)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  selected
                    ? "bg-[#1b0a12] text-[#fffafc]"
                    : "bg-[#f5eef1] text-[#1b0a12]/75 hover:bg-[#eadce1]"
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#1b0a12]/70 block">
            Default stream quality
          </label>
          <div className="grid grid-cols-3 gap-1 bg-[#f5eef1] p-1 rounded-xl">
            {(["auto", "1080p", "720p"] as const).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setDefaultQuality(q)}
                className={`py-1.5 rounded-lg font-mono text-[11px] font-bold uppercase transition-colors ${
                  defaultQuality === q
                    ? "bg-[#1b0a12] text-[#fffafc]"
                    : "text-[#1b0a12]/60"
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#1b0a12]/70 block">
            Series playback
          </label>
          <button
            type="button"
            onClick={() => setAutoplayNext((v) => !v)}
            className="w-full h-10 px-3.5 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] flex items-center justify-between text-xs font-semibold text-[#1b0a12] transition-colors"
          >
            <span>Auto-play next</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono ${
                autoplayNext
                  ? "bg-[#ff4d7c] text-[#fffafc]"
                  : "bg-[#1b0a12]/15 text-[#1b0a12]/65"
              }`}
            >
              {autoplayNext ? "ON" : "OFF"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * First-time 2-step onboarding wizard shown right after initial sign-up.
 */
export function OnboardingModal() {
  const { user, onboardingModalOpen, closeOnboardingModal, updateProfile } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarBg, setAvatarBg] = useState("#ff4d7c");
  const [avatarIcon, setAvatarIcon] = useState("bow");
  const [defaultRole, setDefaultRole] = useState<"pookie" | "poriki">("pookie");

  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(["English"]);
  const [defaultQuality, setDefaultQuality] = useState<"auto" | "1080p" | "720p">("auto");
  const [autoplayNext, setAutoplayNext] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!onboardingModalOpen || !user) return;
    setStep(1);
    setErrorMsg("");
    setName(user.name || "");
    setBio(user.bio || "");
    setAvatarUrl(user.avatarUrl || null);
    setAvatarBg(user.avatarBg || "#ff4d7c");
    setAvatarIcon(user.avatarIcon || "bow");
    setDefaultRole(user.preferences?.defaultRole || "pookie");
    setFavoriteGenres(user.preferences?.favoriteGenres || []);
    setPreferredLanguages(
      user.preferences?.preferredLanguages?.length
        ? user.preferences.preferredLanguages
        : ["English"]
    );
    setDefaultQuality(user.preferences?.defaultQuality || "auto");
    setAutoplayNext(
      typeof user.preferences?.autoplayNext === "boolean"
        ? user.preferences.autoplayNext
        : true
    );
  }, [onboardingModalOpen, user]);

  if (!onboardingModalOpen || !user) return null;

  const toggleGenre = (g: string) => {
    setFavoriteGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g].slice(0, 6)
    );
  };

  const toggleLanguage = (lang: string) => {
    setPreferredLanguages((prev) => {
      if (prev.includes(lang)) {
        return prev.length > 1 ? prev.filter((x) => x !== lang) : prev;
      }
      return [...prev, lang].slice(0, 5);
    });
  };

  const handleSaveAll = async () => {
    if (name.trim().length < 2) {
      setStep(1);
      setErrorMsg("Display name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    setErrorMsg("");
    const res = await updateProfile({
      name: name.trim(),
      bio: bio.trim(),
      avatarUrl,
      avatarBg,
      avatarIcon,
      onboardingCompleted: true,
      preferences: {
        favoriteGenres,
        preferredLanguages,
        defaultQuality,
        autoplayNext,
        defaultRole,
      },
    });
    setSaving(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Could not save profile.");
      return;
    }
    closeOnboardingModal();
  };

  return (
    <div
      onClick={() => {
        if (user.onboardingCompleted) closeOnboardingModal();
      }}
      className="fixed inset-0 z-[106] bg-[#1b0a12]/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="poster-unfold relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-[#fffafc] border border-[#1b0a12]/12 shadow-[0_28px_70px_rgba(27,10,18,0.32)] p-6 sm:p-8 space-y-5"
      >
        {user.onboardingCompleted && (
          <button
            type="button"
            onClick={closeOnboardingModal}
            className="absolute top-5 right-5 p-1.5 rounded-full text-[#1b0a12]/45 hover:text-[#1b0a12] hover:bg-[#f5eef1] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="space-y-1.5 pr-8">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#ff4d7c]">
            Step {step} of 2
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1b0a12]">
            {step === 1 ? "Set up your profile" : "Watch preferences"}
          </h2>
          <p className="text-xs text-[#1b0a12]/55">
            {step === 1
              ? "Customize how you appear across PookieM."
              : "Pick genres and playback defaults for your feed."}
          </p>
        </div>

        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#fff1f4] border border-[#ff4d7c]/35 text-xs font-medium text-[#be123c]">
            {errorMsg}
          </div>
        )}

        {step === 1 ? (
          <>
            <ProfileFieldsSection
              name={name}
              setName={setName}
              bio={bio}
              setBio={setBio}
              avatarUrl={avatarUrl}
              setAvatarUrl={setAvatarUrl}
              avatarBg={avatarBg}
              setAvatarBg={setAvatarBg}
              avatarIcon={avatarIcon}
              setAvatarIcon={setAvatarIcon}
              defaultRole={defaultRole}
              setDefaultRole={setDefaultRole}
              onPhotoError={setErrorMsg}
            />
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  if (name.trim().length < 2) {
                    setErrorMsg("Enter a display name of at least 2 characters.");
                    return;
                  }
                  setErrorMsg("");
                  setStep(2);
                }}
                className="h-11 px-6 rounded-xl bg-[#1b0a12] hover:bg-[#ff4d7c] text-[#fffafc] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Next: Preferences</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        ) : (
          <>
            <PreferencesFieldsSection
              favoriteGenres={favoriteGenres}
              toggleGenre={toggleGenre}
              preferredLanguages={preferredLanguages}
              toggleLanguage={toggleLanguage}
              defaultQuality={defaultQuality}
              setDefaultQuality={setDefaultQuality}
              autoplayNext={autoplayNext}
              setAutoplayNext={setAutoplayNext}
            />
            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="h-11 px-4 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-xs font-semibold text-[#1b0a12] inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAll}
                className="h-11 px-6 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>Save & continue</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Dedicated modal for Edit Profile button (avatar, name, bio, mascot).
 */
export function EditProfileModal() {
  const { user, editProfileModalOpen, closeEditProfileModal, updateProfile } = useAuth();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarBg, setAvatarBg] = useState("#ff4d7c");
  const [avatarIcon, setAvatarIcon] = useState("bow");
  const [defaultRole, setDefaultRole] = useState<"pookie" | "poriki">("pookie");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!editProfileModalOpen || !user) return;
    setErrorMsg("");
    setName(user.name || "");
    setBio(user.bio || "");
    setAvatarUrl(user.avatarUrl || null);
    setAvatarBg(user.avatarBg || "#ff4d7c");
    setAvatarIcon(user.avatarIcon || "bow");
    setDefaultRole(user.preferences?.defaultRole || "pookie");
  }, [editProfileModalOpen, user]);

  if (!editProfileModalOpen || !user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErrorMsg("Display name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    setErrorMsg("");
    const res = await updateProfile({
      name: name.trim(),
      bio: bio.trim(),
      avatarUrl,
      avatarBg,
      avatarIcon,
      preferences: { defaultRole },
    });
    setSaving(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Could not update profile.");
      return;
    }
    closeEditProfileModal();
  };

  return (
    <div
      onClick={closeEditProfileModal}
      className="fixed inset-0 z-[106] bg-[#1b0a12]/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="poster-unfold relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-[#fffafc] border border-[#1b0a12]/12 shadow-[0_28px_70px_rgba(27,10,18,0.32)] p-6 sm:p-8 space-y-5"
      >
        <button
          type="button"
          onClick={closeEditProfileModal}
          className="absolute top-5 right-5 p-1.5 rounded-full text-[#1b0a12]/45 hover:text-[#1b0a12] hover:bg-[#f5eef1] transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 pr-8">
          <h2 className="text-xl font-bold text-[#1b0a12]">Edit Profile</h2>
          <p className="text-xs text-[#1b0a12]/55">
            Update your avatar, name, bio, and couple mascot.
          </p>
        </div>

        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#fff1f4] border border-[#ff4d7c]/35 text-xs font-medium text-[#be123c]">
            {errorMsg}
          </div>
        )}

        <ProfileFieldsSection
          name={name}
          setName={setName}
          bio={bio}
          setBio={setBio}
          avatarUrl={avatarUrl}
          setAvatarUrl={setAvatarUrl}
          avatarBg={avatarBg}
          setAvatarBg={setAvatarBg}
          avatarIcon={avatarIcon}
          setAvatarIcon={setAvatarIcon}
          defaultRole={defaultRole}
          setDefaultRole={setDefaultRole}
          onPhotoError={setErrorMsg}
        />

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={closeEditProfileModal}
            className="h-10 px-4 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-xs font-semibold text-[#1b0a12] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#1b0a12] hover:bg-[#ff4d7c] text-[#fffafc] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>Save profile</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Dedicated modal opened from the Settings gear icon for watch preferences.
 */
export function PreferencesModal() {
  const { user, preferencesModalOpen, closePreferencesModal, updateProfile } = useAuth();
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(["English"]);
  const [defaultQuality, setDefaultQuality] = useState<"auto" | "1080p" | "720p">("auto");
  const [autoplayNext, setAutoplayNext] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!preferencesModalOpen || !user) return;
    setErrorMsg("");
    setFavoriteGenres(user.preferences?.favoriteGenres || []);
    setPreferredLanguages(
      user.preferences?.preferredLanguages?.length
        ? user.preferences.preferredLanguages
        : ["English"]
    );
    setDefaultQuality(user.preferences?.defaultQuality || "auto");
    setAutoplayNext(
      typeof user.preferences?.autoplayNext === "boolean"
        ? user.preferences.autoplayNext
        : true
    );
  }, [preferencesModalOpen, user]);

  if (!preferencesModalOpen || !user) return null;

  const toggleGenre = (g: string) => {
    setFavoriteGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g].slice(0, 6)
    );
  };

  const toggleLanguage = (lang: string) => {
    setPreferredLanguages((prev) => {
      if (prev.includes(lang)) {
        return prev.length > 1 ? prev.filter((x) => x !== lang) : prev;
      }
      return [...prev, lang].slice(0, 5);
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    const res = await updateProfile({
      preferences: {
        favoriteGenres,
        preferredLanguages,
        defaultQuality,
        autoplayNext,
      },
    });
    setSaving(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Could not save preferences.");
      return;
    }
    closePreferencesModal();
  };

  return (
    <div
      onClick={closePreferencesModal}
      className="fixed inset-0 z-[106] bg-[#1b0a12]/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="poster-unfold relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-[#fffafc] border border-[#1b0a12]/12 shadow-[0_28px_70px_rgba(27,10,18,0.32)] p-6 sm:p-8 space-y-5"
      >
        <button
          type="button"
          onClick={closePreferencesModal}
          className="absolute top-5 right-5 p-1.5 rounded-full text-[#1b0a12]/45 hover:text-[#1b0a12] hover:bg-[#f5eef1] transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 pr-8">
          <h2 className="text-xl font-bold text-[#1b0a12]">Preferences</h2>
          <p className="text-xs text-[#1b0a12]/55">
            Personalize genres, audio languages, and default playback settings.
          </p>
        </div>

        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#fff1f4] border border-[#ff4d7c]/35 text-xs font-medium text-[#be123c]">
            {errorMsg}
          </div>
        )}

        <PreferencesFieldsSection
          favoriteGenres={favoriteGenres}
          toggleGenre={toggleGenre}
          preferredLanguages={preferredLanguages}
          toggleLanguage={toggleLanguage}
          defaultQuality={defaultQuality}
          setDefaultQuality={setDefaultQuality}
          autoplayNext={autoplayNext}
          setAutoplayNext={setAutoplayNext}
        />

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={closePreferencesModal}
            className="h-10 px-4 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-xs font-semibold text-[#1b0a12] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>Save preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}
