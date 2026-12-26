import type { Lang } from "../i18n";

const MAX_AMOUNT = 1e12;

/**
 * Parses what a person typed as money. The last separator is the decimal one, unless
 * it is the language's grouping character followed by exactly three digits.
 */
export function parseAmount(input: string, lang: Lang): number | null {
  const s = input.replace(/[\s\u00a0\u202f']/g, "");
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;

  const separators = s.match(/[.,]/g) ?? [];
  const last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
  let decimalAt = last;

  if (separators.length > 1 && new Set(separators).size === 1) {
    decimalAt = -1;
  } else if (separators.length === 1) {
    const grouping = lang === "sq" ? "." : ",";
    const head = s.slice(0, last);
    const looksGrouped = s[last] === grouping && s.length - last === 4 && /^[1-9]\d{0,2}$/.test(head);
    if (looksGrouped) decimalAt = -1;
  }

  const digits = (part: string) => part.replace(/[.,]/g, "");
  const n =
    decimalAt === -1
      ? Number(digits(s))
      : Number(`${digits(s.slice(0, decimalAt)) || "0"}.${digits(s.slice(decimalAt + 1)) || "0"}`);

  return Number.isFinite(n) && n <= MAX_AMOUNT ? n : null;
}

/** Writes a stored amount so that parseAmount reads the same number back. */
export function amountToInput(n: number, lang: Lang): string {
  return lang === "sq" ? String(n).replace(".", ",") : String(n);
}
