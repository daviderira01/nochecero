import React from "react";
import { Shield, Eye, Crosshair, Star, Zap } from "lucide-react";
import { RANKS, getRankInfo, type RankName } from "@/lib/firestore";

const RANK_ICONS: Record<RankName, React.ElementType> = {
  "Observador":     Eye,
  "Vigía":          Shield,
  "Centinela":      Crosshair,
  "Guardián":       Star,
  "Elite Nocturno": Zap,
};

interface RankBadgeProps {
  rank: RankName | string;
  points?: number;
  size?: "xs" | "sm" | "md" | "lg";
  showPoints?: boolean;
}

export function RankBadge({ rank, points, size = "sm", showPoints = false }: RankBadgeProps) {
  const info = getRankInfo(rank as RankName) ?? RANKS[0];
  const Icon = RANK_ICONS[rank as RankName] ?? Eye;

  const sizeClasses = {
    xs: { wrap: "px-1.5 py-0 text-[10px] gap-0.5", icon: "w-2.5 h-2.5" },
    sm: { wrap: "px-2 py-0.5 text-xs gap-1", icon: "w-3 h-3" },
    md: { wrap: "px-2.5 py-1 text-sm gap-1.5", icon: "w-3.5 h-3.5" },
    lg: { wrap: "px-3 py-1.5 text-base gap-2", icon: "w-4 h-4" },
  }[size];

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border border-current/20 ${info.color} ${info.bg} ${sizeClasses.wrap}`}
      data-testid={`rank-badge-${rank}`}
    >
      <Icon className={sizeClasses.icon} />
      {rank}
      {showPoints && points !== undefined && (
        <span className="opacity-70 font-normal ml-0.5">· {points} pts</span>
      )}
    </span>
  );
}
