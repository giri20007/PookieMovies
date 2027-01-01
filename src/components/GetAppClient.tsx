"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Moon,
  Play,
  Plus,
  Smartphone,
  Sun,
  Tablet,
  Users,
  X,
} from "lucide-react";
import { PookieMFooter } from "./PookieMBrand";
import { StoryBow } from "./StoryBow";
import { WinterSnow, type WinterMode } from "./WinterSnow";
import { ButtonSnowCap, MiniChristmasTree, SantaCap } from "./WinterDecor";

gsap.registerPlugin(ScrollTrigger);

export interface ReleaseInfo {
  version: string;
  sizeLabel: string;
  downloadUrl: string;
  releaseUrl: string;
  publishedLabel: string;
}

interface GetAppClientProps {
  release: ReleaseInfo;
}

interface ScreenItem {
  src: string;
  title: string;
  caption: string;
  kind: "phone" | "tablet";
}

const FEATURE_TABS = [
  {
    id: "discover",
    label: "Discovery",
    num: "01",
    eyebrow: "Fresh Catalog",
    title: "Every row stays fresh.",
    body: "Top 10, Trending, New Movies, and Series pull from dedicated catalog pages and deduplicate across the whole screen — so the same poster never repeats row after row.",
    bullets: [
      "Deduplicated rows across Home & Search",
      "TMDB artwork with real ratings & release years",
      "Saved Watchlist synced with your profile",
    ],
    image: "/showcase/tablet-rows.png",
    imageAlt: "PookieMovies Top 10 and Trending rows",
    glow: "rgba(255, 77, 124, 0.24)",
  },
  {
    id: "playback",
    label: "Playback",
    num: "02",
    eyebrow: "movi.wasm Engine",
    title: "Pick the exact release you want.",
    body: "Built-in codec compatibility checks read HEVC, DV, HDR, DS4K, and SDR tags right from filenames, with Picture-in-Picture playback tuned for Android.",
    bullets: [
      "Automatic codec & audio track checks",
      "Primary + fallback streams with subtitles",
      "Native Picture-in-Picture & back-button support",
    ],
    image: "/showcase/tablet-detail.png",
    imageAlt: "PookieMovies title detail and quality selector",
    glow: "rgba(217, 70, 239, 0.22)",
  },
  {
    id: "together",
    label: "Together & Offline",
    num: "03",
    eyebrow: "Sync & Downloads",
    title: "Made for two. Built to travel.",
    body: "Host a private Watch Together room synced over PeerJS P2P with voice chat and relay fallback. Save movies offline across 4 parallel Range streams.",
    bullets: [
      "Frame-synced rooms with live chat & voice",
      "4× parallel offline downloads with pause & retry",
      "HTTPS-only security with zero ads or popups",
    ],
    image: "/showcase/tablet-onboarding.png",
    imageAlt: "PookieMovies profile onboarding experience",
    pairImage: "/showcase/mobile-rows.png",
    pairAlt: "PookieMovies Android feed",
    glow: "rgba(251, 113, 133, 0.24)",
  },
];

const PHONE_SCREENS: ScreenItem[] = [
  {
    src: "/showcase/mobile-home.png",
    title: "Home & Featured Hero",
    caption: "Floating glass navigation dock with one-tap Play and Watchlist.",
    kind: "phone",
  },
  {
    src: "/showcase/mobile-rows.png",
    title: "Top 10 & Trending Feed",
    caption: "Ranked posters, real ratings, and smooth vertical browsing.",
    kind: "phone",
  },
];

const TABLET_SCREENS: ScreenItem[] = [
  {
    src: "/showcase/tablet-home.png",
    title: "Landscape Home",
    caption: "Full-bleed artwork set over the blush-silk linen texture.",
    kind: "tablet",
  },
  {
    src: "/showcase/tablet-rows.png",
    title: "Curated Discovery Rows",
    caption: "Deduplicated Top 10, Trending, New Movies, and Series.",
    kind: "tablet",
  },
  {
    src: "/showcase/tablet-detail.png",
    title: "Title Detail & Stream Files",
    caption: "Backdrops, metadata chips, trailers, and per-file quality tags.",
    kind: "tablet",
  },
  {
    src: "/showcase/tablet-onboarding.png",
    title: "Profile Onboarding",
    caption: "Choose an avatar, mascot companion, and favorite genres.",
    kind: "tablet",
  },
];

const FAQS = [
  {
    q: "Why isn’t PookieMovies on the Play Store?",
    a: "Publishing directly through GitHub Releases keeps every update immediate, ad-free, and auditable. Each APK is compiled automatically by GitHub Actions straight from this repository.",
  },
  {
    q: "Is the APK safe to install?",
    a: "The Android wrapper enforces HTTPS-only transport (cleartext disabled), turns off cloud backup, and requests no contacts, SMS, or location permissions. Camera and microphone are marked optional strictly for Watch Together calls.",
  },
  {
    q: "How do I install future updates?",
    a: "Download the newest PookieMovies.apk from the Releases page and open it to install directly over your previous build.",
  },
  {
    q: "Why use Email OTP instead of Google Sign-In inside the app?",
    a: "Android WebView blocks standard Google OAuth popups in embedded apps. Email OTP completes reliably inside the APK and keeps your profile and watchlist synced.",
  },
];

/** Pointer-reactive 3D tilt wrapper with soft specular cursor sheen (desktop pointers). */
function TiltFrame({
  children,
  className = "",
  maxTilt = 4.5,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * maxTilt * 2;
      const ry = (px - 0.5) * maxTilt * 2;
      el.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0,-2px,0)`;
      if (sheenRef.current) {
        sheenRef.current.style.opacity = "1";
        sheenRef.current.style.background = `radial-gradient(circle 280px at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.2), transparent 65%)`;
      }
    },
    [maxTilt]
  );

  const handleLeave = useCallback(() => {
    const el = ref.current;
    if (el) {
      el.style.transform =
        "perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0,0,0)";
    }
    if (sheenRef.current) sheenRef.current.style.opacity = "0";
  }, []);

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
      style={{ willChange: "transform" }}
    >
      {children}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}

/** Smooth magnetic pull on primary CTA buttons (desktop) + tactile press feedback. */
function MagneticLink({
  href,
  className,
  children,
  topDecor,
  style,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
  topDecor?: React.ReactNode;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  const onMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
    const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
    gsap.to(el, {
      x: dx,
      y: dy,
      duration: 0.32,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  const onLeave = () => {
    if (!ref.current) return;
    gsap.to(ref.current, {
      x: 0,
      y: 0,
      duration: 0.55,
      ease: "elastic.out(1, 0.55)",
      overwrite: "auto",
    });
  };

  return (
    <a
      ref={ref}
      href={href}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`relative active:scale-[0.97] ${className}`}
      style={{ willChange: "transform", ...style }}
    >
      <span aria-hidden="true" className="pkm-sheen-layer" />
      {topDecor}
      {children}
    </a>
  );
}

export function GetAppClient({ release }: GetAppClientProps) {
  const [galleryMode, setGalleryMode] = useState<"phone" | "tablet">("tablet");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [activeAct, setActiveAct] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [mode, setMode] = useState<WinterMode>("light");

  // Restore saved Light (Fade) / Dark (Berry) choice
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("pkm-getapp-mode");
      if (saved === "light" || saved === "dark") setMode(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Activate Fade (light) or Berry (dark) theme while /get-app is mounted (hides fixed .paper SVG layer)
  useEffect(() => {
    document.documentElement.classList.add("winter-night");
    document.body.classList.add("winter-night");
    document.documentElement.setAttribute("data-winter-mode", mode);
    return () => {
      document.documentElement.classList.remove("winter-night");
      document.body.classList.remove("winter-night");
      document.documentElement.removeAttribute("data-winter-mode");
    };
  }, [mode]);

  const toggleMode = () => {
    setMode((prev) => {
      const next: WinterMode = prev === "light" ? "dark" : "light";
      try {
        window.localStorage.setItem("pkm-getapp-mode", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const isDark = mode === "dark";

  const rootRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const heroTabletWrapRef = useRef<HTMLDivElement>(null);
  const heroPhoneWrapRef = useRef<HTMLDivElement>(null);
  const mouseTabletRef = useRef<HTMLDivElement>(null);
  const mousePhoneRef = useRef<HTMLDivElement>(null);
  const mouseWatermarkRef = useRef<HTMLDivElement>(null);
  const featurePanelRef = useRef<HTMLDivElement>(null);
  const galleryGridRef = useRef<HTMLDivElement>(null);
  const installSpineRef = useRef<HTMLDivElement>(null);
  const ctaCardRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const activeScreens =
    galleryMode === "phone" ? PHONE_SCREENS : TABLET_SCREENS;
  const activeLightbox =
    lightboxIdx !== null ? activeScreens[lightboxIdx] || null : null;

  const openLightbox = (shot: ScreenItem) => {
    const targetList =
      shot.kind === "phone" ? PHONE_SCREENS : TABLET_SCREENS;
    if (shot.kind !== galleryMode) {
      setGalleryMode(shot.kind);
    }
    const idx = targetList.findIndex((s) => s.src === shot.src);
    setLightboxIdx(idx >= 0 ? idx : 0);
  };

  // Smooth GSAP feature tab crossfade
  useEffect(() => {
    const panel = featurePanelRef.current;
    if (!panel) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      panel,
      { opacity: 0, y: 14, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "power3.out", clearProps: "transform" }
    );
  }, [activeAct]);

  // Smooth GSAP device showcase transition whenever Phone / Tablet toggles
  useEffect(() => {
    const grid = galleryGridRef.current;
    if (!grid) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cards = grid.querySelectorAll("[data-gallery-card]");
    gsap.fromTo(
      cards,
      {
        opacity: 0,
        y: 22,
        scale: 0.96,
        rotateX: 5,
        transformPerspective: 1000,
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        rotateX: 0,
        duration: 0.58,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      }
    );
  }, [galleryMode]);

  // Master GSAP + ScrollTrigger Choreography (respects prefers-reduced-motion)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        reduce: "(prefers-reduced-motion: reduce)",
        motion: "(prefers-reduced-motion: no-preference)",
        desktop: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
      },
      (context) => {
        const { reduce, desktop } = context.conditions || {};
        if (reduce) {
          gsap.set("[data-hero-word], [data-hero-fade], [data-hero-device]", {
            opacity: 1,
            y: 0,
            x: 0,
            scale: 1,
            rotateX: 0,
            rotateY: 0,
          });
          return;
        }

        // 1. Global Scroll Progress Hairline
        if (progressBarRef.current) {
          gsap.fromTo(
            progressBarRef.current,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: root,
                start: "top top",
                end: "bottom bottom",
                scrub: 0.15,
              },
            }
          );
        }

        // 2. Hero Cinematic Entrance Timeline
        const heroTl = gsap.timeline({
          defaults: { ease: "power4.out" },
        });

        heroTl
          .fromTo(
            "[data-hero-word]",
            { yPercent: 112, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.92,
              stagger: 0.085,
              clearProps: "willChange",
            },
            0.14
          )
          .fromTo(
            "[data-hero-fade]",
            { y: 20, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.72,
              stagger: 0.08,
              ease: "power3.out",
            },
            0.3
          )
          .fromTo(
            heroTabletWrapRef.current,
            {
              y: 52,
              opacity: 0,
              scale: 0.95,
              rotateX: 9,
              transformPerspective: 1400,
            },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              rotateX: 0,
              duration: 1.05,
              ease: "power3.out",
            },
            0.44
          )
          .fromTo(
            heroPhoneWrapRef.current,
            {
              y: 70,
              x: -18,
              opacity: 0,
              scale: 0.93,
              rotateY: 12,
              rotateZ: -4,
              transformPerspective: 1200,
            },
            {
              y: 0,
              x: 0,
              opacity: 1,
              scale: 1,
              rotateY: 0,
              rotateZ: -2,
              duration: 1.0,
              ease: "power3.out",
            },
            0.58
          )
          .fromTo(
            "[data-hero-chip]",
            { opacity: 0, y: 14, scale: 0.94 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.65,
              stagger: 0.1,
              ease: "power3.out",
            },
            0.78
          );

        // 3. Hero Scrubbed 3D Depth Exit
        if (heroSectionRef.current) {
          gsap.to(heroTabletWrapRef.current, {
            y: -44,
            rotateX: 7,
            scale: 0.955,
            transformPerspective: 1400,
            ease: "none",
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.55,
            },
          });

          gsap.to(heroPhoneWrapRef.current, {
            y: -108,
            rotateZ: 0,
            ease: "none",
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.55,
            },
          });

          gsap.to("[data-hero-watermark]", {
            x: -85,
            y: 36,
            ease: "none",
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          });
        }

        // 4. Desktop Mouse-Follow Parallax (subtle & silky via quickTo)
        const cleanupMouse: (() => void)[] = [];
        if (desktop && heroSectionRef.current) {
          const tX = mouseTabletRef.current
            ? gsap.quickTo(mouseTabletRef.current, "x", { duration: 0.7, ease: "power3.out" })
            : null;
          const tY = mouseTabletRef.current
            ? gsap.quickTo(mouseTabletRef.current, "y", { duration: 0.7, ease: "power3.out" })
            : null;
          const pX = mousePhoneRef.current
            ? gsap.quickTo(mousePhoneRef.current, "x", { duration: 0.6, ease: "power3.out" })
            : null;
          const pY = mousePhoneRef.current
            ? gsap.quickTo(mousePhoneRef.current, "y", { duration: 0.6, ease: "power3.out" })
            : null;
          const wX = mouseWatermarkRef.current
            ? gsap.quickTo(mouseWatermarkRef.current, "x", { duration: 1.0, ease: "power2.out" })
            : null;

          const heroEl = heroSectionRef.current;
          const onHeroMove = (e: MouseEvent) => {
            const r = heroEl.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            tX?.(nx * 14);
            tY?.(ny * 10);
            pX?.(nx * 26);
            pY?.(ny * 16);
            wX?.(-nx * 28);
          };
          const onHeroLeave = () => {
            tX?.(0);
            tY?.(0);
            pX?.(0);
            pY?.(0);
            wX?.(0);
          };
          heroEl.addEventListener("mousemove", onHeroMove);
          heroEl.addEventListener("mouseleave", onHeroLeave);
          cleanupMouse.push(() => {
            heroEl.removeEventListener("mousemove", onHeroMove);
            heroEl.removeEventListener("mouseleave", onHeroLeave);
          });
        }

        // 5. Generic Scroll Reveals & Hairline Draws
        gsap.utils.toArray<HTMLElement>("[data-gsap-line]").forEach((line) => {
          gsap.fromTo(
            line,
            { scaleX: 0, transformOrigin: "left center" },
            {
              scaleX: 1,
              duration: 0.95,
              ease: "power3.out",
              scrollTrigger: {
                trigger: line,
                start: "top 90%",
                once: true,
              },
            }
          );
        });

        gsap.utils.toArray<HTMLElement>("[data-gsap-stagger]").forEach((group) => {
          const items = group.querySelectorAll("[data-gsap-item]");
          gsap.fromTo(
            items,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.72,
              stagger: 0.09,
              ease: "power3.out",
              scrollTrigger: {
                trigger: group,
                start: "top 85%",
                once: true,
              },
            }
          );
        });

        // 6. Interactive Features Card Entrance
        gsap.fromTo(
          "[data-features-card]",
          { opacity: 0, y: 30, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "[data-features-card]",
              start: "top 86%",
              once: true,
            },
          }
        );

        // 7. Scrubbed Counter-Scrolling Filmstrip (tablet/desktop)
        gsap.fromTo(
          "[data-strip-top]",
          { x: -72 },
          {
            x: 72,
            ease: "none",
            scrollTrigger: {
              trigger: "[data-strip-wrap]",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          }
        );

        gsap.fromTo(
          "[data-strip-bot]",
          { x: 72 },
          {
            x: -72,
            ease: "none",
            scrollTrigger: {
              trigger: "[data-strip-wrap]",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          }
        );

        // 9. Install Vertical Spine Scrub + Step Illumination
        if (installSpineRef.current) {
          let last = 0;
          gsap.fromTo(
            installSpineRef.current,
            { scaleY: 0, transformOrigin: "top center" },
            {
              scaleY: 1,
              ease: "none",
              scrollTrigger: {
                trigger: "#install",
                start: "top 72%",
                end: "bottom 72%",
                scrub: 0.35,
                onUpdate: (self) => {
                  const p = self.progress;
                  const next = p < 0.28 ? 0 : p < 0.62 ? 1 : 2;
                  if (next !== last) {
                    last = next;
                    setActiveStep(next);
                  }
                },
              },
            }
          );
        }

        // 10. Release Ledger Depth Entrance
        gsap.fromTo(
          "[data-release-card]",
          { opacity: 0, y: 34, scale: 0.96, rotateX: 4, transformPerspective: 1100 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            rotateX: 0,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "[data-release-card]",
              start: "top 86%",
              once: true,
            },
          }
        );

        // 11. Closing CTA Curtain Reveal
        if (ctaCardRef.current) {
          gsap.fromTo(
            ctaCardRef.current,
            { opacity: 0.55, y: 42, scale: 0.94 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: ctaCardRef.current,
                start: "top 95%",
                end: "top 45%",
                scrub: 0.5,
              },
            }
          );
        }

        // 12. Subtle Footer Entrance
        gsap.fromTo(
          "[data-footer-wrap]",
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "[data-footer-wrap]",
              start: "top 95%",
              once: true,
            },
          }
        );

        // Refresh ScrollTrigger once images finish decoding so pin/scrub offsets stay exact
        const refreshTimers: number[] = [];
        const scheduleRefresh = () => {
          const t = window.setTimeout(() => ScrollTrigger.refresh(), 80);
          refreshTimers.push(t);
        };
        const imgs = Array.from(root.querySelectorAll("img"));
        const onImgDone = () => scheduleRefresh();
        imgs.forEach((img) => {
          if (!img.complete) {
            img.addEventListener("load", onImgDone, { once: true });
            img.addEventListener("error", onImgDone, { once: true });
          }
        });
        window.addEventListener("load", onImgDone, { once: true });

        return () => {
          cleanupMouse.forEach((fn) => fn());
          refreshTimers.forEach((t) => window.clearTimeout(t));
          imgs.forEach((img) => {
            img.removeEventListener("load", onImgDone);
            img.removeEventListener("error", onImgDone);
          });
          window.removeEventListener("load", onImgDone);
        };
      },
      root
    );

    return () => mm.revert();
  }, []);

  // Lightbox keyboard navigation + scroll lock
  useEffect(() => {
    if (lightboxIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") {
        setLightboxIdx((i) =>
          i === null ? null : (i + 1) % activeScreens.length
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIdx((i) =>
          i === null
            ? null
            : (i - 1 + activeScreens.length) % activeScreens.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIdx, activeScreens.length]);

  // Optional mobile swipe support for gallery toggle & lightbox
  const onGalleryTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };
  const onGalleryTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 56) {
      setGalleryMode(dx < 0 ? "tablet" : "phone");
    }
  };
  const onLightboxTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 48) {
      setLightboxIdx((i) => {
        if (i === null) return null;
        return dx < 0
          ? (i + 1) % activeScreens.length
          : (i - 1 + activeScreens.length) % activeScreens.length;
      });
    }
  };

  return (
    <div
      ref={rootRef}
      data-winter-mode={mode}
      className="pkm-winter-sky min-h-screen w-full overflow-x-clip"
      style={{ color: "var(--wt-hero-text)" }}
    >
      {/* Lag-free sprite-cached snowfall tuned for Fade (light) & Berry (dark) */}
      <WinterSnow mode={mode} />

      {/* Living randomly-perching PookieM butterfly/bow */}
      <StoryBow alwaysDark={isDark} />

      {/* Ultra-thin Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] pointer-events-none"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left"
          style={{
            background: "var(--wt-progress)",
            transform: "scaleX(0)",
            willChange: "transform",
          }}
        />
      </div>

      {/* Compact corner Light (Fade) / Dark (Berry) toggle switch (zero navbar, zero backdrop-blur) */}
      <button
        type="button"
        onClick={toggleMode}
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? "Switch to light Fade theme" : "Switch to dark Berry theme"}
        title={isDark ? "Light mode (Fade)" : "Dark mode (Berry)"}
        className="fixed right-4 top-4 z-40 inline-flex h-8 w-[60px] items-center rounded-full border p-0.5 shadow-[0_8px_20px_-6px_rgba(27,10,18,0.45)] transition-colors duration-300 active:scale-95"
        style={{
          backgroundColor: "var(--wt-toggle-bg)",
          borderColor: "var(--wt-toggle-border)",
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1 top-1 h-6 w-6 rounded-full shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            backgroundColor: "var(--wt-toggle-knob)",
            transform: isDark ? "translateX(26px)" : "translateX(0px)",
          }}
        />
        <span
          className="relative z-10 flex h-6 w-7 items-center justify-center transition-colors duration-300"
          style={{
            color: !isDark
              ? "var(--wt-toggle-icon-active)"
              : "var(--wt-toggle-icon-idle)",
          }}
        >
          <Sun className="h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
        <span
          className="relative z-10 flex h-6 w-7 items-center justify-center transition-colors duration-300"
          style={{
            color: isDark
              ? "var(--wt-toggle-icon-active)"
              : "var(--wt-toggle-icon-idle)",
          }}
        >
          <Moon className="h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
      </button>

      {/* HERO SECTION (no top navbar for clean immersion) */}
      <section
        id="top"
        ref={heroSectionRef}
        className="relative mx-auto max-w-6xl px-5 pt-14 sm:pt-16"
      >
        {/* Giant drifting background watermark */}
        <div
          ref={mouseWatermarkRef}
          aria-hidden="true"
          className="pointer-events-none select-none absolute -top-2 left-1/2 -translate-x-1/2"
        >
          <div
            data-hero-watermark
            className="font-display text-[clamp(8rem,26vw,22rem)] leading-none tracking-tight whitespace-nowrap"
            style={{ color: "var(--wt-watermark)", willChange: "transform" }}
          >
            POOKIEM
          </div>
        </div>

        <div className="relative mx-auto max-w-3xl text-center">
          {/* Official PookieM Wordmark — matches main app header & footer logo + Santa cap */}
          <div
            aria-label="PookieM"
            className="mb-3.5 inline-flex items-center justify-center font-display text-[36px] sm:text-5xl tracking-wide leading-none select-none"
            style={{ color: "var(--wt-hero-text)" }}
          >
            {"PookieM".split("").map((ch, idx) => (
              <span
                key={idx}
                className={`pookiem-letter ${ch === "P" ? "relative" : ""} ${
                  ch === "M" ? "pkm-logo-m" : "drop-shadow-[0_2.5px_0_rgba(27,10,18,0.4)]"
                }`}
                style={{ animationDelay: `${idx * 65}ms` }}
              >
                {ch === "P" && (
                  <SantaCap
                    className="pointer-events-none absolute -top-[0.3em] -left-[0.18em] h-[0.52em] w-[0.64em]"
                    rotate={-18}
                  />
                )}
                {ch}
              </span>
            ))}
          </div>

          <div className="block">
            <p
              data-hero-fade
              data-bow-perch
              data-bow-side="right"
              data-bow-dark="true"
              className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.16em] shadow-[0_8px_24px_-8px_rgba(45,11,26,0.28)]"
              style={{
                backgroundColor: "var(--wt-hero-pill-bg)",
                borderColor: "var(--wt-hero-pill-border)",
                color: "var(--wt-hero-pill-text)",
              }}
            >
              <MiniChristmasTree className="h-[19px] w-[15px] shrink-0" />
              <span>Happy 2027</span>
              <span aria-hidden="true">·</span>
              <span>Android {release.version}</span>
              <span aria-hidden="true">·</span>
              <span>{release.sizeLabel}</span>
            </p>
          </div>

          {/* Word-by-word masked headline reveal */}
          <h1
            className="relative mt-5 font-display uppercase leading-[0.95] tracking-[0.005em] text-[clamp(3.15rem,9vw,6rem)]"
            style={{ color: "var(--wt-hero-text)" }}
          >
            <span className="block overflow-hidden pb-1">
              <span data-hero-word className="inline-block mr-[0.22em]">
                Watch
              </span>
              <span data-hero-word className="inline-block">
                together,
              </span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span data-hero-word className="inline-block mr-[0.22em]">
                right
              </span>
              <span data-hero-word className="inline-block mr-[0.22em]">
                on
              </span>
              <span
                data-hero-word
                data-bow-perch
                data-bow-side="right"
                data-bow-dark="true"
                data-bow-tilt="16"
                className="relative inline-block text-[#ffe6ef]"
              >
                Android.
              </span>
            </span>
          </h1>

          <p
            data-hero-fade
            className="mx-auto mt-6 max-w-lg text-balance text-[16px] sm:text-[18px] font-normal leading-[1.6]"
            style={{ color: "var(--wt-hero-muted)" }}
          >
            Pick a movie, share your room code, and press play at the same
            second. No popups, no subscriptions, just one{" "}
            <span
              className="whitespace-nowrap font-medium"
              style={{ color: "var(--wt-hero-text)" }}
            >
              {release.sizeLabel} app.
            </span>
          </p>

          <div
            data-hero-fade
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <MagneticLink
              href={release.downloadUrl}
              topDecor={<ButtonSnowCap />}
              className="group inline-flex items-center gap-2.5 rounded-full border px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_34px_-8px_rgba(45,11,26,0.45),inset_0_1px_0_rgba(255,255,255,0.28)]"
              style={{
                backgroundColor: "var(--wt-btn-bg)",
                borderColor: "var(--wt-btn-border)",
              }}
            >
              <Download
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                strokeWidth={2.25}
              />
              <span>Download APK · {release.version}</span>
            </MagneticLink>

            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-bow-perch
              data-bow-side="right"
              data-bow-dark="true"
              className="group inline-flex items-center gap-1.5 rounded-full border px-6 py-3.5 text-[14px] font-medium transition hover:-translate-y-0.5 hover:opacity-90 active:scale-[0.97]"
              style={{
                backgroundColor: "var(--wt-sec-bg)",
                borderColor: "var(--wt-sec-border)",
                color: "var(--wt-sec-text)",
              }}
            >
              <span>Release notes</span>
              <ArrowUpRight className="h-4 w-4 opacity-70 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>

          {/* Subtle animated scroll cue */}
          <div
            data-hero-fade
            className="mt-8 flex justify-center"
            aria-hidden="true"
          >
            <a
              href="#features"
              aria-label="Scroll to features"
              className="flex flex-col items-center gap-1.5 text-[#fff9fc]/75 transition hover:text-[#fff9fc]"
            >
              <span className="flex h-8 w-5 justify-center rounded-full border border-[#fff9fc]/60 pt-1.5">
                <span className="pkm-scroll-dot h-1.5 w-1 rounded-full bg-[#fff9fc]" />
              </span>
            </a>
          </div>
        </div>

        {/* Staged Real-Product Studio Composition (3D entrance + mouse parallax + scroll scrub) */}
        <div className="relative mx-auto mt-10 sm:mt-14 max-w-5xl pb-8 sm:pb-16">
          {/* Refined floating velvet pills (no backdrop-blur for crisp 60fps over snow) */}
          <div
            data-hero-chip
            aria-hidden="true"
            className="pkm-chip-float-a hidden md:flex items-center gap-2.5 absolute -left-4 top-8 z-30 rounded-full border border-white/15 bg-[#220e18] px-3.5 py-2 text-[11px] font-medium text-[#f7dce6] shadow-[0_14px_30px_-8px_rgba(0,0,0,0.6)]"
          >
            <span className="relative flex h-2 w-2 items-center justify-center">
              <span className="pkm-live-ring absolute inline-flex h-full w-full rounded-full bg-[#4ade80]" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#4ade80]" />
            </span>
            <span className="font-mono tracking-wide">Room synced · 2 watching</span>
          </div>

          <div
            data-hero-chip
            aria-hidden="true"
            className="pkm-chip-float-b hidden md:flex items-center gap-2 absolute -right-3 top-20 z-30 rounded-full border border-white/15 bg-[#220e18] px-3.5 py-2 text-[11px] font-medium text-[#f7dce6] shadow-[0_14px_30px_-8px_rgba(0,0,0,0.6)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d7c]" />
            <span className="font-mono tracking-wide">4K HDR · Zero ads</span>
          </div>

          <div
            data-hero-chip
            aria-hidden="true"
            className="pkm-chip-float-a hidden md:flex items-center gap-2.5 absolute right-6 bottom-6 z-30 rounded-full border border-white/15 bg-[#220e18] px-3.5 py-2 text-[11px] font-medium text-[#f7dce6] shadow-[0_14px_30px_-8px_rgba(0,0,0,0.6)]"
          >
            <span className="flex h-3 items-end gap-[2.5px]">
              {[0, 0.2, 0.45, 0.15].map((delay, i) => (
                <span
                  key={i}
                  className="pkm-eq-bar w-[2.5px] h-full rounded-full bg-[#ff4d7c]"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </span>
            <span className="font-mono tracking-wide">Playing smooth</span>
          </div>

          {/* Landscape Tablet Frame */}
          <div ref={mouseTabletRef}>
            <div
              ref={heroTabletWrapRef}
              data-hero-device
              className="relative mx-auto w-full sm:w-[92%] sm:ml-auto"
            >
              <TiltFrame maxTilt={3.2} className="rounded-[22px] sm:rounded-[30px]">
                <div
                  data-bow-perch
                  data-bow-side="right"
                  data-bow-dark="true"
                  className="rounded-[22px] sm:rounded-[30px] border border-white/20 bg-[#1a0912] p-2 sm:p-3 shadow-[0_38px_80px_-24px_rgba(0,0,0,0.8),0_0_50px_-20px_rgba(255,77,124,0.28)]"
                >
                  <div className="overflow-hidden rounded-[15px] sm:rounded-[20px] bg-[#12060c] ring-1 ring-white/10">
                    <img
                      src="/showcase/tablet-home.png"
                      alt="PookieMovies featured hero screen in landscape"
                      className="block w-full h-auto"
                      fetchPriority="high"
                    />
                  </div>
                </div>
              </TiltFrame>
            </div>
          </div>

          {/* Foreground Phone Frame */}
          <div
            ref={mousePhoneRef}
            className="relative mx-auto -mt-14 w-[56%] max-w-[238px] sm:absolute sm:bottom-0 sm:left-0 sm:mt-0 sm:w-[236px]"
          >
            <div ref={heroPhoneWrapRef} data-hero-device>
              <div className="pkm-gentle-float relative">
                <TiltFrame maxTilt={6} className="rounded-[30px]">
                  <div
                    data-bow-perch
                    data-bow-side="right"
                    data-bow-dark="true"
                    className="rounded-[30px] border border-white/20 bg-[#180810] p-2 shadow-[0_32px_68px_-16px_rgba(0,0,0,0.88),0_0_32px_-14px_rgba(255,77,124,0.25)]"
                  >
                    <div
                      aria-hidden="true"
                      className="mx-auto mb-1.5 h-1 w-12 rounded-full bg-white/20"
                    />
                    <div className="overflow-hidden rounded-[22px] bg-[#12060c] ring-1 ring-white/10">
                      <img
                        src="/showcase/mobile-home.png"
                        alt="PookieMovies Android phone home screen"
                        className="block w-full h-auto"
                        fetchPriority="high"
                      />
                    </div>
                  </div>
                </TiltFrame>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET SPEC STRIP */}
      <section className="mx-auto max-w-5xl px-5 py-10 sm:py-12">
        <div
          data-gsap-line
          className="h-px"
          style={{ backgroundColor: "var(--wt-spec-line)" }}
        />
        <div
          data-gsap-stagger
          className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/20"
        >
          {[
            { label: "Playback Engine", value: "movi.wasm" },
            { label: "Downloads", value: "4× Parallel" },
            { label: "Watch Together", value: "P2P + Voice" },
            { label: "Package Size", value: release.sizeLabel },
          ].map((stat) => (
            <div
              key={stat.label}
              data-gsap-item
              className="px-4 py-6 text-center"
            >
              <div
                className="font-display text-2xl sm:text-3xl tracking-wide"
                style={{ color: "var(--wt-spec-text)" }}
              >
                {stat.value}
              </div>
              <div
                className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.16em]"
                style={{ color: "var(--wt-spec-muted)" }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>
        <div
          data-gsap-line
          className="h-px"
          style={{ backgroundColor: "var(--wt-spec-line)" }}
        />
      </section>

      {/* INTERACTIVE FEATURE SPOTLIGHT (replaces confusing 225vh #showcase scroll-trap) */}
      <section
        id="features"
        className="relative mx-auto mt-4 max-w-6xl scroll-mt-10 px-4 sm:px-5"
      >
        <div
          data-features-card
          data-bow-perch
          data-bow-side="right"
          data-bow-dark="true"
          className="relative overflow-hidden rounded-[32px] border border-white/15 p-6 sm:p-10 lg:p-12 text-[#fff8fb] shadow-[0_32px_80px_-28px_rgba(0,0,0,0.62)]"
          style={{ backgroundColor: "var(--wt-stage-bg)" }}
        >
          {/* Ambient color glow tied to active tab */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-[background] duration-500 ease-out"
            style={{
              background: `radial-gradient(circle at 72% 45%, ${FEATURE_TABS[activeAct].glow}, transparent 62%)`,
            }}
          />

          {/* Section header + clean clickable 3-tab switcher */}
          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-7">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#ff9ec0]">
                Inside the APK
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl uppercase leading-[0.96] text-[#fff8fb]">
                Built for phones &amp; tablets.
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="App feature highlights"
              className="flex flex-wrap gap-2"
            >
              {FEATURE_TABS.map((tab, i) => {
                const active = activeAct === i;
                const Icon = i === 0 ? Compass : i === 1 ? Play : Users;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveAct(i)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12.5px] font-semibold transition-all active:scale-95 ${
                      active
                        ? "border-[#ff4d7c] bg-[#ff4d7c] text-white shadow-[0_8px_20px_-6px_rgba(255,77,124,0.65)]"
                        : "border-white/15 bg-white/5 text-[#ffe6ef]/80 hover:border-white/30 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active tab content */}
          {(() => {
            const tab = FEATURE_TABS[activeAct];
            return (
              <div
                ref={featurePanelRef}
                className="relative mt-8 grid gap-8 lg:grid-cols-12 items-center"
              >
                <div className="lg:col-span-5 space-y-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff9ec0]">
                    {tab.num} · {tab.eyebrow}
                  </p>
                  <h3 className="font-display text-3xl sm:text-4xl uppercase leading-[0.98] text-[#fff8fb]">
                    {tab.title}
                  </h3>
                  <p className="text-[14.5px] sm:text-[15px] leading-[1.68] text-[#ffe6ef]/80">
                    {tab.body}
                  </p>

                  <ul className="space-y-2.5 pt-1 text-[13.5px] text-[#fff8fb]/90">
                    {tab.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff4d7c]/25 text-[#ff9ec0]">
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                      href={release.downloadUrl}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#fff8fb] px-4 py-2 text-[12.5px] font-semibold text-[#220914] transition hover:bg-[#ffe8f1] active:scale-95"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={2.25} />
                      <span>Get {release.version}</span>
                    </a>
                    <a
                      href="#gallery"
                      className="inline-flex items-center gap-1 rounded-full border border-white/20 px-4 py-2 text-[12.5px] font-medium text-[#ffe6ef]/85 transition hover:border-white/40 hover:text-white"
                    >
                      <span>View all screenshots</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-7 flex items-center justify-center">
                  {tab.pairImage ? (
                    <div className="flex w-full items-center justify-center gap-3 sm:gap-5">
                      <div className="w-[38%] max-w-[205px] overflow-hidden rounded-[22px] sm:rounded-[26px] border border-white/20 bg-[#0d0408] p-1.5 shadow-[0_28px_56px_-18px_rgba(0,0,0,0.85)]">
                        <img
                          src={tab.pairImage}
                          alt={tab.pairAlt}
                          loading="lazy"
                          className="block w-full h-auto rounded-[16px] sm:rounded-[20px]"
                        />
                      </div>
                      <svg
                        viewBox="0 0 64 24"
                        aria-hidden="true"
                        className="hidden sm:block -mx-3 w-11 h-6 shrink-0 overflow-visible"
                      >
                        <path
                          d="M0,12 C20,2 44,22 64,12"
                          fill="none"
                          stroke="#ff9ec0"
                          strokeOpacity="0.7"
                          strokeWidth="2"
                          className="pkm-sync-line"
                        />
                        <circle cx="0" cy="12" r="3" fill="#ff4d7c" />
                        <circle cx="64" cy="12" r="3" fill="#4ade80" />
                      </svg>
                      <div className="w-[58%] overflow-hidden rounded-2xl border border-white/15 bg-[#1d0b13] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.85)]">
                        <img
                          src={tab.image}
                          alt={tab.imageAlt}
                          loading="lazy"
                          className="block w-full h-auto"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="w-full overflow-hidden rounded-2xl border border-white/15 bg-[#1d0b13] shadow-[0_32px_70px_-20px_rgba(0,0,0,0.85)]">
                      <img
                        src={tab.image}
                        alt={tab.imageAlt}
                        loading="lazy"
                        className="block w-full h-auto"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* KINETIC COUNTER-SCROLLING FILMSTRIP (tablet & desktop only to keep mobile crisp & tight) */}
      <section
        data-strip-wrap
        aria-label="In-app filmstrip"
        className="relative hidden sm:block py-14 sm:py-16 overflow-hidden"
      >
        <div
          data-strip-top
          className="flex gap-5 px-4 w-[140%] -ml-[12%]"
          style={{ willChange: "transform" }}
        >
          {[
            TABLET_SCREENS[0],
            TABLET_SCREENS[1],
            TABLET_SCREENS[2],
            TABLET_SCREENS[3],
          ].map((shot) => (
            <button
              key={`top-${shot.src}`}
              type="button"
              onClick={() => openLightbox(shot)}
              data-bow-perch
              data-bow-dark="false"
              className="w-[28%] min-w-[260px] shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#1b0912] shadow-[0_18px_40px_-20px_rgba(0,0,0,0.7)] transition duration-500 hover:scale-[1.03]"
            >
              <img
                src={shot.src}
                alt={shot.title}
                loading="lazy"
                className="block w-full h-auto"
              />
            </button>
          ))}
        </div>
        <div
          data-strip-bot
          className="mt-5 flex gap-5 px-4 w-[140%] -ml-[6%]"
          style={{ willChange: "transform" }}
        >
          {[
            TABLET_SCREENS[2],
            TABLET_SCREENS[3],
            TABLET_SCREENS[0],
            TABLET_SCREENS[1],
          ].map((shot) => (
            <button
              key={`bot-${shot.src}`}
              type="button"
              onClick={() => openLightbox(shot)}
              data-bow-perch
              data-bow-dark="false"
              className="w-[28%] min-w-[260px] shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#1b0912] shadow-[0_18px_40px_-20px_rgba(0,0,0,0.7)] transition duration-500 hover:scale-[1.03]"
            >
              <img
                src={shot.src}
                alt={shot.title}
                loading="lazy"
                className="block w-full h-auto"
              />
            </button>
          ))}
        </div>
      </section>

      {/* INTERACTIVE DEVICE SHOWCASE (sliding pill + GSAP 3D transition + mobile swipe) */}
      <section
        id="gallery"
        onTouchStart={onGalleryTouchStart}
        onTouchEnd={onGalleryTouchEnd}
        className="relative mx-auto max-w-6xl scroll-mt-24 px-5 pt-6 sm:pt-10"
      >
        <div
          data-gsap-stagger
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10"
        >
          <div data-gsap-item>
            <p
              className="font-mono text-[11px] uppercase tracking-[0.2em]"
              style={{ color: "var(--wt-lower-accent)" }}
            >
              Screenshots
            </p>
            <h2
              className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none"
              style={{ color: "var(--wt-lower-text)" }}
            >
              Look around inside.
            </h2>
          </div>

          {/* Animated sliding pill switcher (no backdrop-blur for silky scrolling) */}
          <div
            data-gsap-item
            data-bow-perch
            data-bow-side="left"
            data-bow-dark={isDark ? "true" : "false"}
            role="tablist"
            aria-label="Device screenshot view"
            className="relative inline-grid w-fit grid-cols-2 items-center rounded-full border p-1 shadow-[0_10px_24px_-12px_rgba(34,9,20,0.28)]"
            style={{
              backgroundColor: "var(--wt-tab-bg)",
              borderColor: "var(--wt-card-border)",
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1 top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-[#ff4d7c] shadow-[0_6px_16px_-4px_rgba(255,77,124,0.65)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform:
                  galleryMode === "phone"
                    ? "translateX(0%)"
                    : "translateX(100%)",
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={galleryMode === "phone"}
              onClick={() => setGalleryMode("phone")}
              className="relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-1.5 text-[12px] font-semibold transition-colors duration-300"
              style={{
                color:
                  galleryMode === "phone" ? "#ffffff" : "var(--wt-tab-idle)",
              }}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Phone
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={galleryMode === "tablet"}
              onClick={() => setGalleryMode("tablet")}
              className="relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-1.5 text-[12px] font-semibold transition-colors duration-300"
              style={{
                color:
                  galleryMode === "tablet" ? "#ffffff" : "var(--wt-tab-idle)",
              }}
            >
              <Tablet className="h-3.5 w-3.5" />
              Tablet
            </button>
          </div>
        </div>

        <div ref={galleryGridRef}>
          {galleryMode === "phone" ? (
            <div className="mx-auto grid max-w-3xl gap-8 sm:grid-cols-2">
              {activeScreens.map((shot) => (
                <button
                  key={shot.src}
                  data-gallery-card
                  type="button"
                  onClick={() => openLightbox(shot)}
                  className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d7c] rounded-3xl"
                >
                  <TiltFrame
                    maxTilt={5.5}
                    className="mx-auto max-w-[270px] rounded-[34px]"
                  >
                    <div
                      data-bow-perch
                      data-bow-dark={isDark ? "true" : "false"}
                      className="rounded-[34px] border border-white/25 bg-[#1a0912] p-2 shadow-[0_28px_56px_-22px_rgba(27,10,18,0.55)] transition duration-500 group-hover:shadow-[0_34px_64px_-20px_rgba(27,10,18,0.68)]"
                    >
                      <div className="overflow-hidden rounded-[26px]">
                        <img
                          src={shot.src}
                          alt={shot.title}
                          loading="lazy"
                          className="block w-full h-auto transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                        />
                      </div>
                    </div>
                  </TiltFrame>
                  <div className="mt-5 text-center">
                    <div
                      className="text-[15px] font-semibold"
                      style={{ color: "var(--wt-lower-text)" }}
                    >
                      {shot.title}
                    </div>
                    <div
                      className="mt-1 text-[13px]"
                      style={{ color: "var(--wt-lower-muted)" }}
                    >
                      {shot.caption}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {activeScreens.map((shot) => (
                <button
                  key={shot.src}
                  data-gallery-card
                  data-bow-perch
                  data-bow-dark={isDark ? "true" : "false"}
                  type="button"
                  onClick={() => openLightbox(shot)}
                  className="group overflow-hidden rounded-[22px] border text-left shadow-[0_18px_42px_-22px_rgba(27,10,18,0.38)] transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_28px_60px_-22px_rgba(27,10,18,0.48)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d7c]"
                  style={{
                    backgroundColor: "var(--wt-card-bg)",
                    borderColor: "var(--wt-card-border)",
                  }}
                >
                  <div className="overflow-hidden bg-[#12060c]">
                    <img
                      src={shot.src}
                      alt={shot.title}
                      loading="lazy"
                      className="block w-full h-auto transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <div
                        className="text-[15px] font-semibold"
                        style={{ color: "var(--wt-card-text)" }}
                      >
                        {shot.title}
                      </div>
                      <div
                        className="mt-0.5 text-[13px]"
                        style={{ color: "var(--wt-card-muted)" }}
                      >
                        {shot.caption}
                      </div>
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 opacity-45 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ff4d7c] group-hover:opacity-100"
                      style={{ color: "var(--wt-card-text)" }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        <p
          className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.18em] sm:hidden"
          style={{ color: "var(--wt-lower-muted)" }}
        >
          Swipe left or right to switch devices
        </p>
      </section>

      {/* INSTALLATION SECTION & RELEASE LEDGER */}
      <section
        id="install"
        className="relative mx-auto max-w-6xl scroll-mt-24 px-5 pt-24 sm:pt-28"
      >
        <div className="grid gap-14 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7">
            <div data-gsap-stagger className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p
                  data-gsap-item
                  className="font-mono text-[11px] uppercase tracking-[0.2em]"
                  style={{ color: "var(--wt-lower-accent)" }}
                >
                  Installation
                </p>
                <h2
                  data-gsap-item
                  className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none"
                  style={{ color: "var(--wt-lower-text)" }}
                >
                  Ready in under a minute.
                </h2>
              </div>
              <span
                data-gsap-item
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: "var(--wt-hero-pill-bg)",
                  borderColor: "var(--wt-hero-pill-border)",
                  color: "var(--wt-hero-pill-text)",
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d7c]" />
                Step {Math.min(3, activeStep + 1)} of 3
              </span>
            </div>

            <div className="relative mt-10 pl-12">
              <div
                aria-hidden="true"
                className="absolute left-[17px] top-6 bottom-6 w-[2px] rounded-full overflow-hidden"
                style={{ backgroundColor: "var(--wt-divider)" }}
              >
                <div
                  ref={installSpineRef}
                  className="h-full w-full origin-top"
                  style={{
                    background: "var(--wt-spine)",
                    transform: "scaleY(0)",
                    willChange: "transform",
                  }}
                />
              </div>

              <ol data-gsap-stagger className="space-y-6">
                {[
                  {
                    num: "01",
                    title: "Download the latest APK",
                    desc: `Tap any Download button to fetch PookieMovies.apk (${release.version} · ${release.sizeLabel}) directly from GitHub Releases.`,
                  },
                  {
                    num: "02",
                    title: "Confirm Android install permission",
                    desc: "Open the file and enable Install unknown apps for your browser or file manager if Android prompts you.",
                  },
                  {
                    num: "03",
                    title: "Sign in with Email OTP",
                    desc: "Enter your email for a one-time code, finish onboarding, and start watching with your watchlist synced automatically.",
                  },
                ].map((step, i) => {
                  const lit = activeStep >= i;
                  const isCurrent = activeStep === i;
                  return (
                    <li
                      key={step.num}
                      data-gsap-item
                      onMouseEnter={() => setActiveStep(i)}
                      onFocus={() => setActiveStep(i)}
                      className={`group relative rounded-2xl border px-5 py-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isCurrent
                          ? "border-[#ff4d7c]/40 shadow-[0_14px_32px_-20px_rgba(255,77,124,0.35)] translate-x-1"
                          : "border-transparent hover:translate-x-1"
                      }`}
                      style={
                        isCurrent
                          ? { backgroundColor: "var(--wt-step-active-bg)" }
                          : undefined
                      }
                    >
                      <span
                        className={`absolute -left-12 top-4 flex h-9 w-9 items-center justify-center rounded-full border font-mono text-xs font-bold transition-all duration-500 ${
                          lit
                            ? "border-[#ff4d7c] bg-[#ff4d7c] text-white scale-110 shadow-[0_8px_20px_-6px_rgba(255,77,124,0.7)]"
                            : ""
                        }`}
                        style={
                          !lit
                            ? {
                                borderColor: "var(--wt-divider)",
                                backgroundColor: "var(--wt-step-idle-bg)",
                                color: "var(--wt-step-idle-text)",
                              }
                            : undefined
                        }
                      >
                        {isCurrent && (
                          <span
                            aria-hidden="true"
                            className="pkm-live-ring pointer-events-none absolute inset-0 rounded-full border border-[#ff4d7c]"
                          />
                        )}
                        {activeStep > i ? (
                          <Check className="h-4 w-4" strokeWidth={2.8} />
                        ) : (
                          step.num
                        )}
                      </span>
                      <h3
                        className="text-lg font-semibold"
                        style={{ color: "var(--wt-lower-text)" }}
                      >
                        {step.title}
                      </h3>
                      <p
                        className="mt-1.5 text-[14.5px] leading-relaxed"
                        style={{ color: "var(--wt-lower-muted)" }}
                      >
                        {step.desc}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <aside className="relative lg:col-span-5">
            <div data-release-card>
              <TiltFrame maxTilt={3.2} className="rounded-[24px]">
                <div
                  data-bow-perch
                  data-bow-side="right"
                  data-bow-dark={isDark ? "true" : "false"}
                  className="rounded-[24px] border p-6 sm:p-7 shadow-[0_24px_60px_-28px_rgba(27,10,18,0.45)]"
                  style={{
                    backgroundColor: "var(--wt-card-bg)",
                    borderColor: "var(--wt-card-border)",
                  }}
                >
                  <div
                    className="flex items-start justify-between gap-4 border-b pb-5"
                    style={{ borderColor: "var(--wt-card-divider)" }}
                  >
                    <div>
                      <p
                        className="font-mono text-[10.5px] uppercase tracking-[0.18em]"
                        style={{ color: "var(--wt-card-muted)" }}
                      >
                        Release Details
                      </p>
                      <h3
                        className="mt-1 font-display text-2xl uppercase tracking-wide"
                        style={{ color: "var(--wt-card-text)" }}
                      >
                        PookieMovies.apk
                      </h3>
                    </div>
                    <span
                      className="rounded-full border px-3 py-1 font-mono text-[11px] font-medium"
                      style={{
                        backgroundColor: "var(--wt-card-badge-bg)",
                        borderColor: "var(--wt-card-badge-border)",
                        color: "var(--wt-card-badge-text)",
                      }}
                    >
                      {release.version}
                    </span>
                  </div>

                  <dl className="text-[13px]">
                    {[
                      ["Package", "com.pookiemovies.app"],
                      ["Size", release.sizeLabel],
                      ["Published", release.publishedLabel],
                      ["Compatibility", "Android 5.1+ (API 22–34)"],
                      ["Security", "HTTPS only · Backup off"],
                      ["License", "MIT Open Source"],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-4 py-3 border-b last:border-b-0"
                        style={{ borderColor: "var(--wt-card-divider)" }}
                      >
                        <dt style={{ color: "var(--wt-card-muted)" }}>{label}</dt>
                        <dd
                          className="font-mono text-[12px] font-medium text-right break-all"
                          style={{ color: "var(--wt-card-text)" }}
                        >
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-7 flex flex-col gap-2.5">
                    <MagneticLink
                      href={release.downloadUrl}
                      topDecor={<ButtonSnowCap />}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d7c] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_12px_26px_-8px_rgba(255,77,124,0.55)] hover:bg-[#f23d6f]"
                    >
                      <Download className="h-4 w-4" strokeWidth={2.25} />
                      Download {release.version}
                    </MagneticLink>
                    <a
                      href={release.releaseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex w-full items-center justify-center gap-1.5 rounded-full border px-5 py-2.5 text-[13px] font-medium transition hover:opacity-90 active:scale-[0.98]"
                      style={{
                        borderColor: "var(--wt-card-border)",
                        color: "var(--wt-card-text)",
                      }}
                    >
                      <span>Open on GitHub</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-70 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  </div>
                </div>
              </TiltFrame>
            </div>
          </aside>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative mx-auto max-w-3xl px-5 pt-24 sm:pt-28">
        <div data-gsap-stagger className="mb-9">
          <p
            data-gsap-item
            className="font-mono text-[11px] uppercase tracking-[0.2em]"
            style={{ color: "var(--wt-lower-accent)" }}
          >
            Questions
          </p>
          <h2
            data-gsap-item
            data-bow-perch
            data-bow-side="right"
            data-bow-dark={isDark ? "true" : "false"}
            className="mt-2 inline-block font-display text-4xl sm:text-5xl uppercase leading-none"
            style={{ color: "var(--wt-lower-text)" }}
          >
            Good to know.
          </h2>
        </div>

        <div
          data-gsap-line
          className="h-px"
          style={{ backgroundColor: "var(--wt-divider)" }}
        />
        <div data-gsap-stagger>
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                data-gsap-item
                className="border-b last:border-b-0"
                style={{ borderColor: "var(--wt-divider)" }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="group flex w-full items-center justify-between gap-6 py-5 text-left"
                >
                  <span
                    className="text-[15.5px] font-semibold transition-colors group-hover:text-[#ff4d7c]"
                    style={{ color: "var(--wt-lower-text)" }}
                  >
                    {item.q}
                  </span>
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                      isOpen
                        ? "border-[#ff4d7c] bg-[#ff4d7c] text-white rotate-45"
                        : "group-hover:border-[#ff4d7c] group-hover:text-[#ff4d7c]"
                    }`}
                    style={
                      !isOpen
                        ? {
                            borderColor: "var(--wt-divider)",
                            color: "var(--wt-lower-muted)",
                          }
                        : undefined
                    }
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                  </span>
                </button>
                <div
                  className="pkm-acc-body"
                  data-open={isOpen ? "true" : "false"}
                >
                  <div className="pkm-acc-inner">
                    <p
                      className="pb-5 pr-10 text-[14.5px] leading-[1.7]"
                      style={{ color: "var(--wt-lower-muted)" }}
                    >
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div
          data-gsap-line
          className="h-px"
          style={{ backgroundColor: "var(--wt-divider)" }}
        />
      </section>

      {/* CLOSING CALL TO ACTION (festive snowbank & evergreen trees) */}
      <section className="mx-auto max-w-5xl px-5 pt-24 sm:pt-28 pb-12">
        <div
          ref={ctaCardRef}
          data-bow-perch
          data-bow-side="right"
          data-bow-dark="true"
          className="relative overflow-hidden rounded-[32px] border border-white/15 px-6 pt-16 pb-20 sm:px-14 sm:pt-20 sm:pb-24 text-center shadow-[0_32px_80px_-28px_rgba(27,10,18,0.55)]"
          style={{
            backgroundColor: "var(--wt-cta-bg)",
            color: "var(--wt-cta-text)",
            backgroundImage:
              "radial-gradient(ellipse 68% 58% at 50% 0%, rgba(255,77,124,0.28), transparent 65%), radial-gradient(ellipse 46% 48% at 15% 100%, rgba(29,92,70,0.24), transparent 65%), radial-gradient(ellipse 46% 48% at 85% 100%, rgba(29,92,70,0.24), transparent 65%)",
          }}
        >
          {/* Decorative Christmas trees flanking the snowbank */}
          <MiniChristmasTree className="absolute bottom-3 left-4 sm:left-10 h-14 w-11 sm:h-20 sm:w-16 opacity-95" />
          <MiniChristmasTree className="absolute bottom-3 right-4 sm:right-10 h-12 w-10 sm:h-16 sm:w-14 opacity-90" />

          {/* Gentle snowbank drift curve across bottom edge */}
          <svg
            viewBox="0 0 1200 64"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8 sm:h-11 w-full"
          >
            <path
              d="M0 32 Q160 6 330 28 T700 22 T1020 30 T1200 18 L1200 64 L0 64 Z"
              fill="#fff7fa"
              opacity="0.16"
            />
            <path
              d="M0 44 Q200 22 420 42 T840 34 T1200 40 L1200 64 L0 64 Z"
              fill="#fff7fa"
              opacity="0.9"
            />
          </svg>

          <p className="relative font-mono text-[11px] uppercase tracking-[0.22em] text-[#ff4d7c]">
            PookieMovies · {release.version}
          </p>
          <h2 className="relative mt-4 inline-block font-display text-[clamp(2.5rem,7vw,4.5rem)] uppercase leading-[0.95]">
            Press play{" "}
            <span
              data-bow-perch
              data-bow-side="right"
              data-bow-dark="true"
              data-bow-tilt="16"
              className="relative inline-block text-[#ff4d7c]"
            >
              tonight.
            </span>
          </h2>
          <p
            className="relative mx-auto mt-4 max-w-md text-[15px] leading-relaxed"
            style={{ color: "var(--wt-cta-muted)" }}
          >
            Free, lightweight, and built without ads for phones and tablets.
          </p>
          <div className="relative mt-10 flex flex-wrap items-center justify-center gap-4">
            <MagneticLink
              href={release.downloadUrl}
              topDecor={<ButtonSnowCap />}
              className="group inline-flex items-center gap-2.5 rounded-full bg-[#ff4d7c] px-8 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(255,77,124,0.65)] hover:bg-[#ff3b70]"
            >
              <Download
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                strokeWidth={2.25}
              />
              Download PookieMovies.apk
            </MagneticLink>
            <a
              href="https://github.com/giri20007/PookieMovies"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-full border px-6 py-3.5 text-[14px] font-medium transition hover:opacity-90 hover:-translate-y-0.5 active:scale-[0.97]"
              style={{
                backgroundColor: "var(--wt-cta-sec-bg)",
                borderColor: "var(--wt-cta-sec-border)",
                color: "var(--wt-cta-sec-text)",
              }}
            >
              <span>Source on GitHub</span>
              <ArrowUpRight className="h-4 w-4 opacity-70 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </div>
      </section>

      <div data-footer-wrap className="px-1 pb-6">
        <PookieMFooter
          tone={mode}
          holiday
          appInfo={{
            version: release.version,
            sizeLabel: release.sizeLabel,
            downloadUrl: release.downloadUrl,
            releaseUrl: release.releaseUrl,
          }}
        />
      </div>

      {/* Screenshot Lightbox with Swipe & Prev/Next controls */}
      {activeLightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.title}
          onClick={() => setLightboxIdx(null)}
          onTouchStart={onGalleryTouchStart}
          onTouchEnd={onLightboxTouchEnd}
          className="pkm-lightbox-bg fixed inset-0 z-50 flex items-center justify-center bg-[#0b0408]/90 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pkm-lightbox-card relative max-h-[92vh] w-full max-w-4xl overflow-auto rounded-3xl border border-white/15 bg-[#190910] p-3 sm:p-5 text-[#fffafc] shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-4 px-1">
              <div>
                <div className="text-[15px] font-semibold text-[#fffafc]">
                  {activeLightbox.title}
                </div>
                <div className="text-xs text-[#f7dce6]/65">
                  {activeLightbox.caption}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((i) =>
                      i === null
                        ? null
                        : (i - 1 + activeScreens.length) % activeScreens.length
                    )
                  }
                  aria-label="Previous screenshot"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#f7dce6] transition hover:bg-white/15"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((i) =>
                      i === null ? null : (i + 1) % activeScreens.length
                    )
                  }
                  aria-label="Next screenshot"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#f7dce6] transition hover:bg-white/15"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Close preview"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#f7dce6] transition hover:bg-white/15 hover:rotate-90"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <img
              key={activeLightbox.src}
              src={activeLightbox.src}
              alt={activeLightbox.title}
              className="mx-auto block max-h-[76vh] w-auto rounded-2xl border border-white/10 transition-opacity duration-300"
            />
          </div>
        </div>
      )}
    </div>
  );
}
