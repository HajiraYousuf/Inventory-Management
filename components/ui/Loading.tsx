import React from "react";
import { cn } from "@/lib/utils";

interface LoadingProps {
  text?: string;
  fullPage?: boolean;
  className?: string;
}

export function Loading({
  text = "Loading data...",
  fullPage = false,
  className,
}: LoadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-slate-600",
        fullPage ? "min-h-[60vh]" : "py-10",
        className
      )}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#2563EB]" />
      <p className="text-sm font-medium text-[#0F172A]">{text}</p>
    </div>
  );
}