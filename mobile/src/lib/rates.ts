export type Rates = Record<string, number>;

export type FxJson = { base: "EUR"; date: string; rates: Rates };

export type HistoryItem = { date: string; rates: Rates; lekPerEUR?: number | null };
export type HistoryJson = { base: "EUR"; items: HistoryItem[] };

export type SeriesPoint = { date: string; rate: number };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isFxJson(x: unknown): x is FxJson {
  const fx = x as FxJson | null;
  return (
    !!fx &&
    typeof fx === "object" &&
    ISO_DATE.test(fx.date) &&
    !!fx.rates &&
    fx.rates.EUR === 1 &&
    Object.keys(fx.rates).length > 5 &&
    Object.values(fx.rates).every((r) => typeof r === "number" && r > 0)
  );
}

export function isHistoryJson(x: unknown): x is HistoryJson {
  const h = x as HistoryJson | null;
  return !!h && Array.isArray(h.items) && h.items.every((i) => ISO_DATE.test(i?.date) && !!i.rates);
}

export function convert(amount: number, from: string, to: string, rates: Rates): number | null {
  if (from === to) return amount;
  const rFrom = rates[from];
  const rTo = rates[to];
  if (!rFrom || !rTo) return null;
  return amount * (rTo / rFrom);
}

function historicalRate(item: HistoryItem, code: string): number | null | undefined {
  if (code === "EUR") return 1;
  // The Lek comes from the Bank of Albania, so history keeps it beside the ECB rates.
  if (code === "ALL") return item.lekPerEUR ?? item.rates.ALL;
  return item.rates[code];
}

/** Rate of 1 `from` in `to` for the `days` calendar days before the newest entry. */
export function seriesFor(history: HistoryJson, from: string, to: string, days: number): SeriesPoint[] | null {
  if (from === to) return null;

  const points: SeriesPoint[] = [];
  for (const item of history.items) {
    const rFrom = historicalRate(item, from);
    const rTo = historicalRate(item, to);
    if (rFrom && rTo) points.push({ date: item.date, rate: rTo / rFrom });
  }
  if (!points.length) return null;

  points.sort((a, b) => a.date.localeCompare(b.date));
  const cutoff = Date.parse(points[points.length - 1].date) - days * 86_400_000;
  const inRange = points.filter((p) => Date.parse(p.date) >= cutoff);
  return inRange.length >= 2 ? inRange : null;
}

export function changePct(series: SeriesPoint[]): number {
  const first = series[0].rate;
  return ((series[series.length - 1].rate - first) / first) * 100;
}

export type HeadMath = { op: "divide" | "multiply" | "same"; by: number };

/** The easiest mental sum that turns a price in `to` back into `from`. `rate` is 1 `from` in `to`. */
export function headMath(rate: number): HeadMath {
  if (rate > 0.97 && rate < 1.03) return { op: "same", by: 1 };
  const twoDigits = (n: number) => Number(n.toPrecision(2));
  return rate > 1 ? { op: "divide", by: twoDigits(rate) } : { op: "multiply", by: twoDigits(1 / rate) };
}

/** Round prices on a 1-2-5 ladder, starting near one unit of home money but never below 1. */
export function priceLadder(rate: number, count = 6): number[] {
  const steps = [1, 2, 5];
  let exp = Math.max(0, Math.floor(Math.log10(rate)));
  let i = 0;
  const at = () => Number((steps[i] * 10 ** exp).toPrecision(1));
  const next = () => {
    i += 1;
    if (i === steps.length) {
      i = 0;
      exp += 1;
    }
  };
  while (at() < rate * 0.9) next();

  const out: number[] = [];
  while (out.length < count) {
    out.push(at());
    next();
  }
  return out;
}
