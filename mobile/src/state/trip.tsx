import React from "react";
import { isTripState, type Expense, type Trip, type TripState } from "../lib/trip";
import { usePersisted } from "../storage";

type TripValue = TripState & {
  ready: boolean;
  saveTrip: (trip: Trip) => void;
  deleteTrip: () => void;
  saveExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
};

const TripContext = React.createContext<TripValue | null>(null);
const EMPTY: TripState = { trip: null, expenses: [] };

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function TripProvider({ children }: { children: React.ReactNode }) {
  const [state, setState, ready] = usePersisted<TripState>("trip_budget_v1", EMPTY, isTripState);

  const value = React.useMemo<TripValue>(
    () => ({
      ...state,
      ready,
      saveTrip: (trip) => setState((s) => ({ ...s, trip })),
      deleteTrip: () => setState(EMPTY),
      saveExpense: (expense) =>
        setState((s) => ({
          ...s,
          expenses: s.expenses.some((e) => e.id === expense.id)
            ? s.expenses.map((e) => (e.id === expense.id ? expense : e))
            : [expense, ...s.expenses]
        })),
      deleteExpense: (id) => setState((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) }))
    }),
    [state, ready, setState]
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip(): TripValue {
  const value = React.useContext(TripContext);
  if (!value) throw new Error("useTrip needs a TripProvider");
  return value;
}
