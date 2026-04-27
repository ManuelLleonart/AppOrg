import React, { useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Maximize2, Minimize2, Sparkles } from "lucide-react";
import { STORAGE_KEYS } from "./lib/types";
import { loadLocal, saveLocal } from "./lib/utils";
import { PlannerTab } from "./components/PlannerTab";
import { ChessTab } from "./components/ChessTab";
import { useChessTimer } from "./hooks/useChessTimer";
import { PlannerProvider } from "./hooks/PlannerContext";

const PREFERRED_VERCEL_HOST = "2026-04-22-c-digo-completo-panel-pe.vercel.app";
const STABLE_VERCEL_HOSTS = new Set([
  PREFERRED_VERCEL_HOST,
  "2026-04-22-c-digo-completo-panel-manuellleonart-8612s-projects.vercel.app",
]);

export default function App() {
  const [dark, setDark] = useState<boolean>(() => loadLocal(STORAGE_KEYS.theme, false));
  const chessTimer = useChessTimer();

  useEffect(() => {
    const { hostname, pathname, search, hash, protocol } = window.location;
    const isVercelHost = hostname.endsWith(".vercel.app");
    const isStableHost = STABLE_VERCEL_HOSTS.has(hostname);

    // Redirect deployment-specific URLs to a stable alias so localStorage survives redeploys.
    if (isVercelHost && !isStableHost) {
      const nextUrl = `${protocol}//${PREFERRED_VERCEL_HOST}${pathname}${search}${hash}`;
      window.location.replace(nextUrl);
    }
  }, []);

  useEffect(() => {
    saveLocal(STORAGE_KEYS.theme, dark);
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const focusMode = chessTimer.chess.focusMode;
  const sessionLabel = useMemo(() => {
    if (chessTimer.chess.transitionPhase === "complete") return "Sesión terminada";
    if (chessTimer.chess.isRunning) return "Sesión en curso";
    if (chessTimer.chess.started) return "Sesión pausada";
    return "Listo para empezar";
  }, [chessTimer.chess.isRunning, chessTimer.chess.started, chessTimer.chess.transitionPhase]);

  return (
    <PlannerProvider>
      <div className={dark ? "dark" : ""}>
        <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
          <div className={`mx-auto p-6 transition-all ${focusMode ? "max-w-5xl" : "max-w-7xl"}`}>
            <div className="mb-6 rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Sparkles className="h-3.5 w-3.5" /> Panel personal
                  </div>
                  <h1 className="text-2xl font-semibold tracking-tight">Organización y entrenamiento en un solo lugar</h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Planner semanal, retrospectiva diaria y bloques de ajedrez con sesión persistente.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                    {sessionLabel}
                  </div>
                  <Button variant="outline" onClick={() => setDark((d) => !d)}>
                    {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </Button>
                  <Button variant="outline" onClick={chessTimer.toggleFocusMode}>
                    {focusMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>

            <Tabs defaultValue="organizacion" className="space-y-6">
              <TabsList className="grid h-12 w-full grid-cols-2 rounded-2xl bg-slate-200 dark:bg-slate-800">
                <TabsTrigger value="organizacion" className="rounded-2xl">
                  Organización
                </TabsTrigger>
                <TabsTrigger value="ajedrez" className="rounded-2xl">
                  Ajedrez
                </TabsTrigger>
              </TabsList>

              <TabsContent value="organizacion">
                <PlannerTab />
              </TabsContent>

              <TabsContent value="ajedrez">
                <ChessTab focusMode={focusMode} chessTimer={chessTimer} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </PlannerProvider>
  );
}
