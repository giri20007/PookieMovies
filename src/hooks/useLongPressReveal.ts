"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Reveals an inline action (like a compact delete button) when a card is
 * long-pressed (~450ms) or right-clicked, while cancelling cleanly on scroll
 * and preventing accidental link navigation after long press.
 */
export function useLongPressReveal(scopeKey: string) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const timerRef = useRef<number>(0);
  const pressStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = 0;
    }
    pressStartRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!activeId) return;
    const onOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest(`[data-lp-scope="${scopeKey}"][data-lp-id="${activeId}"]`)) {
        return;
      }
      setActiveId(null);
    };
    window.addEventListener("pointerdown", onOutside);
    return () => window.removeEventListener("pointerdown", onOutside);
  }, [activeId, scopeKey]);

  const getCardProps = (id: string) => ({
    "data-lp-scope": scopeKey,
    "data-lp-id": id,
    style: { WebkitTouchCallout: "none" } as React.CSSProperties,
    onPointerDown: (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-lp-delete='true']")) return;
      if (e.button === 2) return;
      clearTimer();
      suppressNextClickRef.current = false;
      pressStartRef.current = { x: e.clientX, y: e.clientY };
      timerRef.current = window.setTimeout(() => {
        suppressNextClickRef.current = true;
        setActiveId(id);
        try {
          navigator.vibrate?.(20);
        } catch {}
      }, 450);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!pressStartRef.current) return;
      if (
        Math.abs(e.clientX - pressStartRef.current.x) > 8 ||
        Math.abs(e.clientY - pressStartRef.current.y) > 8
      ) {
        clearTimer();
      }
    },
    onPointerUp: clearTimer,
    onPointerCancel: clearTimer,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      setActiveId(id);
    },
    onClickCapture: (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest("[data-lp-delete='true']")) return;
      if (suppressNextClickRef.current) {
        e.preventDefault();
        e.stopPropagation();
        suppressNextClickRef.current = false;
        return;
      }
      if (activeId === id) {
        e.preventDefault();
        e.stopPropagation();
        setActiveId(null);
      }
    },
  });

  return { activeId, setActiveId, getCardProps };
}
