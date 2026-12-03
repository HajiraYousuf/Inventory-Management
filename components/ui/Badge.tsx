import React from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "navy" | "blue" | "success" | "warning" | "danger" | "neutral";

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  navy: "bg-[#172554]/10 text-[#172554] border-[#172554]/20",
  blue: "bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/20",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  neutral: "bg-slate-100 text-[#0F172A] border-slate-200",
};

export function Badge({ label, tone = "neutral", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full border",
        toneClasses[tone],
        className
      )}
    >
      {label}
    </span>
  );
}