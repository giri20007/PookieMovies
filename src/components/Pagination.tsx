"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) pages.push(i);

      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-6 px-1 border-t-2 border-[#1b0a12]/10 mt-6">
      <div className="font-mono text-xs sm:text-sm text-[#1b0a12]/70 font-bold">
        Page <span className="text-[#1b0a12]">{currentPage}</span> of{" "}
        <span className="text-[#1b0a12]">{totalPages}</span>
      </div>

      {/* Tactile Paper-White Editorial Page Chips (distinct from the dark floating nav dock) */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className="h-9 px-3 rounded-xl bg-[#fffafc] border-2 border-[#1b0a12] text-[#1b0a12] font-mono text-xs font-bold inline-flex items-center gap-1 shadow-[0_3px_0_#1b0a12] hover:bg-[#fcebf1] disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed transition-all active:translate-y-0.5 active:shadow-none"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        <div className="flex items-center gap-1.5">
          {getPageNumbers().map((p, idx) => {
            if (p === "...") {
              return (
                <span
                  key={`ellipsis_${idx}`}
                  className="px-1.5 text-[#1b0a12]/45 font-mono text-xs font-bold"
                >
                  ···
                </span>
              );
            }

            const pageNum = p as number;
            const isActive = pageNum === currentPage;

            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => onPageChange(pageNum)}
                className={`w-9 h-9 rounded-xl border-2 border-[#1b0a12] font-mono text-xs font-bold transition-all active:translate-y-0.5 active:shadow-none ${
                  isActive
                    ? "bg-[#ff4d7c] text-[#fffafc] shadow-[0_3px_0_#1b0a12] -translate-y-0.5"
                    : "bg-[#fffafc] text-[#1b0a12] hover:bg-[#fcebf1] shadow-[0_2px_0_#1b0a12]"
                }`}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="h-9 px-3 rounded-xl bg-[#fffafc] border-2 border-[#1b0a12] text-[#1b0a12] font-mono text-xs font-bold inline-flex items-center gap-1 shadow-[0_3px_0_#1b0a12] hover:bg-[#fcebf1] disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed transition-all active:translate-y-0.5 active:shadow-none"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
