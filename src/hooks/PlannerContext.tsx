import React, { createContext, useContext } from "react";
import { usePlanner } from "../hooks/usePlanner";

type PlannerContextValue = ReturnType<typeof usePlanner>;

const PlannerContext = createContext<PlannerContextValue | null>(null);

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const planner = usePlanner();
  return <PlannerContext.Provider value={planner}>{children}</PlannerContext.Provider>;
}

export function usePlannerContext(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error("usePlannerContext must be used inside PlannerProvider");
  return ctx;
}
