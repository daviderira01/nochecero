import React from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { MapPin, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { getIncidentConfig } from "@/utils/incidentTypes";
import type { Report, RankName } from "@/lib/firestore";
import { RankBadge } from "./RankBadge";

interface Props {
  report: Report;
}

export function ReportCard({ report }: Props) {
  const { t } = useTranslation();
  const config = getIncidentConfig(report.incidentType);
  const Icon = config.icon;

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
    <Link href={`/report/${report.id}`}>
      <div
        className={`border border-border rounded-lg p-4 hover:border-primary/50 transition-all cursor-pointer ${config.bgColor} group`}
        data-testid={`card-report-${report.id}`}
      >
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 p-2 rounded-md bg-card/80 ${config.color} flex-shrink-0`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className={`text-xs font-semibold uppercase tracking-wide ${config.color}`}>
                {t(`incident_types.${report.incidentType}`, report.incidentType)}
              </span>
              <span
                className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium ${
                  report.verified
                    ? "bg-green-900/60 text-green-400"
                    : "bg-yellow-900/60 text-yellow-400"
                }`}
                data-testid={`status-report-${report.id}`}
              >
                {report.verified ? (
                  <><CheckCircle className="w-3 h-3" /> verified</>
                ) : (
                  <><AlertCircle className="w-3 h-3" /> pending</>
                )}
              </span>
            </div>
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate" data-testid={`text-title-${report.id}`}>
              {report.title}
            </h3>
            {report.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{report.description}</p>
            )}
            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
              {report.locationName && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {report.locationName}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {timeAgo(report.createdAt)}
              </span>
              {report.reporterName && (
                <span className="flex items-center gap-1.5 truncate">
                  {report.reporterRank && (
                    <RankBadge rank={report.reporterRank as RankName} size="xs" />
                  )}
                  <span className="truncate">{report.reporterName}</span>
                </span>
              )}
            </div>
          </div>
        </div>
        {report.mediaUrls.length > 0 && (
          <div className="flex gap-2 mt-3 overflow-x-auto">
            {report.mediaUrls.slice(0, 3).map((url, i) => (
              <img
                key={i}
                src={url}
                alt=""
                className="h-16 w-24 object-cover rounded-md flex-shrink-0 border border-border"
              />
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
