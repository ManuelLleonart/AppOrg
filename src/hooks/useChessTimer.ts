import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_CHESS_BLOCKS,
  STORAGE_KEYS,
  type ChessBlock,
  type ChessSessionEntry,
  type ChessState,
  makeDefaultBlockNotes,
  makeDefaultChessState,
} from "../lib/types";
import { loadLocal, playBeep, saveLocal } from "../lib/utils";

const TRANSITION_SECONDS = 12;

function normalizeChessState(raw: unknown, blocks: ChessBlock[]): ChessState {
  const base = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const defaultNotes = makeDefaultBlockNotes(blocks);
  const blockNotes: Record<string, string> = { ...defaultNotes };
  if (base.blockNotes && typeof base.blockNotes === "object") {
    blocks.forEach((b) => {
      const val = (base.blockNotes as Record<string, unknown>)[b.key];
      if (typeof val === "string") blockNotes[b.key] = val;
    });
  }

  const idx =
    typeof base.currentBlockIndex === "number" &&
    base.currentBlockIndex >= 0 &&
    base.currentBlockIndex < blocks.length
      ? base.currentBlockIndex
      : 0;

  const wasRunning = Boolean(base.isRunning);
  const runEndsAt = typeof base.runEndsAt === "number" ? base.runEndsAt : null;
  const fallbackSeconds = (blocks[idx]?.minutes ?? blocks[0]?.minutes ?? 0) * 60;
  let secondsLeft = typeof base.secondsLeft === "number" ? base.secondsLeft : fallbackSeconds;
  let isRunning = wasRunning;

  if (wasRunning && runEndsAt !== null) {
    const remaining = Math.ceil((runEndsAt - Date.now()) / 1000);
    secondsLeft = Math.max(0, remaining);
    if (secondsLeft === 0) {
      isRunning = false;
    }
  }

  return {
    currentBlockIndex: idx,
    isRunning,
    runEndsAt: isRunning ? runEndsAt : null,
    secondsLeft,
    completedBlocks: Array.isArray(base.completedBlocks) ? (base.completedBlocks as string[]) : [],
    blockNotes,
    notes: typeof base.notes === "string" ? base.notes : "",
    history: Array.isArray(base.history)
      ? (base.history as ChessSessionEntry[]).map((e) => ({
          id: typeof e?.id === "string" ? e.id : crypto.randomUUID(),
          date: typeof e?.date === "string" ? e.date : "",
          completedBlocks: Array.isArray(e?.completedBlocks) ? e.completedBlocks : [],
          blockNotes: e?.blockNotes && typeof e.blockNotes === "object" ? e.blockNotes : {},
          generalNotes: typeof e?.generalNotes === "string" ? e.generalNotes : "",
        }))
      : [],
    focusMode: Boolean(base.focusMode),
    transitionPhase: (base.transitionPhase as ChessState["transitionPhase"]) ?? "idle",
    transitionCountdown:
      typeof base.transitionCountdown === "number" ? base.transitionCountdown : 0,
    transitionFromBlock:
      typeof base.transitionFromBlock === "string" ? base.transitionFromBlock : "",
    started: Boolean(base.started),
  };
}

function normalizeBlocks(raw: unknown): ChessBlock[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CHESS_BLOCKS.map((b) => ({ ...b }));
  }
  return raw.map((b: unknown, i: number) => {
    const defaults = DEFAULT_CHESS_BLOCKS[i] ?? DEFAULT_CHESS_BLOCKS[0];
    const obj = b && typeof b === "object" ? (b as Record<string, unknown>) : {};
    return {
      ...defaults,
      key: typeof obj.key === "string" ? obj.key : defaults.key,
      label:
        typeof obj.label === "string" && obj.label.trim() ? obj.label.trim() : defaults.label,
      minutes:
        typeof obj.minutes === "number" && obj.minutes > 0 ? obj.minutes : defaults.minutes,
    };
  });
}

function blockDurationMs(blocks: ChessBlock[], index: number): number {
  return (blocks[index]?.minutes ?? 0) * 60 * 1000;
}

export function useChessTimer() {
  const [blocks, setBlocks] = useState<ChessBlock[]>(() =>
    normalizeBlocks(loadLocal(STORAGE_KEYS.chessBlocks, null))
  );

  const [chess, setChess] = useState<ChessState>(() =>
    normalizeChessState(loadLocal(STORAGE_KEYS.chess, makeDefaultChessState(blocks)), blocks)
  );

  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  useEffect(() => {
    saveLocal(STORAGE_KEYS.chess, chess);
  }, [chess]);

  useEffect(() => {
    saveLocal(STORAGE_KEYS.chessBlocks, blocks);
  }, [blocks]);

  useEffect(() => {
    if (!chess.isRunning) return;

    const interval = setInterval(() => {
      setChess((prev) => {
        if (!prev.isRunning) return prev;

        const nextSeconds =
          prev.runEndsAt !== null
            ? Math.max(0, Math.ceil((prev.runEndsAt - Date.now()) / 1000))
            : Math.max(0, prev.secondsLeft - 1);

        if (nextSeconds <= 0) {
          const finishedBlock = blocksRef.current[prev.currentBlockIndex];
          const key = finishedBlock?.key ?? "";
          const completedBlocks =
            key && !prev.completedBlocks.includes(key)
              ? [...prev.completedBlocks, key]
              : prev.completedBlocks;
          const isLast = prev.currentBlockIndex >= blocksRef.current.length - 1;
          playBeep();
          return {
            ...prev,
            isRunning: false,
            runEndsAt: null,
            secondsLeft: 0,
            completedBlocks,
            transitionPhase: isLast ? "complete" : "countdown",
            transitionCountdown: isLast ? 0 : TRANSITION_SECONDS,
            transitionFromBlock: finishedBlock?.label ?? "",
          };
        }

        return { ...prev, secondsLeft: nextSeconds };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [chess.isRunning]);

  useEffect(() => {
    if (chess.transitionPhase !== "countdown") return;

    const interval = setInterval(() => {
      setChess((prev) => {
        if (prev.transitionPhase !== "countdown") return prev;
        if (prev.transitionCountdown <= 1) {
          const nextIndex = prev.currentBlockIndex + 1;
          const runEndsAt = Date.now() + blockDurationMs(blocksRef.current, nextIndex);
          return {
            ...prev,
            currentBlockIndex: nextIndex,
            secondsLeft: blocksRef.current[nextIndex].minutes * 60,
            isRunning: true,
            runEndsAt,
            transitionPhase: "idle",
            transitionCountdown: 0,
            transitionFromBlock: "",
          };
        }
        return { ...prev, transitionCountdown: prev.transitionCountdown - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [chess.transitionPhase]);

  const startTraining = useCallback(() => {
    const runEndsAt = Date.now() + blockDurationMs(blocksRef.current, 0);
    setChess((prev) => ({
      ...prev,
      currentBlockIndex: 0,
      isRunning: true,
      runEndsAt,
      secondsLeft: blocksRef.current[0].minutes * 60,
      completedBlocks: [],
      blockNotes: makeDefaultBlockNotes(blocksRef.current),
      notes: "",
      transitionPhase: "idle",
      transitionCountdown: 0,
      transitionFromBlock: "",
      started: true,
    }));
  }, []);

  const togglePause = useCallback(() => {
    setChess((prev) => {
      if (!prev.started) return prev;
      if (prev.isRunning) {
        return {
          ...prev,
          isRunning: false,
          runEndsAt: null,
        };
      }
      return {
        ...prev,
        isRunning: true,
        runEndsAt: Date.now() + prev.secondsLeft * 1000,
      };
    });
  }, []);

  const skipBlock = useCallback(() => {
    setChess((prev) => {
      if (!prev.started) return prev;
      const key = blocksRef.current[prev.currentBlockIndex]?.key ?? "";
      const label = blocksRef.current[prev.currentBlockIndex]?.label ?? "";
      const completedBlocks =
        key && !prev.completedBlocks.includes(key)
          ? [...prev.completedBlocks, key]
          : prev.completedBlocks;
      const isLast = prev.currentBlockIndex >= blocksRef.current.length - 1;
      return {
        ...prev,
        completedBlocks,
        isRunning: false,
        runEndsAt: null,
        transitionPhase: isLast ? "complete" : "countdown",
        transitionCountdown: isLast ? 0 : TRANSITION_SECONDS,
        transitionFromBlock: label,
      };
    });
  }, []);

  const continueNow = useCallback(() => {
    setChess((prev) => {
      if (prev.transitionPhase !== "countdown") return prev;
      const nextIndex = prev.currentBlockIndex + 1;
      return {
        ...prev,
        currentBlockIndex: nextIndex,
        secondsLeft: blocksRef.current[nextIndex].minutes * 60,
        isRunning: true,
        runEndsAt: Date.now() + blockDurationMs(blocksRef.current, nextIndex),
        transitionPhase: "idle",
        transitionCountdown: 0,
        transitionFromBlock: "",
      };
    });
  }, []);

  const pauseTransition = useCallback(() => {
    setChess((prev) => {
      if (prev.transitionPhase !== "countdown") return prev;
      const nextIndex = prev.currentBlockIndex + 1;
      return {
        ...prev,
        currentBlockIndex: nextIndex,
        secondsLeft: blocksRef.current[nextIndex].minutes * 60,
        isRunning: false,
        runEndsAt: null,
        transitionPhase: "idle",
        transitionCountdown: 0,
        transitionFromBlock: "",
      };
    });
  }, []);

  const resetTraining = useCallback(() => {
    setChess((prev) => ({
      ...prev,
      currentBlockIndex: 0,
      isRunning: false,
      runEndsAt: null,
      secondsLeft: blocksRef.current[0].minutes * 60,
      completedBlocks: [],
      blockNotes: makeDefaultBlockNotes(blocksRef.current),
      notes: "",
      transitionPhase: "idle",
      transitionCountdown: 0,
      transitionFromBlock: "",
      started: false,
    }));
  }, []);

  const saveSession = useCallback(() => {
    setChess((prev) => ({
      ...prev,
      history: [
        {
          id: crypto.randomUUID(),
          date: new Date().toLocaleString("es-ES"),
          completedBlocks: prev.completedBlocks,
          blockNotes: prev.blockNotes,
          generalNotes: prev.notes,
        },
        ...prev.history,
      ],
      transitionPhase: "idle",
    }));
  }, []);

  const updateBlockNote = useCallback((key: string, value: string) => {
    setChess((prev) => ({
      ...prev,
      blockNotes: { ...prev.blockNotes, [key]: value },
    }));
  }, []);

  const updateNotes = useCallback((value: string) => {
    setChess((prev) => ({ ...prev, notes: value }));
  }, []);

  const toggleFocusMode = useCallback(() => {
    setChess((prev) => ({ ...prev, focusMode: !prev.focusMode }));
  }, []);

  const saveBlocks = useCallback((updated: ChessBlock[]) => {
    setBlocks(updated);
    setChess((prev) => ({
      ...prev,
      currentBlockIndex: 0,
      isRunning: false,
      runEndsAt: null,
      secondsLeft: updated[0].minutes * 60,
      completedBlocks: [],
      blockNotes: makeDefaultBlockNotes(updated),
      transitionPhase: "idle",
      transitionCountdown: 0,
      transitionFromBlock: "",
      started: false,
    }));
  }, []);

  const resetBlocks = useCallback(() => {
    saveBlocks(DEFAULT_CHESS_BLOCKS.map((b) => ({ ...b })));
  }, [saveBlocks]);

  return {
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
    toggleFocusMode,
    saveBlocks,
    resetBlocks,
  };
}
