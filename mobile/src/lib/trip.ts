import type { Rates } from "./rates";

export const CATEGORIES = ["food", "transport", "stay", "fun", "shopping", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Trip = { name: string; budget: number; currency: string; start: string; days: number };

export type Expense = {
  id: string;
  amount: number;
  currency: string;
  /** Units of `currency` per euro when logged, so later rate moves don't rewrite the past. */
  perEur: number;
  category: Category;
  note: string;
  day: string;
};

export type TripState = { trip: Trip | null; expenses: Expense[] };

export function isoDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(day: string, delta: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return isoDay(new Date(y, m - 1, d + delta, 12));
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export function expenseIn(e: Expense, currency: string, rates: Rates): number {
  if (e.currency === currency) return e.amount;
  return (e.amount / e.perEur) * (rates[currency] ?? 0);
}

export type TripSummary = {
  spent: number;
  remaining: number;
  phase: "before" | "during" | "after";
  /** 1-based while travelling. */
  dayNumber: number;
  daysUntilStart: number;
  daysLeft: number;
  spentToday: number;
  /** What can still be spent today while keeping every remaining day equal. */
  leftToday: number;
  byCategory: { category: Category; total: number }[];
};

export function summarize(trip: Trip, expenses: Expense[], rates: Rates, today: string): TripSummary {
  const totals = new Map<Category, number>();
  let spent = 0;
  let spentToday = 0;
  for (const e of expenses) {
    const v = expenseIn(e, trip.currency, rates);
    spent += v;
    if (e.day === today) spentToday += v;
    totals.set(e.category, (totals.get(e.category) ?? 0) + v);
  }

  const offset = daysBetween(trip.start, today);
  const phase = offset < 0 ? "before" : offset >= trip.days ? "after" : "during";
  const daysLeft = phase === "before" ? trip.days : phase === "after" ? 0 : trip.days - offset;
  const remaining = trip.budget - spent;

  const spentOutsideShare = phase === "during" ? spentToday : 0;
  const share = daysLeft > 0 ? (remaining + spentOutsideShare) / daysLeft : 0;

  return {
    spent,
    remaining,
    phase,
    dayNumber: offset + 1,
    daysUntilStart: Math.max(0, -offset),
    daysLeft,
    spentToday,
    leftToday: share - spentOutsideShare,
    byCategory: CATEGORIES.filter((c) => totals.has(c)).map((category) => ({
      category,
      total: totals.get(category)!
    }))
  };
}

export function isTripState(x: unknown): x is TripState {
  const s = x as TripState | null;
  return !!s && typeof s === "object" && Array.isArray(s.expenses) && (s.trip === null || typeof s.trip?.budget === "number");
}
