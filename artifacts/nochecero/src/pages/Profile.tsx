import React, { useEffect, useState } from "react";
import { useParams } from "wouter";
import { User, FileText, MapPin, Shield, Copy, Share2, Users, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "@/components/VerificationBadge";
import { RankBadge } from "@/components/RankBadge";
import { ReportCard } from "@/components/ReportCard";
import {
  getUserProfile,
  useReports,
  RANKS,
  calculateRank,
  getNextRank,
  getReferredUsers,
  type RankName,
} from "@/lib/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function Profile() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [referredUsers, setReferredUsers] = useState<Array<{ id: string; displayName: string; createdAt: string }>>([]);
  const [referredLoading, setReferredLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { reports: allReports, loading: reportsLoading } = useReports({ pageSize: 200 });

  const isOwnProfile = currentUser?.uid === userId;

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

  useEffect(() => {
    if (!isOwnProfile || !userId) return;
    setReferredLoading(true);
    getReferredUsers(userId)
      .then(setReferredUsers)
      .catch(() => setReferredUsers([]))
      .finally(() => setReferredLoading(false));
  }, [isOwnProfile, userId]);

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
          referralCode: currentUser.referralCode,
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

  const displayName = (displayProfile.displayName as string) ?? "Usuario";
  const avatarUrl = (displayProfile.avatarUrl as string | null) ?? null;
  const zone = (displayProfile.zone as string) ?? "";
  const verificationLevel = ((displayProfile.verificationLevel as "anonymous" | "verified_citizen" | "verified_journalist" | "official_source")) ?? "anonymous";
  const points = (displayProfile.points as number) ?? 0;
  const rank = ((displayProfile.rank as RankName)) ?? calculateRank(points);
  const totalReports = (displayProfile.totalReports as number) ?? userReports.length;
  const verifiedReports = (displayProfile.verifiedReports as number) ?? userReports.filter((r) => r.verified).length;
  const referralCode = (displayProfile.referralCode as string) ?? null;

  const nextRank = getNextRank(points);
  const currentRankInfo = RANKS.find((r) => r.name === rank) ?? RANKS[0];
  const progressPct = nextRank
    ? Math.min(100, Math.round(((points - currentRankInfo.min) / (nextRank.min - currentRankInfo.min)) * 100))
    : 100;

  const shareText = `¡Únete a NocheCero, la plataforma de seguridad ciudadana! Usa mi código de referido ${referralCode} y obtén +50 Puntos Vigía de bienvenida.`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopyCode = async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopied(true);
      toast("Código copiado al portapapeles", { description: referralCode });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar el código");
    }
  };

  const handleInstagramShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      toast("Texto copiado", { description: "Pégalo en tus historias de Instagram" });
      window.open("https://www.instagram.com", "_blank", "noopener,noreferrer");
    } catch {
      window.open("https://www.instagram.com", "_blank", "noopener,noreferrer");
    }
  };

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

      {/* Invitar Amigos — own profile only */}
      {isOwnProfile && referralCode && (
        <div className="border border-primary/30 rounded-lg p-5 bg-primary/5 mb-6" data-testid="card-referral">
          <div className="flex items-center gap-2 mb-4">
            <Share2 className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-primary">Invitar Amigos</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Comparte tu código y gana <span className="text-primary font-semibold">+180 Puntos Vigía</span> por cada amigo que se una. Tu referido recibe <span className="text-primary font-semibold">+50 puntos</span> de bienvenida.
          </p>

          <div className="flex items-center gap-2 mb-4">
            <div
              className="flex-1 bg-card border border-border rounded-md px-4 py-2.5 font-mono text-lg font-bold tracking-widest text-center text-foreground select-all"
              data-testid="text-referral-code"
            >
              {referralCode}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyCode}
              className={`gap-1.5 transition-colors ${copied ? "border-green-500 text-green-500" : ""}`}
              data-testid="btn-copy-referral-code"
            >
              {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copiado" : "Copiar"}
            </Button>
          </div>

          <div className="flex gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1"
              data-testid="btn-share-whatsapp"
            >
              <Button variant="outline" className="w-full gap-2 text-green-400 border-green-500/30 hover:bg-green-500/10">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.522 5.854L0 24l6.318-1.493A11.943 11.943 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.783 9.783 0 01-4.991-1.363l-.358-.213-3.712.876.938-3.618-.234-.373A9.782 9.782 0 012.182 12c0-5.414 4.404-9.818 9.818-9.818 5.414 0 9.818 4.404 9.818 9.818 0 5.414-4.404 9.818-9.818 9.818z"/>
                </svg>
                WhatsApp
              </Button>
            </a>
            <Button
              variant="outline"
              className="flex-1 gap-2 text-pink-400 border-pink-500/30 hover:bg-pink-500/10"
              onClick={handleInstagramShare}
              data-testid="btn-share-instagram"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
              </svg>
              Instagram
            </Button>
          </div>
        </div>
      )}

      {/* Referral History */}
      {isOwnProfile && (
        <div className="border border-border rounded-lg p-4 bg-card/30 mb-6" data-testid="card-referral-history">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Vigías Referidos
            </h2>
            {referredUsers.length > 0 && (
              <span className="ml-auto text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-semibold">
                {referredUsers.length}
              </span>
            )}
          </div>

          {referredLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : referredUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="text-no-referrals">
              Aún no has referido a ningún Vigía. ¡Comparte tu código!
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {referredUsers.map((ru) => (
                <div
                  key={ru.id}
                  className="flex items-center justify-between px-3 py-2 rounded-md bg-card/50 border border-border/50"
                  data-testid={`referral-user-${ru.id}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center">
                      <User className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <span className="text-sm font-medium">{ru.displayName}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(ru.createdAt).toLocaleDateString("es-CO", { year: "numeric", month: "short", day: "numeric" })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
