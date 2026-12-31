"use client";

import React from "react";
import { Home, Search, Download, Bookmark, User } from "lucide-react";
import { useDownloads } from "../context/DownloadContext";

interface NuvioBottomNavProps {
  activeTab?: string;
  onSelectTab?: (tab: string) => void;
  onOpenSearch?: () => void;
}

export function NuvioBottomNav({
  activeTab = "home",
  onSelectTab,
  onOpenSearch,
}: NuvioBottomNavProps) {
  const { activeCount } = useDownloads();

  const tabs = [
    { id: "home", label: "Home", icon: Home },
    { id: "search", label: "Search", icon: Search, isSearch: true },
    { id: "downloads", label: "Downloads", icon: Download, badge: activeCount },
    { id: "library", label: "Library", icon: Bookmark },
    { id: "profile", label: "Profile", icon: User },
  ];

  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === activeTab));

  const handleClick = (t: (typeof tabs)[0]) => {
    if (t.isSearch && onOpenSearch) {
      onOpenSearch();
    } else if (onSelectTab) {
      onSelectTab(t.id);
    }
  };

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 select-none">
      {/* Refined Dark Ink Capsule Dock */}
      <nav className="ink-capsule relative p-1.5 rounded-full w-[312px] sm:w-[356px]">
        {/* Subtle Top Rim Highlight */}
        <div className="absolute inset-x-7 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Sliding Hot-Pink Active Pill */}
        <div
          className="ink-capsule-pill absolute top-1.5 bottom-1.5 w-[calc((100%-12px)/5)] rounded-full pointer-events-none transition-transform duration-500 ease-[cubic-bezier(0.34,1.35,0.5,1)]"
          style={{
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />

        {/* 5 Tabs Row */}
        <div className="relative z-10 grid grid-cols-5 items-center">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleClick(t)}
                aria-label={t.label}
                className={`relative h-11 flex flex-col items-center justify-center gap-0.5 rounded-full transition-all duration-200 active:scale-90 ${
                  isActive
                    ? "text-[#fffafc]"
                    : "text-[#fffafc]/55 hover:text-[#fffafc]"
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`w-[19px] h-[19px] transition-transform duration-300 ease-out ${
                      isActive ? "scale-110" : "scale-100"
                    }`}
                  />
                  {t.badge && t.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#ff4d7c] text-[#fffafc] border border-[#16070e] text-[9px] font-extrabold leading-none flex items-center justify-center">
                      {t.badge}
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
