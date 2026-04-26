import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Database, CheckCircle, Clock, Tag, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  useListIntel,
  getListIntelQueryKey,
} from "@workspace/api-client-react";

export default function Intel() {
  const { t } = useTranslation();
  const [onlyVerified, setOnlyVerified] = useState(false);

  const { data, isLoading } = useListIntel(
    { limit: 20, offset: 0, ...(onlyVerified ? { verified: true } : {}) },
    { query: { queryKey: getListIntelQueryKey({ limit: 20, offset: 0, verified: onlyVerified || undefined }) } },
  );

  const entries = data?.entries ?? [];

  const credibilityColor = (score: number) => {
    if (score >= 75) return "text-green-400";
    if (score >= 50) return "text-yellow-400";
    return "text-red-400";
  };

  const timeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const diff = Date.now() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold uppercase tracking-wide flex items-center gap-2" data-testid="heading-intel">
          <Database className="w-6 h-6 text-primary" />
          Inteligencia Ciudadana
        </h1>
        <span className="text-sm text-muted-foreground">{data?.total ?? 0} entradas</span>
      </div>

      <div className="flex gap-2 mb-6">
        <Button
          size="sm"
          variant={!onlyVerified ? "default" : "outline"}
          onClick={() => setOnlyVerified(false)}
          className={!onlyVerified ? "bg-primary text-white" : ""}
          data-testid="filter-intel-all"
        >
          Todos
        </Button>
        <Button
          size="sm"
          variant={onlyVerified ? "default" : "outline"}
          onClick={() => setOnlyVerified(true)}
          className={onlyVerified ? "bg-primary text-white" : ""}
          data-testid="filter-intel-verified"
        >
          <CheckCircle className="w-3.5 h-3.5 mr-1" />
          Solo Verificados
        </Button>
      </div>

      <div className="flex flex-col gap-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
          : entries.length === 0
            ? (
              <div className="text-center py-20 text-muted-foreground" data-testid="text-no-intel">
                <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
                <p>No hay entradas de inteligencia disponibles</p>
              </div>
            )
            : entries.map((entry) => (
              <div
                key={entry.id}
                className="border border-border rounded-lg p-5 bg-card/50 hover:border-primary/30 transition-all"
                data-testid={`card-intel-${entry.id}`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="font-semibold text-foreground" data-testid={`text-intel-title-${entry.id}`}>
                    {entry.title}
                  </h3>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {entry.verified && (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}
                    <span className={`text-sm font-bold ${credibilityColor(entry.credibilityScore)}`} data-testid={`score-intel-${entry.id}`}>
                      {entry.credibilityScore}%
                    </span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3 line-clamp-3">{entry.content}</p>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="font-medium">Fuente: {entry.source}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {timeAgo(entry.createdAt)}
                  </span>
                  <span>{entry.submitterName}</span>
                </div>
                {entry.tags.length > 0 && (
                  <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                    <Tag className="w-3 h-3 text-muted-foreground" />
                    {entry.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))
        }
      </div>
    </div>
  );
}
