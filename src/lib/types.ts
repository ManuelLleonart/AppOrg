export const STORAGE_KEYS = {
  theme: "manuel_theme_v3",
  planner: "manuel_planner_v4",
  legacyPlanner: "manuel_planner_v3",
  chess: "manuel_chess_v4",
  chessBlocks: "manuel_chess_blocks_v2",
} as const;

export const DAY_LABELS: Record<string, string> = {
  lunes: "Lunes",
  martes: "Martes",
  miercoles: "Miércoles",
  jueves: "Jueves",
  viernes: "Viernes",
  sabado: "Sábado",
  domingo: "Domingo",
};

export const DAY_KEYS = Object.keys(DAY_LABELS);

export type EnergyLevel = "alta" | "normal" | "baja";

export interface ScheduleItem {
  id: string;
  time: string;
  task: string;
  done: boolean;
}

export interface DailyStat {
  completed: number;
  total: number;
}

export interface CompletedTaskEntry {
  taskId: string;
  label: string;
}

export interface PlannerState {
  schedule: Record<string, ScheduleItem[]>;
  fatigue: Record<string, EnergyLevel | undefined>;
  fatigueNotes: Record<string, string>;
  stats: Record<string, DailyStat>;
  completedTasks: Record<string, CompletedTaskEntry[]>;
  lastResetDate: string;
}

export const DEFAULT_SCHEDULE: Record<string, ScheduleItem[]> = {
  lunes: [
    { id: "lu-1", time: "08:00–16:00", task: "Trabajo", done: false },
    { id: "lu-2", time: "16:30–18:00", task: "Gimnasio + piscina", done: false },
    { id: "lu-3", time: "18:30–20:00", task: "🇮🇹 Italiano", done: false },
    { id: "lu-4", time: "20:00–22:30", task: "Libre / Leer", done: false },
  ],
  martes: [
    { id: "ma-1", time: "08:00–16:00", task: "Trabajo", done: false },
    { id: "ma-2", time: "16:30–18:00", task: "Gimnasio + piscina", done: false },
    { id: "ma-3", time: "18:30–20:00", task: "🇨🇳 Chino", done: false },
    { id: "ma-4", time: "20:00–22:30", task: "♟️ Ajedrez", done: false },
  ],
  miercoles: [
    { id: "mi-1", time: "08:00–16:00", task: "Trabajo", done: false },
    { id: "mi-2", time: "16:30–18:00", task: "Gimnasio + piscina", done: false },
    { id: "mi-3", time: "18:30–20:00", task: "📚 Leer", done: false },
    { id: "mi-4", time: "20:00–22:30", task: "Libre", done: false },
  ],
  jueves: [
    { id: "ju-1", time: "08:00–16:00", task: "Trabajo", done: false },
    { id: "ju-2", time: "16:30–18:00", task: "Gimnasio + piscina", done: false },
    { id: "ju-3", time: "18:30–20:00", task: "🇮🇹 Italiano", done: false },
    { id: "ju-4", time: "20:00–22:30", task: "Libre / Leer", done: false },
  ],
  viernes: [
    { id: "vi-1", time: "08:00–16:00", task: "Trabajo", done: false },
    { id: "vi-2", time: "16:30–18:00", task: "Gimnasio + piscina", done: false },
    { id: "vi-3", time: "18:30–20:00", task: "🇨🇳 Chino", done: false },
    { id: "vi-4", time: "20:00–22:30", task: "Libre", done: false },
  ],
  sabado: [
    { id: "sa-1", time: "16:30–18:00", task: "Gimnasio + piscina", done: false },
    { id: "sa-2", time: "18:30–20:00", task: "♟️ Ajedrez", done: false },
    { id: "sa-3", time: "20:00–22:30", task: "📚 Leer / Amigos", done: false },
  ],
  domingo: [
    { id: "do-1", time: "18:30–20:00", task: "📚 Leer", done: false },
    { id: "do-2", time: "20:00–22:30", task: "Libre / Preparar semana", done: false },
  ],
};

export const DEFAULT_PLANNER: PlannerState = {
  schedule: DEFAULT_SCHEDULE,
  fatigue: {},
  fatigueNotes: {},
  stats: {},
  completedTasks: {},
  lastResetDate: "",
};

export interface ChessBlock {
  key: string;
  label: string;
  minutes: number;
  light: string;
  dark: string;
}

export const DEFAULT_CHESS_BLOCKS: ChessBlock[] = [
  {
    key: "tecnico",
    label: "Técnico",
    minutes: 25,
    light: "bg-sky-100 border-sky-300 text-sky-900",
    dark: "dark:bg-sky-950 dark:border-sky-700 dark:text-sky-100",
  },
  {
    key: "partida",
    label: "Partida",
    minutes: 40,
    light: "bg-rose-100 border-rose-300 text-rose-900",
    dark: "dark:bg-rose-950 dark:border-rose-700 dark:text-rose-100",
  },
  {
    key: "teoria",
    label: "Teoría",
    minutes: 25,
    light: "bg-violet-100 border-violet-300 text-violet-900",
    dark: "dark:bg-violet-950 dark:border-violet-700 dark:text-violet-100",
  },
];

export type TransitionPhase = "idle" | "countdown" | "complete";

export interface ChessSessionEntry {
  id: string;
  date: string;
  completedBlocks: string[];
  blockNotes: Record<string, string>;
  generalNotes: string;
}

export interface ChessState {
  currentBlockIndex: number;
  isRunning: boolean;
  /** Unix ms timestamp when the current block ends, used to survive tab close */
  runEndsAt: number | null;
  secondsLeft: number;
  completedBlocks: string[];
  blockNotes: Record<string, string>;
  notes: string;
  history: ChessSessionEntry[];
  focusMode: boolean;
  transitionPhase: TransitionPhase;
  transitionCountdown: number;
  transitionFromBlock: string;
  started: boolean;
}

export function makeDefaultBlockNotes(blocks: ChessBlock[]): Record<string, string> {
  const notes: Record<string, string> = {};
  blocks.forEach((b) => {
    notes[b.key] = "";
  });
  return notes;
}

export function makeDefaultChessState(blocks: ChessBlock[]): ChessState {
  return {
    currentBlockIndex: 0,
    isRunning: false,
    runEndsAt: null,
    secondsLeft: (blocks[0]?.minutes ?? 0) * 60,
    completedBlocks: [],
    blockNotes: makeDefaultBlockNotes(blocks),
    notes: "",
    history: [],
    focusMode: false,
    transitionPhase: "idle",
    transitionCountdown: 0,
    transitionFromBlock: "",
    started: false,
  };
}
