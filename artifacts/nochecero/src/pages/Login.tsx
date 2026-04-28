import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Shield, Mail, Lock, LogIn, UserPlus, Eye, EyeOff, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import DISPOSABLE_EMAIL_DOMAINS from "@/data/disposable-email-domains";

function isDisposableEmail(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase().trim();
  if (!domain) return false;
  return DISPOSABLE_EMAIL_DOMAINS.includes(domain);
}

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

const registerSchema = z.object({
  displayName: z.string().min(2, "Mínimo 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
  referralCode: z.string().optional(),
});

type LoginData = z.infer<typeof loginSchema>;
type RegisterData = z.infer<typeof registerSchema>;

export default function Login() {
  const { loginWithEmail, loginWithGoogle, registerWithEmail } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: "", email: "", password: "", referralCode: "" },
  });

  const onLogin = async (data: LoginData) => {
    try {
      await loginWithEmail(data.email, data.password);
      toast({ title: "Sesión iniciada correctamente" });
      setLocation("/");
    } catch (err: unknown) {
      const msg = (err as { code?: string })?.code;
      const friendly =
        msg === "auth/user-not-found" || msg === "auth/wrong-password" || msg === "auth/invalid-credential"
          ? "Correo o contraseña incorrectos"
          : "Error al iniciar sesión. Intente de nuevo.";
      toast({ title: friendly, variant: "destructive" });
    }
  };

  const onRegister = async (data: RegisterData) => {
    if (isDisposableEmail(data.email)) {
      registerForm.setError("email", {
        message: "Este dominio de correo no está permitido. Usa un correo permanente.",
      });
      return;
    }
    try {
      await registerWithEmail(data.email, data.password, data.displayName, data.referralCode || undefined);
      toast({ title: "Cuenta creada exitosamente" });
      setLocation("/");
    } catch (err: unknown) {
      const msg = (err as { code?: string })?.code;
      if (msg === "auth/invalid-referral-code") {
        registerForm.setError("referralCode", {
          message: "Código de referido no encontrado. Verifica el código e intenta de nuevo.",
        });
        return;
      }
      const friendly =
        msg === "auth/email-already-in-use"
          ? "Este correo ya está registrado"
          : "Error al crear la cuenta. Intente de nuevo.";
      toast({ title: friendly, variant: "destructive" });
    }
  };

  const handleGoogle = async () => {
    try {
      await loginWithGoogle();
      toast({ title: "Sesión iniciada con Google" });
      setLocation("/");
    } catch {
      toast({ title: "No se pudo iniciar sesión con Google", variant: "destructive" });
    }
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

        <div className="flex rounded-lg border border-border mb-6 overflow-hidden">
          <button
            className={`flex-1 py-2 text-sm font-medium transition-colors ${mode === "login" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
            onClick={() => setMode("login")}
          >
            Ingresar
          </button>
          <button
            className={`flex-1 py-2 text-sm font-medium transition-colors ${mode === "register" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
            onClick={() => setMode("register")}
          >
            Crear Cuenta
          </button>
        </div>

        <div className="border border-border rounded-lg p-6 bg-card/50">
          {mode === "login" ? (
            <form onSubmit={loginForm.handleSubmit(onLogin)} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Correo Electrónico</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="correo@ejemplo.com"
                    className="pl-9"
                    {...loginForm.register("email")}
                    data-testid="input-email"
                  />
                </div>
                {loginForm.formState.errors.email && (
                  <p className="text-xs text-destructive">{loginForm.formState.errors.email.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showLoginPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="pl-9 pr-10"
                    {...loginForm.register("password")}
                    data-testid="input-password"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setShowLoginPassword((v) => !v)}
                    tabIndex={-1}
                    aria-label={showLoginPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {loginForm.formState.errors.password && (
                  <p className="text-xs text-destructive">{loginForm.formState.errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-white font-bold"
                disabled={loginForm.formState.isSubmitting}
                data-testid="button-login"
              >
                <LogIn className="w-4 h-4 mr-2" />
                {loginForm.formState.isSubmitting ? "Ingresando..." : "Ingresar"}
              </Button>
            </form>
          ) : (
            <form onSubmit={registerForm.handleSubmit(onRegister)} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="displayName">Nombre o Seudónimo</Label>
                <Input
                  id="displayName"
                  placeholder="Tu nombre o alias"
                  {...registerForm.register("displayName")}
                  data-testid="input-display-name"
                />
                {registerForm.formState.errors.displayName && (
                  <p className="text-xs text-destructive">{registerForm.formState.errors.displayName.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="reg-email">Correo Electrónico</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder="correo@ejemplo.com"
                    className="pl-9"
                    {...registerForm.register("email")}
                    data-testid="input-reg-email"
                  />
                </div>
                {registerForm.formState.errors.email && (
                  <p className="text-xs text-destructive" data-testid="error-disposable-email">
                    {registerForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="reg-password">Contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="reg-password"
                    type={showRegisterPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="pl-9 pr-10"
                    {...registerForm.register("password")}
                    data-testid="input-password-register"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setShowRegisterPassword((v) => !v)}
                    tabIndex={-1}
                    aria-label={showRegisterPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    {showRegisterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {registerForm.formState.errors.password && (
                  <p className="text-xs text-destructive">{registerForm.formState.errors.password.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="referralCode" className="flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-primary" />
                  Código de referido <span className="text-muted-foreground font-normal">(opcional)</span>
                </Label>
                <Input
                  id="referralCode"
                  placeholder="VIGIA-XXXXXX"
                  className="uppercase tracking-widest font-mono"
                  {...registerForm.register("referralCode")}
                  data-testid="input-referral-code"
                />
                {registerForm.formState.errors.referralCode && (
                  <p className="text-xs text-destructive">{registerForm.formState.errors.referralCode.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-white font-bold"
                disabled={registerForm.formState.isSubmitting}
                data-testid="button-register"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                {registerForm.formState.isSubmitting ? "Creando cuenta..." : "Crear Cuenta"}
              </Button>
            </form>
          )}

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center text-xs text-muted-foreground bg-card/50 px-2">o</div>
          </div>

          <Button
            variant="outline"
            className="w-full"
            onClick={handleGoogle}
            type="button"
            data-testid="button-google-login"
          >
            <span className="font-bold text-blue-400 mr-2">G</span>
            Continuar con Google
          </Button>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-4">
          También puedes reportar de forma{" "}
          <a href="/report" className="text-primary hover:underline">anónima</a> sin cuenta.
        </p>
      </div>
    </div>
  );
}
