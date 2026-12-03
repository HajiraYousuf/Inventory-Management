"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 pt-4 text-sm text-[#0F172A]",
        className
      )}
    >
      <span className="text-xs text-slate-500">
        Page <strong className="text-[#172554]">{currentPage}</strong> of{" "}
        <strong className="text-[#172554]">{totalPages}</strong>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-[#FFFFFF] text-xs font-medium hover:bg-[#F8FAFC] disabled:opacity-40"
        >
          Prev
        </button>
        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={cn(
              "h-8 w-8 rounded-lg text-xs font-medium transition-colors",
              page === currentPage
                ? "bg-[#2563EB] text-white"
                : "bg-[#FFFFFF] text-[#0F172A] border border-slate-300 hover:bg-[#F8FAFC]"
            )}
          >
            {page}
          </button>
        ))}
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-[#FFFFFF] text-xs font-medium hover:bg-[#F8FAFC] disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}