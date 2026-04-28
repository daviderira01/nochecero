import React, { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { useTranslation } from "react-i18next";
import {
  MapPin, Clock, CheckCircle, AlertCircle, Shield, ArrowLeft, User
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RankBadge } from "@/components/RankBadge";
import { VerificationBadge } from "@/components/VerificationBadge";
import { CommentsSection } from "@/components/CommentsSection";
import { getReportById, type Report, type RankName } from "@/lib/firestore";
import { getIncidentConfig } from "@/utils/incidentTypes";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "ahora";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function ReportDetail() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    getReportById(id)
      .then((r) => setReport(r))
      .catch(() => setReport(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Skeleton className="h-8 w-40 mb-6" />
        <Skeleton className="h-48 w-full mb-4" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
        <AlertCircle className="w-12 h-12 mx-auto mb-3 text-primary/40" />
        <p className="text-lg" data-testid="text-report-not-found">Reporte no encontrado</p>
        <Link href="/feed">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al Feed
          </Button>
        </Link>
      </div>
    );
  }

  const config = getIncidentConfig(report.incidentType);
  const Icon = config.icon;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl" data-testid="page-report-detail">
      {/* Back */}
      <Link href="/feed">
        <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors" data-testid="link-back">
          <ArrowLeft className="w-4 h-4" />
          Volver al Feed
        </button>
      </Link>

      {/* Report card */}
      <div className={`border border-border rounded-lg p-6 bg-card/40 ${config.bgColor} mb-6`} data-testid="card-report-detail">
        {/* Type badge + status */}
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className={`flex items-center gap-2 text-sm font-semibold uppercase tracking-wide ${config.color}`}>
            <Icon className="w-4 h-4" />
            {t(`incident_types.${report.incidentType}`, report.incidentType)}
          </div>
          <span
            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded font-medium ${
              report.verified
                ? "bg-green-900/60 text-green-400"
                : "bg-yellow-900/60 text-yellow-400"
            }`}
            data-testid="badge-report-status"
          >
            {report.verified ? (
              <><CheckCircle className="w-3.5 h-3.5" /> Verificado</>
            ) : (
              <><AlertCircle className="w-3.5 h-3.5" /> Pendiente</>
            )}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold mb-3" data-testid="heading-report-title">
          {report.title}
        </h1>

        {/* Meta row */}
        <div className="flex items-center flex-wrap gap-4 text-xs text-muted-foreground mb-4">
          {report.locationName && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {report.locationName}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {timeAgo(report.createdAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" />
            {report.reporterRank && (
              <RankBadge rank={report.reporterRank as RankName} size="xs" />
            )}
            {report.reporterName}
          </span>
        </div>

        {/* Description */}
        {report.description && (
          <p className="text-sm text-foreground/90 whitespace-pre-line mb-4 leading-relaxed" data-testid="text-report-description">
            {report.description}
          </p>
        )}

        {/* Coordinates */}
        <div className="text-xs text-muted-foreground/60 font-mono mb-4">
          {report.lat.toFixed(4)}, {report.lng.toFixed(4)}
        </div>

        {/* Media */}
        {report.mediaUrls.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
            {report.mediaUrls.map((url, i) => (
              <a key={i} href={url} target="_blank" rel="noreferrer">
                <img
                  src={url}
                  alt=""
                  className="rounded-md w-full h-32 object-cover border border-border hover:opacity-90 transition-opacity"
                />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Comments section */}
      <CommentsSection reportId={report.id} reportAuthorId={report.reporterId} zone={report.zone ?? undefined} />
    </div>
  );
}
