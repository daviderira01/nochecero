import React, { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { MapPin, Navigation, FileText, CheckCircle, Camera, X, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { INCIDENT_CONFIGS } from "@/utils/incidentTypes";
import { useAuth } from "@/contexts/AuthContext";
import { createReport, awardPoints } from "@/lib/firestore";
import { uploadReportPhoto } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";

const TYPES = Object.keys(INCIDENT_CONFIGS) as Array<keyof typeof INCIDENT_CONFIGS>;

const schema = z.object({
  title: z.string().min(5, "Mínimo 5 caracteres").max(200),
  description: z.string().optional(),
  incidentType: z.enum([
    "homicide", "massacre", "explosive", "drone_attack",
    "armed_confrontation", "kidnapping", "extortion",
    "infrastructure_attack", "armed_strike", "displacement",
  ]),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  locationName: z.string().optional(),
  reporterName: z.string().min(2, "Mínimo 2 caracteres"),
  anonymous: z.boolean().default(false),
});

type FormData = z.infer<typeof schema>;

export default function Report() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      incidentType: "homicide",
      lat: 4.6,
      lng: -74.1,
      locationName: "",
      reporterName: user?.displayName ?? "Ciudadano Anónimo",
      anonymous: !user,
    },
  });

  const detectLocation = () => {
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        form.setValue("lat", pos.coords.latitude);
        form.setValue("lng", pos.coords.longitude);
        setLocating(false);
      },
      () => {
        toast({ title: "No se pudo obtener la ubicación", variant: "destructive" });
        setLocating(false);
      }
    );
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (photos.length + files.length > 5) {
      toast({ title: "Máximo 5 fotos por reporte", variant: "destructive" });
      return;
    }
    setPhotos((prev) => [...prev, ...files]);
    const newPreviews = files.map((f) => URL.createObjectURL(f));
    setPhotoPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removePhoto = (idx: number) => {
    URL.revokeObjectURL(photoPreviews[idx]);
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
    setPhotoPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    try {
      const tempId = `tmp_${Date.now()}`;
      let mediaUrls: string[] = [];

      if (photos.length > 0) {
        const urls: string[] = [];
        for (let i = 0; i < photos.length; i++) {
          const url = await uploadReportPhoto(photos[i], tempId, (pct) => {
            setUploadProgress(Math.round(((i + pct / 100) / photos.length) * 100));
          });
          urls.push(url);
        }
        mediaUrls = urls;
      }

      await createReport({
        title: data.title,
        description: data.description ?? "",
        incidentType: data.incidentType,
        lat: data.lat,
        lng: data.lng,
        locationName: data.locationName ?? "",
        reporterName: data.anonymous ? "Anónimo" : data.reporterName,
        reporterId: data.anonymous ? null : (user?.uid ?? null),
        reporterRank: (!data.anonymous && user?.rank) ? user.rank : undefined,
        zone: user?.zone ?? undefined,
        mediaUrls,
      });

      if (!data.anonymous && user?.uid) {
        await awardPoints(user.uid, 10, "report_submitted");
      }

      setSubmitted(true);
      toast({ title: "Reporte enviado exitosamente", description: !data.anonymous && user ? "+10 Puntos Vigía" : undefined });
    } catch {
      toast({ title: "Error al enviar el reporte. Intente de nuevo.", variant: "destructive" });
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  if (submitted) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2" data-testid="text-submit-success">Reporte enviado</h2>
        <p className="text-muted-foreground mb-6">Tu reporte ha sido recibido y está siendo procesado.</p>
        <div className="flex gap-4 justify-center">
          <Button
            onClick={() => {
              setSubmitted(false);
              setPhotos([]);
              setPhotoPreviews([]);
              form.reset();
            }}
            data-testid="button-new-report"
          >
            Nuevo Reporte
          </Button>
          <Button variant="outline" onClick={() => setLocation("/feed")} data-testid="button-go-feed">
            Ver Feed
          </Button>
        </div>
      </div>
    );
  }

  const selectedType = form.watch("incidentType");

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="flex items-center gap-2 mb-6">
        <FileText className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold uppercase tracking-wide" data-testid="heading-report">Reportar Incidente</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
        {/* Incident Type */}
        <div>
          <Label className="text-sm font-semibold uppercase tracking-wide mb-3 block">Tipo de Incidente *</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {TYPES.map((type) => {
              const config = INCIDENT_CONFIGS[type];
              const Icon = config.icon;
              const isSelected = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => form.setValue("incidentType", type)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-all text-sm font-medium ${
                    isSelected
                      ? `border-primary ${config.bgColor} ${config.color}`
                      : "border-border hover:border-primary/50 text-muted-foreground"
                  }`}
                  data-testid={`button-type-${type}`}
                >
                  <Icon className="w-6 h-6" />
                  <span className="text-center leading-tight">{t(`incident_types.${type}`)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Título del Reporte *</Label>
          <Input
            id="title"
            placeholder="Descripción breve del incidente..."
            {...form.register("title")}
            data-testid="input-title"
          />
          {form.formState.errors.title && (
            <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
          )}
        </div>

        {/* Description */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="description">Descripción Detallada</Label>
          <Textarea
            id="description"
            rows={4}
            placeholder="Describe los detalles del incidente..."
            {...form.register("description")}
            data-testid="input-description"
          />
        </div>

        {/* Photos */}
        <div>
          <Label className="text-sm font-semibold uppercase tracking-wide mb-3 block flex items-center gap-2">
            <Camera className="w-4 h-4" />
            Fotos (máx. 5)
          </Label>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handlePhotoChange}
          />
          {photoPreviews.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mb-3">
              {photoPreviews.map((src, idx) => (
                <div key={idx} className="relative rounded-lg overflow-hidden aspect-square border border-border">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5 text-white hover:bg-black/80"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {photos.length < 5 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
              data-testid="button-add-photos"
            >
              <Upload className="w-4 h-4 mr-2" />
              Agregar Fotos
            </Button>
          )}
          {uploadProgress > 0 && uploadProgress < 100 && (
            <div className="mt-2">
              <div className="h-1.5 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">Subiendo fotos... {uploadProgress}%</p>
            </div>
          )}
        </div>

        {/* Location */}
        <div>
          <Label className="text-sm font-semibold uppercase tracking-wide mb-3 block">Ubicación *</Label>
          <div className="flex gap-2 mb-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={detectLocation}
              disabled={locating}
              data-testid="button-detect-location"
            >
              <Navigation className="w-4 h-4 mr-2" />
              {locating ? "Detectando..." : "Usar GPS"}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="flex flex-col gap-1">
              <Label className="text-xs">Latitud</Label>
              <Input
                type="number"
                step="any"
                {...form.register("lat", { valueAsNumber: true })}
                data-testid="input-lat"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs">Longitud</Label>
              <Input
                type="number"
                step="any"
                {...form.register("lng", { valueAsNumber: true })}
                data-testid="input-lng"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Nombre del Lugar</Label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Ciudad, municipio, barrio..."
                {...form.register("locationName")}
                data-testid="input-location-name"
              />
            </div>
          </div>
        </div>

        {/* Reporter */}
        <div className="flex flex-col gap-3 border border-border rounded-lg p-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold uppercase tracking-wide">Informante</Label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                {...form.register("anonymous")}
                data-testid="checkbox-anonymous"
              />
              <span className="text-sm text-muted-foreground">Anónimo</span>
            </label>
          </div>
          {!form.watch("anonymous") && (
            <Input
              placeholder="Tu nombre o seudónimo"
              {...form.register("reporterName")}
              data-testid="input-reporter-name"
            />
          )}
          {form.formState.errors.reporterName && (
            <p className="text-xs text-destructive">{form.formState.errors.reporterName.message}</p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          className="bg-primary hover:bg-primary/90 text-white font-bold"
          disabled={submitting}
          data-testid="button-submit-report"
        >
          {submitting
            ? uploadProgress > 0
              ? `Subiendo fotos ${uploadProgress}%...`
              : "Enviando..."
            : "Enviar Reporte"}
        </Button>
      </form>
    </div>
  );
}
