import React from "react";
import { useTranslation } from "react-i18next";

interface Props {
  level: string;
  size?: "sm" | "md";
}

const BADGE_STYLES: Record<string, { dot: string; text: string }> = {
  verified_citizen: { dot: "bg-green-500", text: "text-green-400" },
  verified_journalist: { dot: "bg-blue-500", text: "text-blue-400" },
  official_source: { dot: "bg-red-500", text: "text-red-400" },
  anonymous: { dot: "bg-gray-500", text: "text-gray-400" },
};

export function VerificationBadge({ level, size = "sm" }: Props) {
  const { t } = useTranslation();
  const styles = BADGE_STYLES[level] ?? BADGE_STYLES.anonymous;
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  return (
    <span className={`inline-flex items-center gap-1.5 ${textSize} font-medium ${styles.text}`} data-testid={`badge-verification-${level}`}>
      <span className={`w-2 h-2 rounded-full ${styles.dot}`} />
      {t(`verification.${level}`, level)}
    </span>
  );
}
