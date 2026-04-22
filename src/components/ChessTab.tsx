import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Play, Pause, SkipForward, RotateCcw, Save, Settings, Timer, CheckCircle2 } from "lucide-react";
import { DEFAULT_CHESS_BLOCKS, type ChessBlock } from "../lib/types";
import { type useChessTimer } from "../hooks/useChessTimer";
import { formatSeconds } from "../lib/utils";

type ChessTimerReturn = ReturnType<typeof useChessTimer>;

function blockClasses(block: ChessBlock, active: boolean, done: boolean): string {
  if (active) {
    return `${block.light} ${block.dark} ring-2 ring-slate-900 dark:ring-white shadow-md scale-[1.02]`;
  }
  if (done) {
    return "bg-emerald-100 border-emerald-300 text-emerald-900 dark:bg-emerald-950 dark:border-emerald-700 dark:text-emerald-100";
  }
  return "bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200";
}

interface BlockEditorProps {
  blocks: ChessBlock[];
  onSave: (blocks: ChessBlock[]) => void;
  onReset: () => void;
}

function BlockEditor({ blocks, onSave, onReset }: BlockEditorProps) {
  const [edits, setEdits] = useState(blocks.map((b) => ({ label: b.label, minutes: String(b.minutes) })));

  const handleSave = () => {
    const updated = blocks.map((b, i) => ({
      ...b,
      label: edits[i]?.label.trim() || b.label,
      minutes: Math.max(1, Math.min(180, parseInt(edits[i]?.minutes ?? "", 10) || b.minutes)),
    }));
    onSave(updated);
  };

  const handleReset = () => {
    setEdits(DEFAULT_CHESS_BLOCKS.map((b) => ({ label: b.label, minutes: String(b.minutes) })));
    onReset();
  };

  return (
    <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-4 w-4" /> Configurar bloques
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Edita nombre y duración. Al guardar se reinicia la sesión actual.
        </p>
        {blocks.map((block, i) => (
          <div key={block.key} className="grid grid-cols-[1fr_96px] items-end gap-3">
            <div className="space-y-1">
              <label className="text-xs text-slate-500">Nombre</label>
              <Input
                value={edits[i]?.label ?? block.label}
                maxLength={30}
                onChange={(e) =>
                  setEdits((prev) =>
                    prev.map((ed, idx) => (idx === i ? { ...ed, label: e.target.value } : ed))
                  )
                }
                className="border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-500">Minutos</label>
              <Input
                type="number"
                min={1}
                max={180}
                value={edits[i]?.minutes ?? String(block.minutes)}
                onChange={(e) =>
                  setEdits((prev) =>
                    prev.map((ed, idx) => (idx === i ? { ...ed, minutes: e.target.value } : ed))
                  )
                }
                className="border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
        ))}
        <div className="flex gap-3 pt-1">
          <Button onClick={handleSave}>
            <Save className="mr-2 h-4 w-4" /> Guardar cambios
          </Button>
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="mr-2 h-4 w-4" /> Restaurar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function ChessTab({ focusMode, chessTimer }: { focusMode: boolean; chessTimer: ChessTimerReturn }) {
  const {
    chess,
    blocks,
    startTraining,
    togglePause,
    skipBlock,
    continueNow,
    pauseTransition,
    resetTraining,
    saveSession,
    updateBlockNote,
    updateNotes,
    saveBlocks,
    resetBlocks,
  } = chessTimer;

  const currentBlock = blocks[chess.currentBlockIndex] ?? blocks[0];
  const totalSeconds = currentBlock.minutes * 60;
  const progress = Math.max(0, Math.min(100, ((totalSeconds - chess.secondsLeft) / totalSeconds) * 100));
  const totalPlannedMinutes = useMemo(() => blocks.reduce((sum, block) => sum + block.minutes, 0), [blocks]);
  const completedCount = chess.completedBlocks.length;

  if (chess.transitionPhase === "countdown") {
    const nextBlock = blocks[chess.currentBlockIndex + 1];
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
        <div className="rounded-3xl border border-amber-300 bg-amber-50 px-10 py-10 text-center shadow-sm dark:border-amber-700 dark:bg-amber-950">
          <p className="text-sm font-medium uppercase tracking-widest text-amber-700 dark:text-amber-300">
            Bloque completado
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-amber-900 dark:text-amber-100">
            {chess.transitionFromBlock}
          </h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300">
            Siguiente: <strong>{nextBlock?.label}</strong> ({nextBlock?.minutes} min)
          </p>
          <div className="mx-auto mt-6 text-5xl font-bold tabular-nums text-amber-900 dark:text-amber-100">
            {chess.transitionCountdown}
          </div>
          <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">Iniciando automáticamente…</p>
          <div className="mt-8 flex justify-center gap-3">
            <Button onClick={continueNow}>
              <Play className="mr-2 h-4 w-4" /> Empezar ya
            </Button>
            <Button variant="outline" onClick={pauseTransition}>
              <Pause className="mr-2 h-4 w-4" /> Pausar al llegar
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (chess.transitionPhase === "complete") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
        <div className="rounded-3xl border border-emerald-300 bg-emerald-50 px-10 py-10 text-center shadow-sm dark:border-emerald-700 dark:bg-emerald-950">
          <p className="text-4xl">♟</p>
          <h2 className="mt-4 text-2xl font-semibold text-emerald-900 dark:text-emerald-100">
            Sesión completada
          </h2>
          <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">
            {blocks.length} {blocks.length === 1 ? "bloque" : "bloques"} · {totalPlannedMinutes} min totales
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button onClick={resetTraining}>
              <RotateCcw className="mr-2 h-4 w-4" /> Nueva sesión
            </Button>
          </div>
        </div>

        {!focusMode && (
          <div className="w-full max-w-xl space-y-4">
            <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
              <CardHeader>
                <CardTitle>Resumen final</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  value={chess.notes}
                  onChange={(e) => updateNotes(e.target.value)}
                  placeholder="Qué salió bien, qué revisarás, qué error quieres evitar mañana…"
                  className="min-h-[120px] border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                />
                <Button onClick={saveSession}>
                  <Save className="mr-2 h-4 w-4" /> Guardar sesión
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`grid gap-6 ${focusMode ? "grid-cols-1" : "xl:grid-cols-[1.2fr_0.8fr]"}`}>
      <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
        <CardHeader className="space-y-4">
          <CardTitle>Sesión</CardTitle>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Timer className="h-3.5 w-3.5" /> Bloque actual
              </div>
              <div className="mt-2 text-xl font-semibold">{currentBlock.label}</div>
            </div>
            <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
              <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Completados
              </div>
              <div className="mt-2 text-xl font-semibold">
                {completedCount}/{blocks.length}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Plan total
              </div>
              <div className="mt-2 text-xl font-semibold">{totalPlannedMinutes} min</div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-3 md:grid-cols-3">
            {blocks.map((block, i) => {
              const active = i === chess.currentBlockIndex && chess.started;
              const done = chess.completedBlocks.includes(block.key);
              return (
                <div
                  key={block.key}
                  className={`rounded-2xl border p-4 transition-all duration-300 ${blockClasses(block, active, done)}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-medium">{block.label}</div>
                    {done && <span className="text-xs font-semibold">✓</span>}
                  </div>
                  <div className="mt-2 text-3xl font-semibold">{block.minutes} min</div>
                </div>
              );
            })}
          </div>

          <div className={`rounded-3xl p-8 text-center transition-all duration-300 ${currentBlock.light} ${currentBlock.dark}`}>
            <p className="text-sm uppercase tracking-[0.22em] opacity-70">Bloque actual</p>
            <h2 className="mt-2 text-3xl font-semibold">{currentBlock.label}</h2>
            <div className="mt-6 text-7xl font-bold tracking-tight tabular-nums">{formatSeconds(chess.secondsLeft)}</div>
            <div className="mx-auto mt-6 max-w-xl">
              <Progress value={progress} />
            </div>
            <p className="mt-4 text-sm opacity-80">
              {!chess.started ? "Pulsa Empezar para iniciar la sesión." : chess.isRunning ? "En curso…" : "Pausado."}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={startTraining}>
              <Play className="mr-2 h-4 w-4" /> Empezar
            </Button>
            <Button variant="secondary" onClick={togglePause} disabled={!chess.started}>
              <Pause className="mr-2 h-4 w-4" />
              {chess.isRunning ? "Pausar" : "Reanudar"}
            </Button>
            <Button variant="outline" onClick={skipBlock} disabled={!chess.started}>
              <SkipForward className="mr-2 h-4 w-4" /> Siguiente bloque
            </Button>
            <Button variant="outline" onClick={resetTraining}>
              <RotateCcw className="mr-2 h-4 w-4" /> Reiniciar
            </Button>
          </div>
        </CardContent>
      </Card>

      {!focusMode && (
        <div className="space-y-6">
          <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
            <CardHeader>
              <CardTitle>Notas por bloque</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {blocks.map((block) => (
                <div key={block.key} className="space-y-2">
                  <p className="text-sm font-medium">{block.label}</p>
                  <Textarea
                    value={chess.blockNotes?.[block.key] ?? ""}
                    onChange={(e) => updateBlockNote(block.key, e.target.value)}
                    placeholder={`Notas del bloque de ${block.label.toLowerCase()}`}
                    className="min-h-[86px] border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
            <CardHeader>
              <CardTitle>Resumen final</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={chess.notes}
                onChange={(e) => updateNotes(e.target.value)}
                placeholder="Qué salió bien, qué revisarás, qué error quieres evitar mañana…"
                className="min-h-[130px] border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
              />
              <Button onClick={saveSession}>
                <Save className="mr-2 h-4 w-4" /> Guardar sesión
              </Button>
            </CardContent>
          </Card>

          <BlockEditor blocks={blocks} onSave={saveBlocks} onReset={resetBlocks} />

          <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
            <CardHeader>
              <CardTitle>Registro</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[320px] pr-3">
                <div className="space-y-3">
                  {chess.history.length === 0 && (
                    <div className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                      Aún no hay sesiones guardadas.
                    </div>
                  )}
                  {chess.history.map((entry) => (
                    <div key={entry.id} className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                      <div className="mb-2 text-sm font-medium">{entry.date}</div>
                      <div className="mb-2 flex flex-wrap gap-2">
                        {entry.completedBlocks.map((blockKey) => {
                          const block = blocks.find((b) => b.key === blockKey);
                          return (
                            <span key={blockKey} className="rounded-full bg-white px-2 py-1 text-xs dark:bg-slate-700">
                              {block?.label ?? blockKey}
                            </span>
                          );
                        })}
                      </div>
                      <div className="space-y-1 text-sm text-slate-700 dark:text-slate-200">
                        {blocks.map((block) => (
                          <div key={block.key}>
                            <span className="font-medium">{block.label}: </span>
                            {entry.blockNotes?.[block.key] ?? "Sin notas"}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 rounded-xl bg-white p-3 text-sm dark:bg-slate-700">
                        <span className="font-medium">Resumen: </span>
                        {entry.generalNotes || "Sin resumen"}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
