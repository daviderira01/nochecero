import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { BarChart2, TrendingUp, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
} from "recharts";
import {
  useGetStatsSummary,
  useGetStatsByType,
  useGetStatsTrend,
  getGetStatsSummaryQueryKey,
  getGetStatsByTypeQueryKey,
  getGetStatsTrendQueryKey,
} from "@workspace/api-client-react";
import { INCIDENT_CONFIGS } from "@/utils/incidentTypes";

const TYPE_COLORS: Record<string, string> = {
  homicide: "#CC0000",
  massacre: "#8B0000",
  explosive: "#FF6600",
  drone_attack: "#FF8800",
  armed_confrontation: "#FF2200",
  kidnapping: "#FFB800",
  extortion: "#FFCC00",
  infrastructure_attack: "#FF5500",
  armed_strike: "#888888",
  displacement: "#4488FF",
};

export default function Stats() {
  const { t } = useTranslation();
  const [days, setDays] = useState(30);

  const { data: summary, isLoading: summaryLoading } = useGetStatsSummary({
    query: { queryKey: getGetStatsSummaryQueryKey() },
  });
  const { data: byType, isLoading: byTypeLoading } = useGetStatsByType(
    { days },
    { query: { queryKey: getGetStatsByTypeQueryKey({ days }) } }
  );
  const { data: trend, isLoading: trendLoading } = useGetStatsTrend(
    { days },
    { query: { queryKey: getGetStatsTrendQueryKey({ days }) } }
  );

  const statCards = [
    { label: "Reportes Totales", value: summary?.totalReports ?? 0, color: "text-foreground" },
    { label: "Últimas 24h", value: summary?.last24h ?? 0, color: "text-primary" },
    { label: "Última Semana", value: summary?.last7d ?? 0, color: "text-orange-400" },
    { label: "Verificados", value: summary?.verifiedReports ?? 0, color: "text-green-400" },
    { label: "Zonas Activas", value: summary?.activeZones ?? 0, color: "text-blue-400" },
    { label: "Pendientes", value: summary?.pendingModeration ?? 0, color: "text-yellow-400" },
  ];

  const byTypeData = (byType?.counts ?? []).map((c) => ({
    name: t(`incident_types.${c.type}`, c.type),
    count: c.count,
    type: c.type,
  }));

  const trendData = (trend?.trend ?? []).map((d) => ({
    date: d.date.slice(5),
    count: d.count,
  }));

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold uppercase tracking-wide flex items-center gap-2" data-testid="heading-stats">
          <BarChart2 className="w-6 h-6 text-primary" />
          Estadísticas
        </h1>
        <div className="flex gap-2">
          {[7, 14, 30].map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "default" : "outline"}
              onClick={() => setDays(d)}
              className={days === d ? "bg-primary text-white" : ""}
              data-testid={`filter-days-${d}`}
            >
              {d}d
            </Button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {summaryLoading
          ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20" />)
          : statCards.map((card) => (
            <div key={card.label} className="border border-border rounded-lg p-4 bg-card/50 text-center" data-testid={`stat-${card.label.replace(/\s/g, "-").toLowerCase()}`}>
              <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{card.label}</div>
            </div>
          ))
        }
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* By Type */}
        <div className="border border-border rounded-lg p-6 bg-card/30">
          <h2 className="text-sm font-bold uppercase tracking-wide mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            Incidentes por Tipo
          </h2>
          {byTypeLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : byTypeData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm" data-testid="text-no-type-data">
              Sin datos para el período
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240} data-testid="chart-by-type">
              <BarChart data={byTypeData} margin={{ top: 0, right: 0, left: -20, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#888" }} angle={-40} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: "#888" }} />
                <Tooltip contentStyle={{ background: "#1C1C1E", border: "1px solid #333", borderRadius: 8 }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {byTypeData.map((entry) => (
                    <Cell key={entry.type} fill={TYPE_COLORS[entry.type] ?? "#CC0000"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Trend */}
        <div className="border border-border rounded-lg p-6 bg-card/30">
          <h2 className="text-sm font-bold uppercase tracking-wide mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            Tendencia Diaria
          </h2>
          {trendLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : trendData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm" data-testid="text-no-trend-data">
              Sin datos para el período
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240} data-testid="chart-trend">
              <LineChart data={trendData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#888" }} />
                <YAxis tick={{ fontSize: 10, fill: "#888" }} />
                <Tooltip contentStyle={{ background: "#1C1C1E", border: "1px solid #333", borderRadius: 8 }} />
                <Line type="monotone" dataKey="count" stroke="#CC0000" strokeWidth={2} dot={{ fill: "#CC0000", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
