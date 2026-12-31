import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, saveUser, toSafeUser } from "../../../../lib/authServer";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to manage your Watchlist." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const movie = body.movie;
    const movieId = String(movie?.id || body.movieId || "").trim();

    if (!movieId) {
      return NextResponse.json({ error: "Missing movie id." }, { status: 400 });
    }

    const current = Array.isArray(user.watchlist) ? user.watchlist : [];
    const exists = current.some((m: any) => m?.id === movieId);

    let nextList: any[];
    if (body.action === "remove" || (body.action !== "add" && exists)) {
      nextList = current.filter((m: any) => m?.id !== movieId);
    } else if (movie) {
      nextList = [movie, ...current.filter((m: any) => m?.id !== movieId)].slice(0, 120);
    } else {
      return NextResponse.json({ error: "Missing movie data." }, { status: 400 });
    }

    user.watchlist = nextList;
    const updated = await saveUser(user);
    return NextResponse.json({
      ok: true,
      saved: !exists || body.action === "add",
      user: toSafeUser(updated),
    });
  } catch {
    return NextResponse.json({ error: "Could not update Watchlist." }, { status: 400 });
  }
}
