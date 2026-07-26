import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_PLANNER,
  DEFAULT_SCHEDULE,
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
      const updatedDay = prev.schedule[day].map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      return {
        ...prev,
        schedule: { ...prev.schedule, [day]: updatedDay },
        stats: updateStatsForDate(prev.stats, dateKey, updatedDay),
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

  const editTask = useCallback((day: string, id: string, time: string, task: string) => {
    setPlanner((prev) => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        [day]: prev.schedule[day].map((t) => (t.id === id ? { ...t, time, task } : t)),
      },
    }));
  }, []);

  const deleteTask = useCallback((day: string, id: string, dateKey?: string) => {
    setPlanner((prev) => {
      const updatedDay = prev.schedule[day].filter((t) => t.id !== id);
      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          [day]: updatedDay,
        },
        stats: updateStatsForDate(prev.stats, dateKey, updatedDay),
      };
    });
  }, []);

  const resetDayTasks = useCallback((day: string, dateKey?: string) => {
    setPlanner((prev) => {
      const updatedDay = prev.schedule[day].map((t) => ({ ...t, done: false }));
      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          [day]: updatedDay,
        },
        stats: updateStatsForDate(prev.stats, dateKey, updatedDay),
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
