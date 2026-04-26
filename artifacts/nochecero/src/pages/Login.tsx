import React from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Shield, Mail, Lock, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

type FormData = z.infer<typeof schema>;

const MOCK_USER = {
  id: "demo-1",
  displayName: "Demo User",
  email: "demo@nochecero.com",
  avatarUrl: null,
  zone: "Bogotá, Colombia",
  verificationLevel: "verified_citizen" as const,
  reputationScore: 450,
  totalReports: 12,
  verifiedReports: 8,
  language: "es",
  createdAt: new Date().toISOString(),
};

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (data: FormData) => {
    if (data.email === "demo@nochecero.com" && data.password === "nochecero") {
      login(MOCK_USER);
      toast({ title: "Sesión iniciada correctamente" });
      setLocation("/");
    } else {
      toast({
        title: "Credenciales incorrectas",
        description: "Use demo@nochecero.com / nochecero",
        variant: "destructive",
      });
    }
  };

  const handleGoogleLogin = () => {
    login(MOCK_USER);
    toast({ title: "Sesión iniciada con Google (demo)" });
    setLocation("/");
  };

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/20 border border-primary/40 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold" data-testid="heading-login">Acceso al Sistema</h1>
          <p className="text-sm text-muted-foreground mt-1">Plataforma de Seguridad Ciudadana</p>
        </div>

        <div className="border border-border rounded-lg p-6 bg-card/50">
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="correo@ejemplo.com"
                  className="pl-9"
                  {...form.register("email")}
                  data-testid="input-email"
                />
              </div>
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-9"
                  {...form.register("password")}
                  data-testid="input-password"
                />
              </div>
              {form.formState.errors.password && (
                <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 text-white font-bold"
              disabled={form.formState.isSubmitting}
              data-testid="button-login"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Ingresar
            </Button>
          </form>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center text-xs text-muted-foreground bg-card/50 px-2">o</div>
          </div>

          <Button
            variant="outline"
            className="w-full"
            onClick={handleGoogleLogin}
            data-testid="button-google-login"
          >
            <span className="font-bold text-blue-400 mr-2">G</span>
            Continuar con Google
          </Button>

          <p className="text-xs text-muted-foreground mt-4 text-center">
            Demo: demo@nochecero.com / nochecero
          </p>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-4">
          También puedes reportar de forma{" "}
          <a href="/report" className="text-primary hover:underline">anónima</a> sin cuenta.
        </p>
      </div>
    </div>
  );
}
