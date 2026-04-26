import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Activity, Filter, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportCard } from "@/components/ReportCard";
import { INCIDENT_CONFIGS } from "@/utils/incidentTypes";
import {
  useListReports,
  getListReportsQueryKey,
} from "@workspace/api-client-react";

const TYPES = Object.keys(INCIDENT_CONFIGS) as Array<keyof typeof INCIDENT_CONFIGS>;

export default function Feed() {
  const { t } = useTranslation();
  const [selectedType, setSelectedType] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data, isLoading } = useListReports(
    { limit, offset: page * limit, ...(selectedType ? { type: selectedType } : {}) },
    { query: { queryKey: getListReportsQueryKey({ limit, offset: page * limit, type: selectedType }) } },
  );

  const reports = data?.reports ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold uppercase tracking-wide flex items-center gap-2" data-testid="heading-feed">
          <Activity className="w-6 h-6 text-primary" />
          Feed en Vivo
        </h1>
        <span className="text-sm text-muted-foreground">{total} reportes</span>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Button
          size="sm"
          variant={selectedType === undefined ? "default" : "outline"}
          onClick={() => { setSelectedType(undefined); setPage(0); }}
          className={selectedType === undefined ? "bg-primary text-white" : ""}
          data-testid="filter-all"
        >
          Todos
        </Button>
        {TYPES.map((type) => {
          const config = INCIDENT_CONFIGS[type];
          const Icon = config.icon;
          return (
            <Button
              key={type}
              size="sm"
              variant={selectedType === type ? "default" : "outline"}
              onClick={() => { setSelectedType(type); setPage(0); }}
              className={selectedType === type ? "bg-primary text-white" : ""}
              data-testid={`filter-${type}`}
            >
              <Icon className="w-3.5 h-3.5 mr-1" />
              {t(`incident_types.${type}`)}
            </Button>
          );
        })}
      </div>

      {/* Report list */}
      <div className="flex flex-col gap-3">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
          : reports.length === 0
            ? (
              <div className="text-center py-20 text-muted-foreground" data-testid="text-no-reports">
                <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
                <p>No hay reportes en esta categoría</p>
              </div>
            )
            : reports.map((r) => <ReportCard key={r.id} report={r} />)
        }
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <Button
            size="sm"
            variant="outline"
            disabled={page === 0}
            onClick={() => setPage(p => p - 1)}
            data-testid="button-prev-page"
          >
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground px-4">
            {page + 1} / {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages - 1}
            onClick={() => setPage(p => p + 1)}
            data-testid="button-next-page"
          >
            Siguiente
          </Button>
        </div>
      )}
    </div>
  );
}
