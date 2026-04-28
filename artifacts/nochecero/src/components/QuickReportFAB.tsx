import React, { useState, useRef, useCallback, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Shield, Plus, X, Navigation, Camera, ChevronRight, ChevronLeft, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { createReport, awardPoints } from "@/lib/firestore";
import { uploadReportPhoto } from "@/lib/storage";
import { INCIDENT_CONFIGS } from "@/utils/incidentTypes";
import { useTranslation } from "react-i18next";

type IncidentType = keyof typeof INCIDENT_CONFIGS;
const TYPES = Object.keys(INCIDENT_CONFIGS) as IncidentType[];

const HIDDEN_ROUTES = ["/report", "/login"];

interface LocationState {
  lat: number;
  lng: number;
  locationName: string;
  detecting: boolean;
  error: string | null;
}

export function QuickReportFAB() {
  const [location] = useLocation();
  const { user } = useAuth();
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [incidentType, setIncidentType] = useState<IncidentType>("homicide");
  const [title, setTitle] = useState("");
  const [locationState, setLocationState] = useState<LocationState>({
    lat: 4.6,
    lng: -74.1,
    locationName: "",
    detecting: false,
    error: null,
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const isHidden = HIDDEN_ROUTES.some((r) => location === r);

  const resetState = useCallback(() => {
    setStep(1);
    setIncidentType("homicide");
    setTitle("");
    setLocationState({ lat: 4.6, lng: -74.1, locationName: "", detecting: false, error: null });
    setPhoto(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setSubmitError(null);
  }, [photoPreview]);

  const handleOpenChange = (v: boolean) => {
    setOpen(v);
    if (!v) resetState();
  };

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationState((s) => ({ ...s, error: "GPS no disponible en este dispositivo" }));
      return;
    }
    setLocationState((s) => ({ ...s, detecting: true, error: null }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const locationName = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        setLocationState({ lat, lng, locationName, detecting: false, error: null });
        fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
          .then((r) => r.json())
          .then((data) => {
            const city =
              data.address?.city ||
              data.address?.town ||
              data.address?.village ||
              data.address?.municipality ||
              data.address?.county ||
              locationName;
            setLocationState((s) => ({ ...s, locationName: city }));
          })
          .catch(() => {});
      },
      (err) => {
        const msg =
          err.code === err.PERMISSION_DENIED
            ? "Permiso de ubicación denegado"
            : "No se pudo detectar la ubicación";
        setLocationState((s) => ({ ...s, detecting: false, error: msg }));
      },
      { timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    if (open && step === 2) {
      detectLocation();
    }
  }, [open, step, detectLocation]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async () => {
    if (!user) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const tempId = `quick_${Date.now()}`;
      let mediaUrls: string[] = [];
      if (photo) {
        const url = await uploadReportPhoto(photo, tempId);
        mediaUrls = [url];
      }
      await createReport({
        title: title.trim(),
        description: "",
        incidentType,
        lat: locationState.lat,
        lng: locationState.lng,
        locationName: locationState.locationName,
        reporterName: user.displayName ?? "Ciudadano",
        reporterId: user.uid,
        reporterRank: user.rank ?? undefined,
        zone: user.zone ?? undefined,
        mediaUrls,
      });
      await awardPoints(user.uid, 10, "report_submitted");
      toast("Reporte enviado", { description: "+10 Puntos Vigía", richColors: true });
      setOpen(false);
    } catch {
      setSubmitError("No se pudo enviar el reporte. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  const canGoToStep2 = title.trim().length >= 3;
  const canSubmit = title.trim().length >= 3 && !submitting;

  if (isHidden) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#CC0000] hover:bg-[#AA0000] active:scale-95 shadow-2xl shadow-red-900/60 flex items-center justify-center transition-all duration-150 border-2 border-red-500/30"
        aria-label="Reporte rápido"
        data-testid="btn-quick-report-fab"
      >
        <div className="relative flex items-center justify-center">
          <Shield className="w-7 h-7 text-white" />
          <Plus className="w-3.5 h-3.5 text-white absolute -bottom-0.5 -right-0.5 bg-[#CC0000] rounded-full" />
        </div>
      </button>

      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerContent className="max-h-[90vh] flex flex-col">
          <DrawerHeader className="border-b border-border pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <DrawerTitle className="text-base">Reporte Rápido</DrawerTitle>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  {([1, 2, 3] as const).map((s) => (
                    <div
                      key={s}
                      className={`h-1.5 rounded-full transition-all ${
                        s === step ? "w-6 bg-primary" : s < step ? "w-3 bg-primary/50" : "w-3 bg-muted"
                      }`}
                    />
                  ))}
                </div>
                <DrawerClose asChild>
                  <button className="text-muted-foreground hover:text-foreground" data-testid="btn-quick-report-close">
                    <X className="w-5 h-5" />
                  </button>
                </DrawerClose>
              </div>
            </div>
          </DrawerHeader>

          {!user ? (
            <LoginPrompt />
          ) : (
            <div className="flex-1 overflow-y-auto">
              {step === 1 && (
                <Step1
                  incidentType={incidentType}
                  setIncidentType={setIncidentType}
                  title={title}
                  setTitle={setTitle}
                  onNext={() => setStep(2)}
                  canNext={canGoToStep2}
                  t={t}
                />
              )}
              {step === 2 && (
                <Step2
                  locationState={locationState}
                  setLocationState={setLocationState}
                  onDetect={detectLocation}
                  onBack={() => setStep(1)}
                  onNext={() => setStep(3)}
                />
              )}
              {step === 3 && (
                <Step3
                  photo={photo}
                  photoPreview={photoPreview}
                  fileRef={fileRef}
                  onPhotoChange={handlePhotoChange}
                  onRemovePhoto={removePhoto}
                  onBack={() => { setStep(2); setSubmitError(null); }}
                  onSubmit={handleSubmit}
                  submitting={submitting}
                  canSubmit={canSubmit}
                  submitError={submitError}
                />
              )}
            </div>
          )}
        </DrawerContent>
      </Drawer>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handlePhotoChange}
      />
    </>
  );
}

function LoginPrompt() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
      <Shield className="w-12 h-12 text-primary/50" />
      <p className="text-sm text-muted-foreground">
        Inicia sesión para reportar incidentes y contribuir a la seguridad ciudadana.
      </p>
      <Link href="/login">
        <Button className="bg-primary hover:bg-primary/90" data-testid="btn-quick-report-login">
          Iniciar sesión
        </Button>
      </Link>
    </div>
  );
}

interface Step1Props {
  incidentType: IncidentType;
  setIncidentType: (t: IncidentType) => void;
  title: string;
  setTitle: (v: string) => void;
  onNext: () => void;
  canNext: boolean;
  t: (key: string) => string;
}

function Step1({ incidentType, setIncidentType, title, setTitle, onNext, canNext, t }: Step1Props) {
  return (
    <div className="p-4 flex flex-col gap-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
        Paso 1 de 3 — Tipo y Título
      </p>

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium">Tipo de incidente</p>
        <div className="grid grid-cols-5 gap-1.5" data-testid="quick-type-grid">
          {TYPES.map((type) => {
            const config = INCIDENT_CONFIGS[type];
            const Icon = config.icon;
            const isSelected = incidentType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setIncidentType(type)}
                className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-all text-[10px] leading-tight font-medium ${
                  isSelected
                    ? `border-primary ${config.bgColor} ${config.color}`
                    : "border-border/60 hover:border-primary/40 text-muted-foreground"
                }`}
                data-testid={`quick-type-${type}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="text-center">{t(`incident_types.${type}`).split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="text-xs text-muted-foreground mb-1.5 block font-medium">
          Título corto <span className="text-muted-foreground/50">({title.length}/80)</span>
        </label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value.slice(0, 80))}
          placeholder="Describe brevemente el incidente..."
          className="bg-card/60"
          autoFocus
          data-testid="quick-title-input"
          onKeyDown={(e) => { if (e.key === "Enter" && canNext) onNext(); }}
        />
        {title.trim().length > 0 && title.trim().length < 3 && (
          <p className="text-xs text-destructive mt-1">Mínimo 3 caracteres</p>
        )}
      </div>

      <Button
        onClick={onNext}
        disabled={!canNext}
        className="w-full bg-primary hover:bg-primary/90"
        data-testid="quick-btn-next-step2"
      >
        Siguiente: Ubicación
        <ChevronRight className="w-4 h-4 ml-1" />
      </Button>
    </div>
  );
}

interface Step2Props {
  locationState: LocationState;
  setLocationState: React.Dispatch<React.SetStateAction<LocationState>>;
  onDetect: () => void;
  onBack: () => void;
  onNext: () => void;
}

function Step2({ locationState, setLocationState, onDetect, onBack, onNext }: Step2Props) {
  return (
    <div className="p-4 flex flex-col gap-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
        Paso 2 de 3 — Ubicación
      </p>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 p-3 rounded-lg border border-border bg-card/40">
          <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
          {locationState.detecting ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" />
              Detectando ubicación...
            </div>
          ) : locationState.locationName ? (
            <span className="text-sm">{locationState.locationName}</span>
          ) : (
            <span className="text-sm text-muted-foreground/60">Sin ubicación detectada</span>
          )}
        </div>

        {locationState.error && (
          <p className="text-xs text-destructive">{locationState.error}</p>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDetect}
          disabled={locationState.detecting}
          data-testid="quick-btn-detect-location"
        >
          <Navigation className="w-3.5 h-3.5 mr-2" />
          {locationState.detecting ? "Detectando..." : "Detectar GPS"}
        </Button>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-muted-foreground font-medium">O ingresa manualmente</label>
          <Input
            value={locationState.locationName}
            onChange={(e) => setLocationState((s) => ({ ...s, locationName: e.target.value }))}
            placeholder="Ciudad, municipio, barrio..."
            className="bg-card/60 text-sm"
            data-testid="quick-location-name-input"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-muted-foreground/70">Latitud</label>
              <Input
                type="number"
                step="any"
                value={locationState.lat}
                onChange={(e) => setLocationState((s) => ({ ...s, lat: parseFloat(e.target.value) || s.lat }))}
                className="bg-card/60 text-xs h-8"
                data-testid="quick-lat-input"
              />
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground/70">Longitud</label>
              <Input
                type="number"
                step="any"
                value={locationState.lng}
                onChange={(e) => setLocationState((s) => ({ ...s, lng: parseFloat(e.target.value) || s.lng }))}
                className="bg-card/60 text-xs h-8"
                data-testid="quick-lng-input"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={onBack} className="flex-1" data-testid="quick-btn-back-step1">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Atrás
        </Button>
        <Button onClick={onNext} className="flex-1 bg-primary hover:bg-primary/90" data-testid="quick-btn-next-step3">
          Siguiente: Foto
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

interface Step3Props {
  photo: File | null;
  photoPreview: string | null;
  fileRef: React.RefObject<HTMLInputElement | null>;
  onPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: () => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  canSubmit: boolean;
  submitError: string | null;
}

function Step3({ photo, photoPreview, fileRef, onPhotoChange, onRemovePhoto, onBack, onSubmit, submitting, canSubmit, submitError }: Step3Props) {
  return (
    <div className="p-4 flex flex-col gap-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
        Paso 3 de 3 — Foto <span className="normal-case text-muted-foreground/60">(opcional)</span>
      </p>

      <div className="flex flex-col gap-3">
        {photoPreview ? (
          <div className="relative">
            <img
              src={photoPreview}
              alt="Vista previa"
              className="w-full max-h-48 object-cover rounded-lg border border-border"
              data-testid="quick-photo-preview"
            />
            <button
              type="button"
              onClick={onRemovePhoto}
              className="absolute top-2 right-2 bg-black/70 rounded-full p-1 text-white hover:bg-black"
              data-testid="quick-btn-remove-photo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex flex-col items-center gap-3 p-6 rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors bg-card/20"
            data-testid="quick-btn-add-photo"
          >
            <Camera className="w-8 h-8 text-muted-foreground/60" />
            <p className="text-sm text-muted-foreground">Toca para tomar o seleccionar foto</p>
          </button>
        )}
      </div>

      {submitError && (
        <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/30 rounded-md px-3 py-2" data-testid="quick-submit-error">
          {submitError}
        </p>
      )}

      <div className="flex gap-2">
        <Button variant="outline" onClick={onBack} className="flex-none w-[72px]" data-testid="quick-btn-back-step2">
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          onClick={onSubmit}
          disabled={!canSubmit || submitting}
          className="flex-1 text-muted-foreground hover:text-foreground"
          data-testid="quick-btn-skip-photo"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          Omitir y Enviar
        </Button>
        <Button
          onClick={onSubmit}
          disabled={!canSubmit || submitting || !photo}
          className="flex-1 bg-primary hover:bg-primary/90"
          data-testid="quick-btn-submit-report"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          {submitting ? "Enviando..." : "Enviar Reporte"}
        </Button>
      </div>
    </div>
  );
}
