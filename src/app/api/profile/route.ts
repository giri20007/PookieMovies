import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_PREFERENCES,
  getAuthenticatedUser,
  saveUser,
  toSafeUser,
} from "../../../lib/authServer";

export async function PATCH(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      user.name = body.name.trim().slice(0, 32);
    }
    if (typeof body.bio === "string") {
      user.bio = body.bio.trim().slice(0, 140);
    }
    if (typeof body.avatarBg === "string" && /^#[0-9a-fA-F]{6}$/.test(body.avatarBg)) {
      user.avatarBg = body.avatarBg;
    }
    if (typeof body.avatarIcon === "string") {
      user.avatarIcon = body.avatarIcon.slice(0, 20);
    }
    if (body.avatarUrl === null) {
      user.avatarUrl = null;
    } else if (typeof body.avatarUrl === "string") {
      const trimmed = body.avatarUrl.trim();
      const isHttpsUrl = /^https:\/\/.+/i.test(trimmed) && trimmed.length <= 500;
      const isDataImage =
        /^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i.test(trimmed) &&
        trimmed.length <= 240000;
      if (isHttpsUrl || isDataImage) {
        user.avatarUrl = trimmed;
      }
    }
    if (typeof body.onboardingCompleted === "boolean") {
      user.onboardingCompleted = body.onboardingCompleted;
    }
    if (body.preferences && typeof body.preferences === "object") {
      const p = body.preferences;
      user.preferences = {
        ...DEFAULT_PREFERENCES,
        ...(user.preferences || {}),
        ...(Array.isArray(p.favoriteGenres)
          ? {
              favoriteGenres: p.favoriteGenres
                .map((g: any) => String(g).trim())
                .filter(Boolean)
                .slice(0, 8),
            }
          : {}),
        ...(Array.isArray(p.preferredLanguages)
          ? {
              preferredLanguages: p.preferredLanguages
                .map((l: any) => String(l).trim())
                .filter(Boolean)
                .slice(0, 6),
            }
          : {}),
        ...(p.defaultQuality === "auto" ||
        p.defaultQuality === "1080p" ||
        p.defaultQuality === "720p"
          ? { defaultQuality: p.defaultQuality }
          : {}),
        ...(typeof p.autoplayNext === "boolean" ? { autoplayNext: p.autoplayNext } : {}),
        ...(p.defaultRole === "pookie" || p.defaultRole === "poriki"
          ? { defaultRole: p.defaultRole }
          : {}),
      };
    }

    if (Array.isArray(body.watchlist)) {
      // Merge unique items keeping latest order up to 120 items
      const seen = new Set<string>();
      const merged: any[] = [];
      for (const item of body.watchlist) {
        if (item?.id && !seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      user.watchlist = merged.slice(0, 120);
    }

    if (Array.isArray(body.continueWatching)) {
      user.continueWatching = body.continueWatching.slice(0, 40);
    }

    if (body.incrementRoomsCreated === true) {
      user.roomsCreatedCount = (user.roomsCreatedCount || 0) + 1;
    }

    if (typeof body.addWatchSeconds === "number" && Number.isFinite(body.addWatchSeconds)) {
      const clamped = Math.max(0, Math.min(300, Math.round(body.addWatchSeconds)));
      if (clamped > 0) {
        user.watchSeconds = (user.watchSeconds || 0) + clamped;
      }
    }

    const updated = await saveUser(user);
    return NextResponse.json({ ok: true, user: toSafeUser(updated) });
  } catch {
    return NextResponse.json({ error: "Invalid profile update." }, { status: 400 });
  }
}
