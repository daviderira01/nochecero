import React, { useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "./contexts/AuthContext";
import { Layout } from "./components/Layout";
import { seedFirestore } from "@/lib/firestore";
import "./i18n";
import "leaflet/dist/leaflet.css";

import Home from "@/pages/Home";
import MapPage from "@/pages/MapPage";
import Feed from "@/pages/Feed";
import Report from "@/pages/Report";
import Intel from "@/pages/Intel";
import Stats from "@/pages/Stats";
import Profile from "@/pages/Profile";
import Login from "@/pages/Login";
import Admin from "@/pages/Admin";
import Privacy from "@/pages/Privacy";
import Terms from "@/pages/Terms";
import Leaderboard from "@/pages/Leaderboard";
import ReportDetail from "@/pages/ReportDetail";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30 * 1000,
    },
  },
});

function AppRouter() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/map" component={MapPage} />
        <Route path="/feed" component={Feed} />
        <Route path="/report" component={Report} />
        <Route path="/report/:id" component={ReportDetail} />
        <Route path="/intel" component={Intel} />
        <Route path="/stats" component={Stats} />
        <Route path="/profile/:id" component={Profile} />
        <Route path="/login" component={Login} />
        <Route path="/admin" component={Admin} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/terms" component={Terms} />
        <Route path="/leaderboard" component={Leaderboard} />
        <Route>
          <div className="flex-1 flex items-center justify-center flex-col gap-4">
            <h1 className="text-6xl font-bold text-primary" data-testid="text-404">404</h1>
            <p className="text-xl text-muted-foreground uppercase">Sector No Encontrado</p>
          </div>
        </Route>
      </Switch>
    </Layout>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
    seedFirestore().catch(console.error);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppRouter />
          </WouterRouter>
          <Toaster />
          <SonnerToaster position="top-center" theme="dark" richColors />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
