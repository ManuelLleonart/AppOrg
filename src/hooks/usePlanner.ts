import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_PLANNER,
  DEFAULT_SCHEDULE,
  type CompletedTaskEntry,
  type DailyStat,
  type EnergyLevel,
  type PlannerState,
  type ScheduleItem,
  STORAGE_KEYS,
} from "../lib/types";
import { loadLocal, makeDailyStat, saveLocal, toISODate } from "../lib/utils";

function normalizePlannerState(raw: unknown): PlannerState {
  const base = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    schedule:
      base.schedule && typeof base.schedule === "object"
        ? (base.schedule as Record<string, ScheduleItem[]>)
        : DEFAULT_SCHEDULE,
    fatigue:
      base.fatigue && typeof base.fatigue === "object"
        ? (base.fatigue as Record<string, EnergyLevel | undefined>)
        : {},
    fatigueNotes:
      base.fatigueNotes && typeof base.fatigueNotes === "object"
        ? (base.fatigueNotes as Record<string, string>)
        : {},
    stats:
      base.stats && typeof base.stats === "object"
        ? (base.stats as Record<string, DailyStat>)
        : {},
    completedTasks:
      base.completedTasks && typeof base.completedTasks === "object"
        ? (base.completedTasks as Record<string, CompletedTaskEntry[]>)
        : {},
    lastResetDate: typeof base.lastResetDate === "string" ? base.lastResetDate : "",
  };
}

function updateStatsForDate(
  stats: Record<string, DailyStat>,
  dateKey: string | undefined,
  items: ScheduleItem[]
): Record<string, DailyStat> {
  if (!dateKey) return stats;
  return {
    ...stats,
    [dateKey]: makeDailyStat(items),
  };
}

export function usePlanner() {
  const [planner, setPlanner] = useState<PlannerState>(() => {
    const current = loadLocal<PlannerState | null>(STORAGE_KEYS.planner, null);
    if (current) return normalizePlannerState(current);

    const legacy = normalizePlannerState(
      loadLocal(STORAGE_KEYS.legacyPlanner, DEFAULT_PLANNER)
    );

    // Adopt the new weekly plan while preserving retrospective history.
    return {
      ...legacy,
      schedule: DEFAULT_SCHEDULE,
      lastResetDate: "",
    };
  });

  useEffect(() => {
    saveLocal(STORAGE_KEYS.planner, planner);
  }, [planner]);

  useEffect(() => {
    const today = toISODate(new Date());
    setPlanner((prev) => {
      if (prev.lastResetDate === today) return prev;
      const resetSchedule: Record<string, ScheduleItem[]> = {};
      Object.keys(prev.schedule).forEach((day) => {
        resetSchedule[day] = prev.schedule[day].map((item) => ({ ...item, done: false }));
      });
      return { ...prev, schedule: resetSchedule, lastResetDate: today };
    });
  }, []);

  const toggleTask = useCallback((day: string, id: string, dateKey?: string) => {
    setPlanner((prev) => {
      const task = prev.schedule[day].find((t) => t.id === id);
      if (!task) return prev;
      const updatedDay = prev.schedule[day].map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      const completedForDate = dateKey ? prev.completedTasks[dateKey] ?? [] : [];
      const updatedCompletedForDate = task.done
        ? completedForDate.filter((entry) => entry.taskId !== id)
        : [
            ...completedForDate.filter((entry) => entry.taskId !== id),
            { taskId: id, label: task.task },
          ];
      return {
        ...prev,
        schedule: { ...prev.schedule, [day]: updatedDay },
        stats: updateStatsForDate(prev.stats, dateKey, updatedDay),
        completedTasks: dateKey
          ? { ...prev.completedTasks, [dateKey]: updatedCompletedForDate }
          : prev.completedTasks,
      };
    });
  }, []);

  const addTask = useCallback((day: string, time: string, task: string, dateKey?: string) => {
    setPlanner((prev) => {
      const newItem: ScheduleItem = {
        id: `${day}-${Date.now()}`,
        time,
        task,
        done: false,
      };
      const updatedDay = [...prev.schedule[day], newItem];
      return {
        ...prev,
        schedule: { ...prev.schedule, [day]: updatedDay },
        stats: updateStatsForDate(prev.stats, dateKey, updatedDay),
      };
    });
  }, []);

  const editTask = useCallback((day: string, id: string, time: string, task: string, dateKey?: string) => {
    setPlanner((prev) => {
      const currentTask = prev.schedule[day].find((t) => t.id === id);
      const completedForDate = dateKey ? prev.completedTasks[dateKey] ?? [] : [];
      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          [day]: prev.schedule[day].map((t) => (t.id === id ? { ...t, time, task } : t)),
        },
        completedTasks:
          dateKey && currentTask?.done
            ? {
                ...prev.completedTasks,
                [dateKey]: completedForDate.map((entry) =>
                  entry.taskId === id ? { ...entry, label: task } : entry
                ),
              }
            : prev.completedTasks,
      };
    });
  }, []);

  const deleteTask = useCallback((day: string, id: string, dateKey?: string) => {
    setPlanner((prev) => {
      const updatedDay = prev.schedule[day].filter((t) => t.id !== id);
      const completedForDate = dateKey ? prev.completedTasks[dateKey] ?? [] : [];
      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          [day]: updatedDay,
        },
        stats: updateStatsForDate(prev.stats, dateKey, updatedDay),
        completedTasks: dateKey
          ? {
              ...prev.completedTasks,
              [dateKey]: completedForDate.filter((entry) => entry.taskId !== id),
            }
          : prev.completedTasks,
      };
    });
  }, []);

  const resetDayTasks = useCallback((day: string, dateKey?: string) => {
    setPlanner((prev) => {
      const updatedDay = prev.schedule[day].map((t) => ({ ...t, done: false }));
      const taskIds = new Set(prev.schedule[day].map((task) => task.id));
      const completedForDate = dateKey ? prev.completedTasks[dateKey] ?? [] : [];
      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          [day]: updatedDay,
        },
        stats: updateStatsForDate(prev.stats, dateKey, updatedDay),
        completedTasks: dateKey
          ? {
              ...prev.completedTasks,
              [dateKey]: completedForDate.filter((entry) => !taskIds.has(entry.taskId)),
            }
          : prev.completedTasks,
      };
    });
  }, []);

  const updateFatigue = useCallback((dateKey: string, value: EnergyLevel) => {
    setPlanner((prev) => ({
      ...prev,
      fatigue: { ...prev.fatigue, [dateKey]: value },
    }));
  }, []);

  const updateFatigueNote = useCallback((dateKey: string, value: string) => {
    setPlanner((prev) => ({
      ...prev,
      fatigueNotes: { ...prev.fatigueNotes, [dateKey]: value },
    }));
  }, []);

  return {
    planner,
    toggleTask,
    addTask,
    editTask,
    deleteTask,
    resetDayTasks,
    updateFatigue,
    updateFatigueNote,
  };
}
