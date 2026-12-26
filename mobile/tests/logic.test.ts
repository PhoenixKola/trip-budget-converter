import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { formatMoney, formatPct, formatRate } from "../src/lib/format.ts";
import { amountToInput, parseAmount } from "../src/lib/number.ts";
import { changePct, convert, headMath, isFxJson, isHistoryJson, priceLadder, seriesFor } from "../src/lib/rates.ts";
import { roundStep, splitBill } from "../src/lib/split.ts";
import { addDays, daysBetween, expenseIn, summarize, type Expense, type Trip } from "../src/lib/trip.ts";

const load = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");

test("parseAmount reads both separator styles", () => {
  const cases: [string, "en" | "sq", number | null][] = [
    ["100", "en", 100],
    ["12.5", "en", 12.5],
    ["12,5", "sq", 12.5],
    ["12,5", "en", 12.5],
    ["1,000", "en", 1000],
    ["1.000", "sq", 1000],
    ["1.000", "en", 1],
    ["0.125", "sq", 0.125],
    ["1,234.56", "en", 1234.56],
    ["1.234,56", "sq", 1234.56],
    ["1.234.567", "sq", 1234567],
    ["1 200", "sq", 1200],
    ["5.", "en", 5],
    [".5", "en", 0.5],
    ["", "en", null],
    [".", "en", null],
    ["-5", "en", null],
    ["1e9", "en", null],
    ["9999999999999999", "en", null]
  ];
  for (const [input, lang, want] of cases) assert.equal(parseAmount(input, lang), want, `${lang} "${input}"`);
});

test("convert crosses through the euro and rejects unknown codes", () => {
  const rates = { EUR: 1, USD: 2, ALL: 100 };
  assert.equal(convert(10, "USD", "ALL", rates), 500);
  assert.equal(convert(10, "USD", "XXX", rates), null);
  assert.equal(convert(10, "XXX", "XXX", rates), 10);
});

test("published data and the bundled seed are valid, and include the Lek", () => {
  for (const p of ["../../data/fx.json", "../src/lib/seedRates.json"]) {
    const fx = load(p);
    assert.ok(isFxJson(fx), p);
    assert.ok(fx.rates.ALL > 0, p);
  }
  const history = load("../../data/history.json");
  assert.ok(isHistoryJson(history));
  assert.ok(seriesFor(history, "EUR", "ALL", 90)!.length > 40);
});

test("isFxJson rejects broken payloads", () => {
  assert.equal(isFxJson(null), false);
  assert.equal(isFxJson({ date: "2026-01-01", rates: {} }), false);
  assert.equal(isFxJson({ rates: { EUR: 1 } }), false);
});

test("seriesFor filters by calendar days, not entry count", () => {
  const item = (date: string, usd: number) => ({ date, rates: { USD: usd }, lekPerEUR: null });
  const h = { base: "EUR" as const, items: [item("2026-03-31", 1.2), item("2026-01-01", 1), item("2026-03-20", 1.1)] };
  assert.deepEqual(seriesFor(h, "EUR", "USD", 30)!.map((p) => p.date), ["2026-03-20", "2026-03-31"]);
  assert.equal(seriesFor(h, "EUR", "ALL", 30), null);
  assert.ok(Math.abs(changePct(seriesFor(h, "EUR", "USD", 365)!) - 20) < 1e-9);
});

test("headMath and priceLadder", () => {
  assert.deepEqual(headMath(89.52), { op: "divide", by: 90 });
  assert.deepEqual(headMath(0.01117), { op: "multiply", by: 90 });
  assert.equal(headMath(1.01).op, "same");
  assert.deepEqual(priceLadder(89.52), [100, 200, 500, 1000, 2000, 5000]);
  assert.deepEqual(priceLadder(1), [1, 2, 5, 10, 20, 50]);
  assert.deepEqual(priceLadder(1.07, 3), [1, 2, 5]);
  assert.deepEqual(priceLadder(0.0112, 3), [1, 2, 5]);
});

test("money formatting", () => {
  assert.equal(formatMoney(12.5, "EUR", "en"), "€12.50");
  assert.equal(formatMoney(12, "EUR", "en"), "€12");
  assert.equal(formatMoney(11.999, "EUR", "en"), "€12");
  assert.equal(formatMoney(-3.2, "USD", "en"), "-$3.20");
  assert.equal(formatMoney(8952.4, "ALL", "en"), "8,952 Lek");
  assert.equal(plain(formatMoney(18952.4, "ALL", "sq")), "18 952 Lek");
  assert.equal(formatRate(0.01117, "EUR", "en"), "€0.01117");
  assert.equal(formatPct(-1.24, "en"), "−1.2%");
});

test("trip days survive month ends and daylight saving", () => {
  assert.equal(addDays("2026-03-28", 2), "2026-03-30");
  assert.equal(addDays("2026-01-01", -1), "2025-12-31");
  assert.equal(daysBetween("2026-03-28", "2026-03-30"), 2);
});

const trip: Trip = { name: "Rome", budget: 700, currency: "EUR", start: "2026-05-01", days: 7 };
const spend = (amount: number, day: string, extra: Partial<Expense> = {}): Expense => ({
  id: `${day}${amount}`, amount, currency: "EUR", perEur: 1, category: "food", note: "", day, ...extra
});

test("summarize shares what is left over the remaining days", () => {
  const s = summarize(trip, [spend(100, "2026-05-01"), spend(40, "2026-05-02")], { EUR: 1 }, "2026-05-02");
  assert.equal(s.phase, "during");
  assert.equal(s.dayNumber, 2);
  assert.equal(s.daysLeft, 6);
  assert.equal(s.remaining, 560);
  assert.equal(s.leftToday, 60);
});

test("summarize before, after and over budget", () => {
  const before = summarize(trip, [spend(70, "2026-04-20")], { EUR: 1 }, "2026-04-20");
  assert.equal(before.phase, "before");
  assert.equal(before.daysUntilStart, 11);
  assert.equal(before.leftToday, 90);
  assert.equal(summarize(trip, [], { EUR: 1 }, "2026-05-08").phase, "after");
  assert.ok(summarize(trip, [spend(800, "2026-05-01")], { EUR: 1 }, "2026-05-01").leftToday < 0);
});

test("an expense keeps the rate it was logged at", () => {
  const e = spend(1000, "2026-05-01", { currency: "ALL", perEur: 100 });
  assert.equal(expenseIn(e, "EUR", { EUR: 1, ALL: 50 }), 10);
  assert.equal(expenseIn(e, "ALL", { EUR: 1, ALL: 50 }), 1000);
});

test("split rounds up without ever losing money", () => {
  assert.ok(Math.abs(splitBill(100, 10, 4, false).perPerson - 27.5) < 1e-9);
  const r = splitBill(100, 10, 4, true);
  assert.equal(r.perPerson, 28);
  assert.ok(Math.abs(r.roundedExtra - 2) < 1e-9);
  assert.equal(splitBill(100, 0, 4, true).perPerson, 25);
  assert.equal(roundStep(1240), 50);
  assert.equal(roundStep(7), 1);
});

test("stored amounts survive a round trip through the edit form", () => {
  for (const lang of ["en", "sq"] as const) {
    for (const n of [1.125, 24.5, 1000, 1234.567, 0.5]) assert.equal(parseAmount(amountToInput(n, lang), lang), n);
  }
});
