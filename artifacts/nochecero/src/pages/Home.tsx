import React from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { FileText, Map, AlertTriangle, Shield, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getIncidentConfig } from "@/utils/incidentTypes";
import { ReportCard } from "@/components/ReportCard";
import {
  useGetStatsSummary,
  useGetStatsByType,
  useGetRecentReports,
  getGetStatsSummaryQueryKey,
  getGetStatsByTypeQueryKey,
  getGetRecentReportsQueryKey,
} from "@workspace/api-client-react";

export default function Home() {
  const { t } = useTranslation();

  const { data: summary, isLoading: summaryLoading } = useGetStatsSummary({
    query: { queryKey: getGetStatsSummaryQueryKey() },
  });

  const { data: byType, isLoading: byTypeLoading } = useGetStatsByType(
    { days: 30 },
    { query: { queryKey: getGetStatsByTypeQueryKey({ days: 30 }) } },
  );

  const { data: recent, isLoading: recentLoading } = useGetRecentReports(
    { limit: 5 },
    { query: { queryKey: getGetRecentReportsQueryKey({ limit: 5 }) } },
  );

  const topTypes = byType?.counts?.slice(0, 6) ?? [];

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative border-b border-border bg-card/30 py-16 overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 right-20 w-96 h-96 bg-primary rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-10 w-64 h-64 bg-primary rounded-full blur-3xl" />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-primary/20 border border-primary/40 rounded-full flex items-center justify-center">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-primary">Sistema de Alerta Ciudadana</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-foreground mb-4 leading-tight tracking-tight" data-testid="text-hero-title">
              NOCHE<span className="text-primary">CERO</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 font-medium" data-testid="text-tagline">
              {t("app.tagline")}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/report">
                <Button size="lg" className="bg-primary hover:bg-primary/90 text-white font-bold px-8" data-testid="button-hero-report">
                  <FileText className="w-5 h-5 mr-2" />
                  {t("home.report_btn")}
                </Button>
              </Link>
              <Link href="/map">
                <Button size="lg" variant="outline" className="border-border hover:border-primary font-bold px-8" data-testid="button-hero-map">
                  <Map className="w-5 h-5 mr-2" />
                  {t("home.map_btn")}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-b border-border bg-card/50 py-6">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {summaryLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))
            ) : (
              <>
                <div className="text-center" data-testid="stat-total-reports">
                  <div className="text-3xl font-bold text-foreground">{summary?.totalReports ?? 0}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mt-1">{t("home.total_reports")}</div>
                </div>
                <div className="text-center" data-testid="stat-last-24h">
                  <div className="text-3xl font-bold text-primary">{summary?.last24h ?? 0}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mt-1">{t("home.last_24h")}</div>
                </div>
                <div className="text-center" data-testid="stat-verified">
                  <div className="text-3xl font-bold text-green-400">{summary?.verifiedReports ?? 0}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mt-1">{t("home.verified")}</div>
                </div>
                <div className="text-center" data-testid="stat-pending">
                  <div className="text-3xl font-bold text-yellow-400">{summary?.pendingModeration ?? 0}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mt-1">Pendientes</div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Reports */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold uppercase tracking-wide flex items-center gap-2" data-testid="heading-recent">
                <Activity className="w-5 h-5 text-primary" />
                Reportes Recientes
              </h2>
              <Link href="/feed">
                <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">Ver todos</Button>
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {recentLoading
                ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
                : recent?.reports?.length === 0
                  ? (
                    <div className="text-center py-12 text-muted-foreground border border-border rounded-lg" data-testid="text-no-reports">
                      <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                      No hay reportes recientes
                    </div>
                  )
                  : recent?.reports?.map((r) => <ReportCard key={r.id} report={r} />)
              }
            </div>
          </div>

          {/* Incident Type Summary */}
          <div>
            <h2 className="text-lg font-bold uppercase tracking-wide mb-4" data-testid="heading-by-type">
              Por Tipo (30 días)
            </h2>
            <div className="flex flex-col gap-2">
              {byTypeLoading
                ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
                : topTypes.length === 0
                  ? <div className="text-sm text-muted-foreground">Sin datos</div>
                  : topTypes.map((tc) => {
                      const config = getIncidentConfig(tc.type);
                      const Icon = config.icon;
                      return (
                        <div key={tc.type} className={`flex items-center gap-3 p-3 rounded-lg border border-border ${config.bgColor}`} data-testid={`stat-type-${tc.type}`}>
                          <Icon className={`w-5 h-5 ${config.color} flex-shrink-0`} />
                          <span className="flex-1 text-sm font-medium truncate">{t(`incident_types.${tc.type}`)}</span>
                          <span className={`font-bold text-sm ${config.color}`}>{tc.count}</span>
                        </div>
                      );
                    })
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
