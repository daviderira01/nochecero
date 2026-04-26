import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Map, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { INCIDENT_CONFIGS } from "@/utils/incidentTypes";
import { useAllReportsForMap } from "@/lib/firestore";

const TYPES = Object.keys(INCIDENT_CONFIGS) as Array<keyof typeof INCIDENT_CONFIGS>;

export default function MapPage() {
  const { t } = useTranslation();
  const [selectedTypes, setSelectedTypes] = useState<Set<string>>(new Set(TYPES));
  const [MapComponents, setMapComponents] = useState<any>(null);

  const { reports, loading } = useAllReportsForMap();

  useEffect(() => {
    Promise.all([
      import("react-leaflet"),
      import("leaflet"),
    ]).then(([rl, L]) => {
      delete (L.default.Icon.Default.prototype as any)._getIconUrl;
      L.default.Icon.Default.mergeOptions({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      setMapComponents({ L: L.default, ...rl });
    });
  }, []);

  const toggleType = (type: string) => {
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  const filteredPoints = reports.filter((r) => selectedTypes.has(r.incidentType));

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      <div className="flex items-center gap-4 px-4 py-3 border-b border-border bg-card/50">
        <div className="flex items-center gap-2">
          <Map className="w-5 h-5 text-primary" />
          <h1 className="font-bold uppercase tracking-wide text-sm" data-testid="heading-map">Mapa de Incidentes</h1>
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          <Filter className="w-3.5 h-3.5 text-muted-foreground mr-1" />
          {TYPES.map((type) => {
            const config = INCIDENT_CONFIGS[type];
            const Icon = config.icon;
            const active = selectedTypes.has(type);
            return (
              <Button
                key={type}
                size="sm"
                variant={active ? "default" : "outline"}
                className={`h-7 text-xs px-2 ${active ? "bg-primary text-white" : ""}`}
                onClick={() => toggleType(type)}
                data-testid={`filter-map-${type}`}
              >
                <Icon className="w-3 h-3 mr-1" />
                {t(`incident_types.${type}`)}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 relative">
        {(loading || !MapComponents) ? (
          <div className="absolute inset-0 flex items-center justify-center bg-card/50">
            <Skeleton className="w-full h-full" />
          </div>
        ) : (
          <LeafletMap MapComponents={MapComponents} points={filteredPoints} t={t} />
        )}
      </div>
    </div>
  );
}

function LeafletMap({ MapComponents, points, t }: { MapComponents: any; points: any[]; t: any }) {
  const { MapContainer, TileLayer, CircleMarker, Popup } = MapComponents;

  return (
    <MapContainer
      center={[4.6, -74.1]}
      zoom={6}
      style={{ height: "100%", width: "100%", background: "#0a0a0a" }}
      data-testid="map-container"
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
      />
      {points.map((point, i) => {
        const config = INCIDENT_CONFIGS[point.incidentType as keyof typeof INCIDENT_CONFIGS];
        return (
          <CircleMarker
            key={point.id ?? i}
            center={[point.lat, point.lng]}
            radius={8}
            pathOptions={{
              color: config?.markerColor ?? "#CC0000",
              fillColor: config?.markerColor ?? "#CC0000",
              fillOpacity: 0.7,
              weight: 2,
            }}
          >
            <Popup>
              <div style={{ fontSize: 12, color: "#111" }}>
                <strong>{t(`incident_types.${point.incidentType}`)}</strong>
                <br />
                {point.title}
                <br />
                <span style={{ color: "#666" }}>{point.locationName ?? `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`}</span>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
