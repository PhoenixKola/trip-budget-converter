export type SplitResult = { total: number; perPerson: number; roundedExtra: number };

const NICE = [1, 5, 10, 50, 100, 500, 1000, 5000];

/** Rounding step that adds at most a few percent, e.g. 1 for €27.40 and 50 for 1 240 Lek. */
export function roundStep(perPerson: number): number {
  let step = 1;
  for (const n of NICE) if (n <= perPerson / 20) step = n;
  return step;
}

export function splitBill(bill: number, tipPct: number, people: number, roundUp: boolean): SplitResult {
  const total = bill * (1 + tipPct / 100);
  const exact = total / people;
  if (!roundUp) return { total, perPerson: exact, roundedExtra: 0 };
  const step = roundStep(exact);
  const perPerson = Math.ceil(exact / step - 1e-9) * step;
  return { total, perPerson, roundedExtra: perPerson * people - total };
}
