import React, { useEffect, useState } from "react";
import { useParams } from "wouter";
import { User, FileText, MapPin, Shield } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { VerificationBadge } from "@/components/VerificationBadge";
import { RankBadge } from "@/components/RankBadge";
import { ReportCard } from "@/components/ReportCard";
import { getUserProfile, useReports, RANKS, calculateRank, getNextRank, type RankName } from "@/lib/firestore";
import { useAuth } from "@/contexts/AuthContext";

export default function Profile() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const { reports: allReports, loading: reportsLoading } = useReports({ pageSize: 200 });

  useEffect(() => {
    if (!userId) {
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    getUserProfile(userId)
      .then((p) => setProfile(p))
      .catch(() => setProfile(null))
      .finally(() => setProfileLoading(false));
  }, [userId]);

  const userReports = allReports.filter((r) => r.reporterId === userId).slice(0, 10);

  const displayProfile = profile ?? (
    currentUser?.uid === userId
      ? {
          displayName: currentUser.displayName,
          avatarUrl: currentUser.avatarUrl,
          zone: currentUser.zone,
          verificationLevel: currentUser.verificationLevel,
          reputationScore: currentUser.reputationScore,
          points: currentUser.points,
          rank: currentUser.rank,
          totalReports: currentUser.totalReports,
          verifiedReports: currentUser.verifiedReports,
        }
      : null
  );

  if (profileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Skeleton className="h-48 w-full mb-6" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!displayProfile) {
    return (
      <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
        <User className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
        <p data-testid="text-user-not-found">Usuario no encontrado</p>
      </div>
    );
  }

  const displayName = displayProfile.displayName as string ?? "Usuario";
  const avatarUrl = displayProfile.avatarUrl as string | null ?? null;
  const zone = displayProfile.zone as string ?? "";
  const verificationLevel = (displayProfile.verificationLevel as "anonymous" | "verified_citizen" | "verified_journalist" | "official_source") ?? "anonymous";
  const points = displayProfile.points as number ?? 0;
  const rank = (displayProfile.rank as RankName) ?? calculateRank(points);
  const totalReports = displayProfile.totalReports as number ?? userReports.length;
  const verifiedReports = displayProfile.verifiedReports as number ?? userReports.filter((r) => r.verified).length;

  const nextRank = getNextRank(points);
  const currentRankInfo = RANKS.find((r) => r.name === rank) ?? RANKS[0];
  const progressPct = nextRank
    ? Math.min(100, Math.round(((points - currentRankInfo.min) / (nextRank.min - currentRankInfo.min)) * 100))
    : 100;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      {/* Profile Header */}
      <div className="border border-border rounded-lg p-6 bg-card/50 mb-6" data-testid="card-profile">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center flex-shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
            ) : (
              <User className="w-8 h-8 text-primary" />
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold" data-testid="text-display-name">{displayName}</h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <VerificationBadge level={verificationLevel} size="md" />
              <RankBadge rank={rank} size="md" />
            </div>
            {zone && (
              <div className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4" />
                <span data-testid="text-zone">{zone}</span>
              </div>
            )}
          </div>
        </div>

        {/* Points & Rank Progress */}
        <div className="mt-6 pt-6 border-t border-border">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-3xl font-bold text-primary" data-testid="text-points">{points.toLocaleString()}</span>
              <span className="text-sm text-muted-foreground ml-2">Puntos Vigía</span>
            </div>
            <RankBadge rank={rank} size="md" showPoints />
          </div>

          {/* Progress bar */}
          <div className="mt-3">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>{rank}</span>
              {nextRank ? (
                <span>{nextRank.name} ({nextRank.min - points} pts restantes)</span>
              ) : (
                <span className="text-primary font-semibold">Rango máximo alcanzado</span>
              )}
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-700 rounded-full"
                style={{ width: `${progressPct}%` }}
                data-testid="rank-progress-bar"
              />
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-border">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <FileText className="w-4 h-4 text-primary" />
              <span className="text-xl font-bold" data-testid="text-total-reports">{totalReports}</span>
            </div>
            <div className="text-xs text-muted-foreground">Reportes Totales</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Shield className="w-4 h-4 text-green-400" />
              <span className="text-xl font-bold text-green-400" data-testid="text-verified-reports">{verifiedReports}</span>
            </div>
            <div className="text-xs text-muted-foreground">Verificados</div>
          </div>
        </div>
      </div>

      {/* Rank ladder */}
      <div className="border border-border rounded-lg p-4 bg-card/30 mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-3">Escalafón de Rangos</h2>
        <div className="flex flex-col gap-2">
          {RANKS.map((r) => {
            const isActive = r.name === rank;
            const isReached = points >= r.min;
            return (
              <div
                key={r.name}
                className={`flex items-center justify-between px-3 py-2 rounded-md transition-colors ${
                  isActive ? `${r.bg} border border-current/20` : "border border-transparent"
                }`}
              >
                <span className={`text-sm font-medium ${isReached ? r.color : "text-muted-foreground/50"}`}>
                  {r.name}
                </span>
                <span className={`text-xs ${isReached ? "text-muted-foreground" : "text-muted-foreground/40"}`}>
                  {r.min.toLocaleString()} pts
                  {isActive && <span className="ml-1.5 font-semibold text-primary">← actual</span>}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* User Reports */}
      <h2 className="text-lg font-bold uppercase tracking-wide mb-4">Reportes del Usuario</h2>
      <div className="flex flex-col gap-3">
        {reportsLoading
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
          : userReports.length === 0
            ? <p className="text-sm text-muted-foreground" data-testid="text-no-user-reports">Sin reportes aún</p>
            : userReports.map((r) => <ReportCard key={r.id} report={r} />)
        }
      </div>
    </div>
  );
}
