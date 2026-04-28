import React from "react";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { Shield, CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { getIncidentConfig } from "@/utils/incidentTypes";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { getReportById, awardPoints } from "@/lib/firestore";
import {
  useListReports,
  useUpdateReport,
  getListReportsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Admin() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  if (!user) {
    setLocation("/login");
    return null;
  }

  const { data, isLoading } = useListReports(
    { limit: 50, offset: 0 },
    { query: { queryKey: getListReportsQueryKey({ limit: 50, offset: 0 }) } },
  );

  const updateReport = useUpdateReport();

  const pendingReports = (data?.reports ?? []).filter((r) => r.status === "pending");
  const allReports = data?.reports ?? [];

  const handleStatus = (id: string, status: "verified" | "rejected") => {
    updateReport.mutate(
      { id, data: { status } },
      {
        onSuccess: async () => {
          toast({ title: `Reporte ${status === "verified" ? "verificado" : "rechazado"}` });
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey({ limit: 50, offset: 0 }) });
          if (status === "verified") {
            try {
              const firestoreReport = await getReportById(id);
              if (firestoreReport?.reporterId) {
                await awardPoints(firestoreReport.reporterId, 50, "report_verified");
              }
            } catch {
              // Non-critical — silently ignore
            }
          }
        },
        onError: () => toast({ title: "Error al actualizar", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-2 mb-6">
        <Shield className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold uppercase tracking-wide" data-testid="heading-admin">Panel de Moderación</h1>
        {pendingReports.length > 0 && (
          <Badge className="bg-yellow-500 text-black font-bold ml-2" data-testid="badge-pending-count">
            {pendingReports.length} pendientes
          </Badge>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: "Pendientes", count: allReports.filter(r => r.status === "pending").length, color: "text-yellow-400" },
          { label: "Verificados", count: allReports.filter(r => r.status === "verified").length, color: "text-green-400" },
          { label: "Rechazados", count: allReports.filter(r => r.status === "rejected").length, color: "text-red-400" },
        ].map((s) => (
          <div key={s.label} className="border border-border rounded-lg p-4 bg-card/50 text-center">
            <div className={`text-3xl font-bold ${s.color}`}>{s.count}</div>
            <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <h2 className="text-sm font-bold uppercase tracking-wide mb-3 flex items-center gap-2">
        <Clock className="w-4 h-4 text-yellow-400" />
        Cola de Moderación
      </h2>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : pendingReports.length === 0 ? (
        <div className="text-center py-12 border border-border rounded-lg text-muted-foreground" data-testid="text-no-pending">
          <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
          Sin reportes pendientes
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {pendingReports.map((report) => {
            const config = getIncidentConfig(report.incidentType);
            const Icon = config.icon;
            return (
              <div key={report.id} className="border border-yellow-900/40 rounded-lg p-4 bg-yellow-950/10" data-testid={`card-admin-report-${report.id}`}>
                <div className="flex items-start gap-3">
                  <Icon className={`w-5 h-5 mt-0.5 ${config.color} flex-shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className={`text-xs font-semibold uppercase ${config.color}`}>
                        {t(`incident_types.${report.incidentType}`)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(report.createdAt).toLocaleDateString("es")}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm mb-1">{report.title}</h3>
                    {report.description && (
                      <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{report.description}</p>
                    )}
                    <div className="text-xs text-muted-foreground">
                      Por: {report.reporterName} | {report.locationName ?? `${report.lat}, ${report.lng}`}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      className="bg-green-700 hover:bg-green-600 text-white h-8"
                      onClick={() => handleStatus(report.id, "verified")}
                      disabled={updateReport.isPending}
                      data-testid={`button-verify-${report.id}`}
                    >
                      <CheckCircle className="w-3.5 h-3.5 mr-1" />
                      Verificar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-800 text-red-400 hover:bg-red-950 h-8"
                      onClick={() => handleStatus(report.id, "rejected")}
                      disabled={updateReport.isPending}
                      data-testid={`button-reject-${report.id}`}
                    >
                      <XCircle className="w-3.5 h-3.5 mr-1" />
                      Rechazar
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* All recent reports */}
      <h2 className="text-sm font-bold uppercase tracking-wide mt-8 mb-3 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-muted-foreground" />
        Todos los Reportes Recientes
      </h2>
      <div className="border border-border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-card/80 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Título</th>
              <th className="px-4 py-3 text-left">Tipo</th>
              <th className="px-4 py-3 text-left">Estado</th>
              <th className="px-4 py-3 text-left">Informante</th>
              <th className="px-4 py-3 text-left">Fecha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {allReports.slice(0, 20).map((r) => (
              <tr key={r.id} className="hover:bg-card/40 transition-colors" data-testid={`row-report-${r.id}`}>
                <td className="px-4 py-3 font-medium truncate max-w-xs">{r.title}</td>
                <td className={`px-4 py-3 text-xs ${getIncidentConfig(r.incidentType).color}`}>
                  {t(`incident_types.${r.incidentType}`)}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                    r.status === "verified" ? "bg-green-900/60 text-green-400" :
                    r.status === "pending" ? "bg-yellow-900/60 text-yellow-400" :
                    "bg-gray-900/60 text-gray-400"
                  }`}>
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{r.reporterName}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(r.createdAt).toLocaleDateString("es")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
