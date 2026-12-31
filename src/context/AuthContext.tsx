"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { MovieMetadata } from "../types";
import { useRouter } from "next/navigation";

export interface AuthUserPreferences {
  favoriteGenres: string[];
  preferredLanguages: string[];
  defaultQuality: "auto" | "1080p" | "720p";
  autoplayNext: boolean;
  defaultRole: "pookie" | "poriki";
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  avatarBg: string;
  avatarIcon: string;
  bio: string;
  authProviders: ("email" | "google")[];
  emailVerified: boolean;
  onboardingCompleted: boolean;
  preferences: AuthUserPreferences;
  watchlist: MovieMetadata[];
  continueWatching: any[];
  roomsCreatedCount: number;
  watchSeconds: number;
  createdAt: number;
  updatedAt: number;
}

export interface AuthProvidersInfo {
  googleEnabled: boolean;
  emailOtpEnabled: boolean;
  redisEnabled: boolean;
  redisHealthy?: boolean;
}

export interface AuthModalOptions {
  reason?: string;
  defaultMode?: "signin" | "signup";
  onSuccess?: (user: AuthUser) => void;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  providers: AuthProvidersInfo;
  authModalOpen: boolean;
  authModalMode: "signin" | "signup";
  authModalReason: string | null;
  authExternalError: string | null;
  clearAuthExternalError: () => void;
  onboardingModalOpen: boolean;
  editProfileModalOpen: boolean;
  preferencesModalOpen: boolean;
  openAuthModal: (opts?: AuthModalOptions) => void;
  closeAuthModal: () => void;
  openOnboardingModal: () => void;
  closeOnboardingModal: () => void;
  openEditProfileModal: () => void;
  closeEditProfileModal: () => void;
  openPreferencesModal: () => void;
  closePreferencesModal: () => void;
  recordRoomCreated: () => Promise<void>;
  handleAuthSuccess: (loggedInUser: AuthUser) => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  updateProfile: (patch: {
    name?: string;
    bio?: string;
    avatarUrl?: string | null;
    avatarBg?: string;
    avatarIcon?: string;
    onboardingCompleted?: boolean;
    preferences?: Partial<AuthUserPreferences>;
    watchlist?: MovieMetadata[];
    continueWatching?: any[];
  }) => Promise<{ ok: boolean; user?: AuthUser; error?: string }>;
  requireAuth: (reason: string, onAuthed: (u: AuthUser) => void) => void;
  isSaved: (movieId: string) => boolean;
  toggleWatchlist: (movie: MovieMetadata) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<AuthProvidersInfo>({
    googleEnabled: false,
    emailOtpEnabled: false,
    redisEnabled: true,
    redisHealthy: true,
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"signin" | "signup">("signin");
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [authExternalError, setAuthExternalError] = useState<string | null>(null);
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false);
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [preferencesModalOpen, setPreferencesModalOpen] = useState(false);

  const pendingSuccessRef = useRef<((u: AuthUser) => void) | null>(null);
  const router = useRouter();

  const redirectToOnboarding = useCallback(() => {
    if (typeof window === "undefined") return;
    const currentPath = window.location.pathname || "/";
    if (currentPath.startsWith("/onboarding")) return;
    try {
      const current = `${currentPath}${window.location.search}`;
      sessionStorage.setItem("pookiem_post_onboarding_url", current);
    } catch {}
    router.replace("/onboarding");
  }, [router]);

  const syncUserIdentityLocally = useCallback((u: AuthUser | null) => {
    if (typeof window === "undefined") return;
    try {
      if (!u) {
        localStorage.removeItem("pookiem_cached_user");
        return;
      }
      localStorage.setItem("pookiem_cached_user", JSON.stringify(u));
      if (u.name) localStorage.setItem("pookiem_name", u.name);
      if (u.preferences?.defaultRole) {
        localStorage.setItem("pookiem_role", u.preferences.defaultRole);
      }
      if (Array.isArray(u.watchlist)) {
        localStorage.setItem("tgcloud_bookmarks", JSON.stringify(u.watchlist));
      }
    } catch {}
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return null;
      const json = await res.json();
      if (json.providers) setProviders(json.providers);
      // Avoid logging out on transient DB unavailability
      if (!json.user && json.providers?.redisHealthy === false) {
        return null;
      }
      const u: AuthUser | null = json.user || null;
      setUser(u);
      syncUserIdentityLocally(u);
      return u;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, [syncUserIdentityLocally]);

  useEffect(() => {
    try {
      const cachedRaw = localStorage.getItem("pookiem_cached_user");
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed?.id && parsed?.email) {
          setUser(parsed);
          setLoading(false);
        }
      }
    } catch {}
    refreshUser();
  }, [refreshUser]);

  // Ensure any authenticated user who has not completed onboarding reaches /onboarding reliably
  useEffect(() => {
    if (loading || !user || user.onboardingCompleted) return;
    redirectToOnboarding();
  }, [user, loading, redirectToOnboarding]);

  // Surface any Google OAuth callback error in URL cleanly
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const errCode = url.searchParams.get("auth_error");
    if (!errCode) return;

    const msgMap: Record<string, string> = {
      google_not_configured:
        "Google Sign-In is not configured yet (add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in Vercel).",
      google_cancelled: "Google sign-in was cancelled.",
      google_invalid_state: "Google sign-in expired. Please try again.",
      google_token_failed: "Google verification failed. Check redirect URI & client secret.",
      google_profile_failed: "Could not read your Google profile.",
      google_no_email: "No verified email returned by Google.",
      google_db_unavailable:
        "Account database unavailable: check MONGODB_URI in Vercel (and ensure Atlas allows network access 0.0.0.0/0).",
      google_callback_error: "Something went wrong signing in with Google.",
    };

    setAuthExternalError(msgMap[errCode] || "Could not complete Google sign-in.");
    setAuthModalOpen(true);
    url.searchParams.delete("auth_error");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  }, []);

  const openAuthModal = useCallback((opts?: AuthModalOptions) => {
    setAuthModalMode(opts?.defaultMode || "signin");
    setAuthModalReason(opts?.reason || null);
    pendingSuccessRef.current = opts?.onSuccess || null;
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
    pendingSuccessRef.current = null;
  }, []);

  const openOnboardingModal = useCallback(() => {
    redirectToOnboarding();
  }, [redirectToOnboarding]);

  const closeOnboardingModal = useCallback(() => {
    setOnboardingModalOpen(false);
  }, []);

  const openEditProfileModal = useCallback(() => {
    setEditProfileModalOpen(true);
  }, []);

  const closeEditProfileModal = useCallback(() => {
    setEditProfileModalOpen(false);
  }, []);

  const openPreferencesModal = useCallback(() => {
    setPreferencesModalOpen(true);
  }, []);

  const closePreferencesModal = useCallback(() => {
    setPreferencesModalOpen(false);
  }, []);

  const recordRoomCreated = useCallback(async () => {
    if (!user) return;
    setUser((prev) =>
      prev ? { ...prev, roomsCreatedCount: (prev.roomsCreatedCount || 0) + 1 } : prev
    );
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ incrementRoomsCreated: true }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.user) setUser(json.user);
      }
    } catch {}
  }, [user]);

  const clearAuthExternalError = useCallback(() => {
    setAuthExternalError(null);
  }, []);

  const handleAuthSuccess = useCallback(
    async (loggedInUser: AuthUser) => {
      let current = loggedInUser;

      // Merge any locally saved bookmarks on first login if cloud list was empty or has extras
      if (typeof window !== "undefined") {
        try {
          const localRaw = localStorage.getItem("tgcloud_bookmarks");
          if (localRaw) {
            const localSaved = JSON.parse(localRaw);
            if (Array.isArray(localSaved) && localSaved.length > 0) {
              const cloudIds = new Set((current.watchlist || []).map((m) => m.id));
              const extras = localSaved.filter((m: any) => m?.id && !cloudIds.has(m.id));
              if (extras.length > 0) {
                const merged = [...extras, ...(current.watchlist || [])].slice(0, 120);
                const patchRes = await fetch("/api/profile", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ watchlist: merged }),
                });
                if (patchRes.ok) {
                  const patchJson = await patchRes.json();
                  if (patchJson.user) current = patchJson.user;
                }
              }
            }
          }
        } catch {}
      }

      setUser(current);
      syncUserIdentityLocally(current);
      setAuthModalOpen(false);
      setAuthModalReason(null);
      setAuthExternalError(null);

      const cb = pendingSuccessRef.current;
      pendingSuccessRef.current = null;

      if (!current.onboardingCompleted) {
        redirectToOnboarding();
        return;
      }

      if (cb) cb(current);
    },
    [syncUserIdentityLocally, redirectToOnboarding]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    setUser(null);
    setOnboardingModalOpen(false);
    try {
      localStorage.removeItem("pookiem_cached_user");
      localStorage.removeItem("tgcloud_bookmarks");
    } catch {}
  }, []);

  const updateProfile = useCallback(
    async (patch: {
      name?: string;
      bio?: string;
      avatarUrl?: string | null;
      avatarBg?: string;
      avatarIcon?: string;
      onboardingCompleted?: boolean;
      preferences?: Partial<AuthUserPreferences>;
      watchlist?: MovieMetadata[];
      continueWatching?: any[];
    }) => {
      try {
        const res = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const json = await res.json();
        if (!res.ok) {
          return { ok: false, error: json.error || "Could not save profile." };
        }
        if (json.user) {
          setUser(json.user);
          syncUserIdentityLocally(json.user);
          return { ok: true, user: json.user as AuthUser };
        }
        return { ok: false, error: "Profile update failed." };
      } catch {
        return { ok: false, error: "Network error saving profile." };
      }
    },
    [syncUserIdentityLocally]
  );

  const requireAuth = useCallback(
    (reason: string, onAuthed: (u: AuthUser) => void) => {
      if (user) {
        onAuthed(user);
        return;
      }
      openAuthModal({
        reason,
        defaultMode: "signin",
        onSuccess: onAuthed,
      });
    },
    [user, openAuthModal]
  );

  const isSaved = useCallback(
    (movieId: string): boolean => {
      if (!user || !movieId) return false;
      return (user.watchlist || []).some((m) => m.id === movieId);
    },
    [user]
  );

  const toggleWatchlist = useCallback(
    async (movie: MovieMetadata): Promise<boolean> => {
      if (!user) {
        openAuthModal({
          reason: "Sign in to save movies and series to your Watchlist",
          defaultMode: "signin",
          onSuccess: async (authedUser) => {
            try {
              const res = await fetch("/api/profile/watchlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ movie, action: "add" }),
              });
              if (res.ok) {
                const json = await res.json();
                if (json.user) {
                  setUser(json.user);
                  syncUserIdentityLocally(json.user);
                }
              } else {
                setUser(authedUser);
              }
            } catch {}
          },
        });
        return false;
      }

      const wasSaved = (user.watchlist || []).some((m) => m.id === movie.id);
      const optimisticList = wasSaved
        ? user.watchlist.filter((m) => m.id !== movie.id)
        : [movie, ...(user.watchlist || [])];

      setUser((prev) => (prev ? { ...prev, watchlist: optimisticList } : prev));
      try {
        localStorage.setItem("tgcloud_bookmarks", JSON.stringify(optimisticList));
      } catch {}

      try {
        const res = await fetch("/api/profile/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movie }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.user) {
            setUser(json.user);
            syncUserIdentityLocally(json.user);
          }
          return Boolean(json.saved);
        }
      } catch {}
      return !wasSaved;
    },
    [user, openAuthModal, syncUserIdentityLocally]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        providers,
        authModalOpen,
        authModalMode,
        authModalReason,
        authExternalError,
        clearAuthExternalError,
        onboardingModalOpen,
        editProfileModalOpen,
        preferencesModalOpen,
        openAuthModal,
        closeAuthModal,
        openOnboardingModal,
        closeOnboardingModal,
        openEditProfileModal,
        closeEditProfileModal,
        openPreferencesModal,
        closePreferencesModal,
        recordRoomCreated,
        handleAuthSuccess,
        refreshUser,
        logout,
        updateProfile,
        requireAuth,
        isSaved,
        toggleWatchlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
