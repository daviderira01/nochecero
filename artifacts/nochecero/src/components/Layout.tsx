import React from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { Shield, Map, Activity, FileText, Database, BarChart2, User, LogOut, Trophy } from "lucide-react";
import { Button } from "./ui/button";
import { RankBadge } from "./RankBadge";
import { QuickReportFAB } from "./QuickReportFAB";
import type { RankName } from "@/lib/firestore";

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const { user, logout, loading } = useAuth();

  const toggleLang = () => {
    const newLang = i18n.language === "es" ? "en" : "es";
    i18n.changeLanguage(newLang);
    localStorage.setItem("nochecero_lang", newLang);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary hover:text-primary/80 transition-colors" data-testid="link-home">
            <Shield className="w-8 h-8" />
            <span className="font-bold text-xl tracking-tight uppercase">NOCHECERO</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link href="/map" className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors" data-testid="link-map">
              <Map className="w-4 h-4" /> {t("nav.map")}
            </Link>
            <Link href="/feed" className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors" data-testid="link-feed">
              <Activity className="w-4 h-4" /> {t("nav.feed")}
            </Link>
            <Link href="/intel" className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors" data-testid="link-intel">
              <Database className="w-4 h-4" /> {t("nav.intel")}
            </Link>
            <Link href="/stats" className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors" data-testid="link-stats">
              <BarChart2 className="w-4 h-4" /> {t("nav.stats")}
            </Link>
            <Link href="/leaderboard" className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors" data-testid="link-leaderboard">
              <Trophy className="w-4 h-4" /> Vigías
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={toggleLang} data-testid="button-lang-toggle">
              {i18n.language.toUpperCase()}
            </Button>
            
            <Link href="/report">
              <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold" data-testid="button-nav-report">
                <FileText className="w-4 h-4 mr-2" />
                {t("nav.report")}
              </Button>
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                <Link href={`/profile/${user.id}`}>
                  <button
                    className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                    data-testid="link-profile"
                    title={`${user.displayName} · ${user.rank}`}
                  >
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="hidden sm:inline text-sm font-medium max-w-[100px] truncate">
                      {user.displayName}
                    </span>
                    <RankBadge rank={(user.rank as RankName) || "Observador"} size="sm" />
                  </button>
                </Link>
                <Button variant="ghost" size="icon" onClick={() => void logout()} data-testid="button-logout">
                  <LogOut className="w-5 h-5" />
                </Button>
              </div>
            ) : (
              <Link href="/login">
                <Button variant="ghost" size="sm" data-testid="link-login">
                  {t("nav.login")}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {children}
      </main>

      <QuickReportFAB />

      <footer className="border-t border-border bg-card py-6 mt-auto">
        <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <div>&copy; {new Date().getFullYear()} NocheCero. {t("app.tagline")}.</div>
          <div className="flex gap-4">
            <Link href="/leaderboard" className="hover:text-primary transition-colors" data-testid="link-footer-leaderboard">Tabla de Vigías</Link>
            <Link href="/privacy" className="hover:text-primary transition-colors" data-testid="link-privacy">Privacidad</Link>
            <Link href="/terms" className="hover:text-primary transition-colors" data-testid="link-terms">Términos</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
