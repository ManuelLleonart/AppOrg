import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Check,
  X,
  Flame,
  CalendarDays,
} from "lucide-react";
import { DAY_LABELS, DAY_KEYS, type EnergyLevel, type ScheduleItem } from "../lib/types";
import { usePlannerContext } from "../hooks/PlannerContext";
import {
  dateForDayInSameWeek,
  dayKeyFromDate,
  energyColor,
  getCalendarDays,
  monthLabel,
  todayKey,
  toISODate,
} from "../lib/utils";

interface EditingTask {
  id: string;
  time: string;
  task: string;
}

interface AddingTask {
  time: string;
  task: string;
}

export function PlannerTab() {
  const {
    planner,
    toggleTask,
    addTask,
    editTask,
    deleteTask,
    resetDayTasks,
    updateFatigue,
    updateFatigueNote,
  } = usePlannerContext();

  const [selectedDay, setSelectedDay] = useState(todayKey());
  const [selectedDate, setSelectedDate] = useState(toISODate(new Date()));
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [editingTask, setEditingTask] = useState<EditingTask | null>(null);
  const [addingTask, setAddingTask] = useState<AddingTask | null>(null);

  const calendarCells = getCalendarDays(calendarMonth);
  const weekdays = ["L", "M", "X", "J", "V", "S", "D"];
  const selectedDateObj = new Date(`${selectedDate}T12:00:00`);
  const selectedDateLabel = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(selectedDateObj);

  const energyProductivity = useMemo(() => {
    const buckets = {
      alta: { completed: 0, total: 0, days: 0 },
      normal: { completed: 0, total: 0, days: 0 },
      baja: { completed: 0, total: 0, days: 0 },
    };

    Object.entries(planner.stats ?? {}).forEach(([date, stat]) => {
      const energy = planner.fatigue?.[date] as keyof typeof buckets | undefined;
      if (!energy || !(energy in buckets)) return;
      buckets[energy].completed += stat.completed ?? 0;
      buckets[energy].total += stat.total ?? 0;
      buckets[energy].days += 1;
    });

    return Object.entries(buckets).map(([energy, values]) => ({
      energy,
      days: values.days,
      pct: values.total > 0 ? Math.round((values.completed / values.total) * 100) : null,
    }));
  }, [planner.stats, planner.fatigue]);

  const streak = useMemo(() => {
    let count = 0;
    const today = toISODate(new Date());
    const d = new Date();
    for (let i = 0; i < 365; i++) {
      const iso = toISODate(d);
      if (iso > today) {
        d.setDate(d.getDate() - 1);
        continue;
      }
      const stat = planner.stats?.[iso];
      if (stat && stat.completed > 0) {
        count++;
      } else if (iso !== today) {
        break;
      }
      d.setDate(d.getDate() - 1);
    }
    return count;
  }, [planner.stats]);

  const dayItems: ScheduleItem[] = planner.schedule[selectedDay] ?? [];
  const completedToday = dayItems.filter((item) => item.done).length;
  const completionPct = dayItems.length > 0 ? Math.round((completedToday / dayItems.length) * 100) : 0;

  const recentStats = useMemo(
    () =>
      Object.entries(planner.stats ?? {})
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, 7),
    [planner.stats]
  );

  const recentTaskCounts = useMemo(() => {
    const end = toISODate(new Date());
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 6);
    const start = toISODate(startDate);
    const counts = new Map<string, number>();

    Object.entries(planner.completedTasks ?? {}).forEach(([date, entries]) => {
      if (date < start || date > end) return;
      entries.forEach(({ label }) => counts.set(label, (counts.get(label) ?? 0) + 1));
    });

    return [...counts.entries()].sort(([labelA, countA], [labelB, countB]) =>
      countB === countA ? labelA.localeCompare(labelB, "es") : countB - countA
    );
  }, [planner.completedTasks]);

  const handleDayChange = (day: string) => {
    setSelectedDay(day);
    setSelectedDate((prev) => dateForDayInSameWeek(prev, day));
  };

  const commitAdd = () => {
    if (!addingTask || !addingTask.task.trim()) {
      setAddingTask(null);
      return;
    }
    addTask(selectedDay, addingTask.time.trim() || "—", addingTask.task.trim(), selectedDate);
    setAddingTask(null);
  };

  const commitEdit = () => {
    if (!editingTask || !editingTask.task.trim()) {
      setEditingTask(null);
      return;
    }
    editTask(
      selectedDay,
      editingTask.id,
      editingTask.time.trim() || "—",
      editingTask.task.trim(),
      selectedDate
    );
    setEditingTask(null);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[220px_1fr_430px]">
      <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
        <CardHeader>
          <CardTitle>Semana</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {DAY_KEYS.map((day) => {
            const items = planner.schedule[day] ?? [];
            const done = items.filter((i) => i.done).length;
            return (
              <Button
                key={day}
                onClick={() => handleDayChange(day)}
                variant={selectedDay === day ? "default" : "outline"}
                className="w-full justify-between"
              >
                <span>{DAY_LABELS[day]}</span>
                {items.length > 0 && <span className="text-xs opacity-60">{done}/{items.length}</span>}
              </Button>
            );
          })}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
          <CardHeader className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>{DAY_LABELS[selectedDay]}</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{selectedDateLabel}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => resetDayTasks(selectedDay, selectedDate)}
                  title="Reiniciar día"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setAddingTask({ time: "", task: "" })}>
                  <Plus className="mr-1 h-3.5 w-3.5" /> Añadir
                </Button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Progreso
                </div>
                <div className="mt-2 text-2xl font-semibold">{completionPct}%</div>
                <div className="mt-3">
                  <Progress value={completionPct} />
                </div>
              </div>
              <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Completadas
                </div>
                <div className="mt-2 text-2xl font-semibold">
                  {completedToday}/{dayItems.length}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Registro
                </div>
                <div className="mt-2 flex items-center gap-2 text-sm font-medium">
                  <CalendarDays className="h-4 w-4" />
                  {selectedDate}
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-2">
            {dayItems.map((item) =>
              editingTask?.id === item.id ? (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800"
                >
                  <Input
                    value={editingTask.time}
                    onChange={(e) => setEditingTask({ ...editingTask, time: e.target.value })}
                    placeholder="Hora"
                    className="w-28 shrink-0 border-slate-200 bg-white text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                  <Input
                    value={editingTask.task}
                    onChange={(e) => setEditingTask({ ...editingTask, task: e.target.value })}
                    placeholder="Tarea"
                    className="flex-1 border-slate-200 bg-white text-sm dark:border-slate-700 dark:bg-slate-900"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitEdit();
                      if (e.key === "Escape") setEditingTask(null);
                    }}
                    autoFocus
                  />
                  <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={commitEdit}>
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => setEditingTask(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <div
                  key={item.id}
                  className="group flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3 dark:bg-slate-800"
                >
                  <Checkbox
                    checked={item.done}
                    onCheckedChange={() => toggleTask(selectedDay, item.id, selectedDate)}
                  />
                  <div className="min-w-[110px] shrink-0 text-sm text-slate-500 dark:text-slate-400">
                    {item.time}
                  </div>
                  <div
                    className={`flex-1 text-sm ${
                      item.done ? "line-through text-slate-400" : "text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    {item.task}
                  </div>
                  <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => setEditingTask({ id: item.id, time: item.time, task: item.task })}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-rose-500 hover:text-rose-600"
                      onClick={() => deleteTask(selectedDay, item.id, selectedDate)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )
            )}

            {addingTask !== null && (
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
                <Input
                  value={addingTask.time}
                  onChange={(e) => setAddingTask({ ...addingTask, time: e.target.value })}
                  placeholder="Hora"
                  className="w-28 shrink-0 border-slate-200 bg-white text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <Input
                  value={addingTask.task}
                  onChange={(e) => setAddingTask({ ...addingTask, task: e.target.value })}
                  placeholder="Nueva tarea"
                  className="flex-1 border-slate-200 bg-white text-sm dark:border-slate-700 dark:bg-slate-900"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitAdd();
                    if (e.key === "Escape") setAddingTask(null);
                  }}
                  autoFocus
                />
                <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={commitAdd}>
                  <Check className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={() => setAddingTask(null)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            {dayItems.length === 0 && addingTask === null && (
              <div className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-400 dark:bg-slate-800">
                Sin tareas. Pulsa Añadir para crear la primera.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="capitalize">Registro · {selectedDateLabel}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="mb-3 text-sm font-medium">Energía del día</p>
              <div className="grid grid-cols-3 gap-2">
                {(["baja", "normal", "alta"] as EnergyLevel[]).map((opt) => (
                  <Button
                    key={opt}
                    type="button"
                    variant={planner.fatigue[selectedDate] === opt ? "default" : "outline"}
                    onClick={() => updateFatigue(selectedDate, opt)}
                    className="w-full capitalize"
                  >
                    {opt}
                  </Button>
                ))}
              </div>
            </div>
            <Textarea
              placeholder="Nota opcional: cómo fue el día, si estabas saturado, con energía…"
              value={planner.fatigueNotes?.[selectedDate] ?? ""}
              onChange={(e) => updateFatigueNote(selectedDate, e.target.value)}
              className="min-h-[110px] border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              El día y la fecha ahora quedan sincronizados al navegar.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 bg-white shadow-sm dark:bg-slate-900">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Retrospectiva</CardTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCalendarMonth((p) => new Date(p.getFullYear(), p.getMonth() - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="min-w-[150px] text-center text-sm font-medium capitalize">
                {monthLabel(calendarMonth)}
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCalendarMonth((p) => new Date(p.getFullYear(), p.getMonth() + 1, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
            {weekdays.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((date, idx) => {
              if (!date) return <div key={`empty-${idx}`} className="h-10 rounded-lg sm:h-12" />;
              const iso = toISODate(date);
              const energy = planner.fatigue?.[iso];
              const note = planner.fatigueNotes?.[iso];
              const stat = planner.stats?.[iso];
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(iso);
                    setSelectedDay(dayKeyFromDate(date));
                  }}
                  className={`h-10 rounded-lg border p-1 text-left text-xs sm:h-12 ${
                    energyColor(energy)
                  } ${selectedDate === iso ? "ring-2 ring-slate-900 dark:ring-white" : ""}`}
                  title={note || energy || "Sin registro"}
                >
                  <div className="font-semibold leading-tight">{date.getDate()}</div>
                  {stat && <div className="mt-0.5 truncate text-[9px] opacity-80">{stat.completed}/{stat.total}</div>}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg border border-emerald-300 bg-emerald-200 px-2 py-1.5 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100">
              Alta
            </div>
            <div className="rounded-lg border border-amber-300 bg-amber-200 px-2 py-1.5 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
              Normal
            </div>
            <div className="rounded-lg border border-rose-300 bg-rose-200 px-2 py-1.5 text-rose-900 dark:border-rose-700 dark:bg-rose-950 dark:text-rose-100">
              Baja
            </div>
          </div>

          <div className="rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Flame className="h-3.5 w-3.5" /> Racha actual
            </div>
            <div className="mt-1 text-2xl font-bold">
              {streak}{" "}
              <span className="text-sm font-normal text-slate-500">{streak === 1 ? "día" : "días"}</span>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium">Últimos 7 días</p>
            <ScrollArea className="h-[120px]">
              <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {recentStats.map(([date, s]) => (
                  <div
                    key={date}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 dark:bg-slate-800"
                  >
                    <span>{date}</span>
                    <span className="font-medium">{s.completed}/{s.total}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Tareas cumplidas · últimos 7 días</p>
            {recentTaskCounts.length === 0 ? (
              <div className="rounded-xl bg-slate-100 px-3 py-3 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                Aún no has completado tareas durante este periodo.
              </div>
            ) : (
              <ScrollArea className="h-[150px]">
                <div className="space-y-1.5 pr-3">
                  {recentTaskCounts.map(([label, count]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span className="truncate pr-3">{label}</span>
                      <span className="shrink-0 font-semibold">
                        {count} {count === 1 ? "vez" : "veces"}
                      </span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Energía vs productividad</p>
            {energyProductivity.map((row) => (
              <div
                key={row.energy}
                className="rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <div className="flex items-center justify-between">
                  <span className="capitalize">{row.energy}</span>
                  <span>{row.days} {row.days === 1 ? "día" : "días"}</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-slate-600 transition-all duration-500 dark:bg-slate-300"
                    style={{ width: row.pct !== null ? `${row.pct}%` : "0%" }}
                  />
                </div>
                <div className="mt-1 text-right font-medium">
                  {row.pct === null ? "Sin datos" : `${row.pct}%`}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
