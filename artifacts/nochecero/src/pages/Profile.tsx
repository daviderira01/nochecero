import React from "react";
import { useParams } from "wouter";
import { useTranslation } from "react-i18next";
import { User, Star, FileText, MapPin, Shield } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { VerificationBadge } from "@/components/VerificationBadge";
import { ReportCard } from "@/components/ReportCard";
import {
  useGetUser,
  useGetUserReports,
  getGetUserQueryKey,
  getGetUserReportsQueryKey,
} from "@workspace/api-client-react";

export default function Profile() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const userId = params.id;

  const { data: user, isLoading: userLoading } = useGetUser(userId, {
    query: { enabled: !!userId, queryKey: getGetUserQueryKey(userId) },
  });

  const { data: userReports, isLoading: reportsLoading } = useGetUserReports(
    userId,
    { limit: 10 },
    { query: { enabled: !!userId, queryKey: getGetUserReportsQueryKey(userId, { limit: 10 }) } },
  );

  if (userLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Skeleton className="h-48 w-full mb-6" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
        <User className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
        <p data-testid="text-user-not-found">Usuario no encontrado</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      {/* Profile Header */}
      <div className="border border-border rounded-lg p-6 bg-card/50 mb-6" data-testid="card-profile">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center flex-shrink-0">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
            ) : (
              <User className="w-8 h-8 text-primary" />
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold" data-testid="text-display-name">{user.displayName}</h1>
            <VerificationBadge level={user.verificationLevel} size="md" />
            {user.zone && (
              <div className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4" />
                <span data-testid="text-zone">{user.zone}</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-border">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Star className="w-4 h-4 text-yellow-400" />
              <span className="text-xl font-bold text-yellow-400" data-testid="text-reputation">{user.reputationScore}</span>
            </div>
            <div className="text-xs text-muted-foreground">Reputación</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <FileText className="w-4 h-4 text-primary" />
              <span className="text-xl font-bold" data-testid="text-total-reports">{user.totalReports}</span>
            </div>
            <div className="text-xs text-muted-foreground">Reportes</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Shield className="w-4 h-4 text-green-400" />
              <span className="text-xl font-bold text-green-400" data-testid="text-verified-reports">{user.verifiedReports}</span>
            </div>
            <div className="text-xs text-muted-foreground">Verificados</div>
          </div>
        </div>
      </div>

      {/* User Reports */}
      <h2 className="text-lg font-bold uppercase tracking-wide mb-4">Reportes del Usuario</h2>
      <div className="flex flex-col gap-3">
        {reportsLoading
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
          : (userReports?.reports ?? []).length === 0
            ? <p className="text-sm text-muted-foreground" data-testid="text-no-user-reports">Sin reportes aún</p>
            : userReports?.reports?.map((r) => <ReportCard key={r.id} report={r} />)
        }
      </div>
    </div>
  );
}
