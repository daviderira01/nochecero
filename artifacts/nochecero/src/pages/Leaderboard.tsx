import React, { useState } from "react";
import { Link } from "wouter";
import { Trophy, Medal, User } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { RankBadge } from "@/components/RankBadge";
import { useLeaderboard, type RankName } from "@/lib/firestore";

const ZONES = ["", "Colombia", "Antioquia", "Bogotá D.C.", "Valle del Cauca", "Santander", "Nariño"];

const POSITION_STYLE: Record<number, string> = {
  0: "text-yellow-400",
  1: "text-slate-300",
  2: "text-amber-600",
};

export default function Leaderboard() {
  const [zone, setZone] = useState("");
  const { entries, loading } = useLeaderboard(zone || undefined);

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="flex items-center gap-2 mb-6">
        <Trophy className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold uppercase tracking-wide" data-testid="heading-leaderboard">
          Tabla de Vigías
        </h1>
      </div>

      {/* Zone filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        {ZONES.map((z) => (
          <Button
            key={z || "all"}
            size="sm"
            variant={zone === z ? "default" : "outline"}
            onClick={() => setZone(z)}
            className={zone === z ? "bg-primary text-white" : ""}
            data-testid={`filter-zone-${z || "all"}`}
          >
            {z || "Todo el país"}
          </Button>
        ))}
      </div>

      {/* List */}
      <div className="flex flex-col gap-3">
        {loading
          ? Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
          : entries.length === 0
            ? (
              <div className="text-center py-16 text-muted-foreground border border-border rounded-lg" data-testid="text-no-leaderboard">
                <Trophy className="w-8 h-8 mx-auto mb-2 text-primary/30" />
                Sin vigías registrados en esta zona aún.
              </div>
            )
            : entries.map((entry, idx) => (
              <Link key={entry.id} href={`/profile/${entry.id}`}>
                <div
                  className="flex items-center gap-4 border border-border rounded-lg px-4 py-3 bg-card/40 hover:border-primary/40 transition-all cursor-pointer"
                  data-testid={`row-leaderboard-${entry.id}`}
                >
                  {/* Position */}
                  <div className={`w-8 text-center font-bold text-lg flex-shrink-0 ${POSITION_STYLE[idx] ?? "text-muted-foreground"}`}>
                    {idx < 3 ? <Medal className="w-5 h-5 mx-auto" /> : idx + 1}
                  </div>

                  {/* Avatar placeholder */}
                  <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-primary/60" />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold truncate">{entry.displayName}</span>
                      <RankBadge rank={entry.rank as RankName} size="sm" />
                    </div>
                    {entry.zone && (
                      <div className="text-xs text-muted-foreground">{entry.zone}</div>
                    )}
                  </div>

                  {/* Points */}
                  <div className="text-right flex-shrink-0">
                    <div className="text-lg font-bold text-primary" data-testid={`points-${entry.id}`}>
                      {entry.points.toLocaleString()}
                    </div>
                    <div className="text-xs text-muted-foreground">pts</div>
                  </div>
                </div>
              </Link>
            ))
        }
      </div>

      {/* Points guide */}
      <div className="mt-8 border border-border rounded-lg p-4 bg-card/30">
        <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-3">Cómo ganar Puntos Vigía</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          {[
            { action: "Enviar un reporte", pts: "+10" },
            { action: "Reporte verificado", pts: "+50" },
            { action: "Comentario confirmado", pts: "+5" },
          ].map(({ action, pts }) => (
            <div key={action} className="flex items-center justify-between border border-border/50 rounded-md px-3 py-2">
              <span className="text-muted-foreground">{action}</span>
              <span className="font-bold text-primary">{pts}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
