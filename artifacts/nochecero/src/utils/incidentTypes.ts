import { Skull, Flame, Zap, Plane, Crosshair, UserX, DollarSign, Building, Shield, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type IncidentType =
  | "homicide"
  | "massacre"
  | "explosive"
  | "drone_attack"
  | "armed_confrontation"
  | "kidnapping"
  | "extortion"
  | "infrastructure_attack"
  | "armed_strike"
  | "displacement";

export interface IncidentConfig {
  icon: LucideIcon;
  color: string;
  markerColor: string;
  bgColor: string;
}

export const INCIDENT_CONFIGS: Record<IncidentType, IncidentConfig> = {
  homicide: { icon: Skull, color: "text-red-600", markerColor: "#CC0000", bgColor: "bg-red-900/30" },
  massacre: { icon: Flame, color: "text-red-800", markerColor: "#8B0000", bgColor: "bg-red-950/40" },
  explosive: { icon: Zap, color: "text-orange-400", markerColor: "#FF6600", bgColor: "bg-orange-900/30" },
  drone_attack: { icon: Plane, color: "text-orange-500", markerColor: "#FF8800", bgColor: "bg-orange-900/30" },
  armed_confrontation: { icon: Crosshair, color: "text-red-500", markerColor: "#FF2200", bgColor: "bg-red-900/30" },
  kidnapping: { icon: UserX, color: "text-yellow-400", markerColor: "#FFB800", bgColor: "bg-yellow-900/30" },
  extortion: { icon: DollarSign, color: "text-yellow-500", markerColor: "#FFCC00", bgColor: "bg-yellow-900/30" },
  infrastructure_attack: { icon: Building, color: "text-orange-600", markerColor: "#FF5500", bgColor: "bg-orange-900/30" },
  armed_strike: { icon: Shield, color: "text-gray-400", markerColor: "#888888", bgColor: "bg-gray-900/30" },
  displacement: { icon: Users, color: "text-blue-400", markerColor: "#4488FF", bgColor: "bg-blue-900/30" },
};

export function getIncidentConfig(type: string): IncidentConfig {
  return INCIDENT_CONFIGS[type as IncidentType] ?? INCIDENT_CONFIGS.homicide;
}
