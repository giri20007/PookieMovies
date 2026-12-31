import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  if (!q) {
    return NextResponse.json({ key: null }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
      }
    );

    if (!res.ok) {
      return NextResponse.json({ key: null });
    }

    const html = await res.text();
    const matches = Array.from(html.matchAll(/\/watch\?v=([a-zA-Z0-9_-]{11})/g));
    if (matches && matches.length > 0) {
      for (const m of matches) {
        const vid = m[1];
        if (vid && vid.length === 11) {
          return NextResponse.json({ key: vid });
        }
      }
    }

    return NextResponse.json({ key: null });
  } catch (err) {
    console.error("Failed to search YouTube trailer:", err);
    return NextResponse.json({ key: null });
  }
}
