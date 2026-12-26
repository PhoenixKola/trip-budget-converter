import type { Lang } from "../i18n";

const PREFIX: Record<string, string> = {
  EUR: "€",
  USD: "$",
  GBP: "£",
  JPY: "¥",
  CAD: "CA$",
  AUD: "A$",
  NZD: "NZ$",
  HKD: "HK$",
  SGD: "S$",
  MXN: "MX$",
  BRL: "R$",
  CNY: "CN¥",
  INR: "₹",
  KRW: "₩",
  ILS: "₪",
  TRY: "₺",
  PHP: "₱",
  THB: "฿"
};

// Coins below one unit are not used in daily life for these.
const WHOLE_UNITS = new Set(["ALL", "JPY", "KRW", "IDR", "HUF", "ISK"]);

const formatters = new Map<string, Intl.NumberFormat>();

export function formatNumber(n: number, lang: Lang, min = 0, max = 2): string {
  const key = `${lang}:${min}:${max}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(lang === "sq" ? "sq-AL" : "en-GB", {
      minimumFractionDigits: min,
      maximumFractionDigits: max
    });
    formatters.set(key, f);
  }
  return f.format(n);
}

function withUnit(num: string, code: string): string {
  const symbol = PREFIX[code];
  if (symbol) return num.startsWith("-") ? `-${symbol}${num.slice(1)}` : `${symbol}${num}`;
  return `${num} ${code === "ALL" ? "Lek" : code}`;
}

export function formatMoney(amount: number, code: string, lang: Lang): string {
  const abs = Math.abs(amount);
  let min = 0;
  let max = 2;
  if (abs > 0 && abs < 0.1) max = 4;
  else if (WHOLE_UNITS.has(code)) max = abs >= 100 ? 0 : 2;
  else if (Math.round(abs * 100) % 100 !== 0) min = 2;
  return withUnit(formatNumber(amount, lang, min, max), code);
}

/** Exchange rates need more precision than prices. */
export function formatRate(rate: number, code: string, lang: Lang): string {
  const max = rate >= 10 ? 2 : rate >= 1 ? 4 : Math.min(8, 3 - Math.floor(Math.log10(rate)));
  return withUnit(formatNumber(rate, lang, 0, max), code);
}

const MONTHS: Record<Lang, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  sq: ["jan", "shk", "mar", "pri", "maj", "qer", "kor", "gus", "sht", "tet", "nën", "dhj"]
};

export function formatDay(isoDate: string, lang: Lang): string {
  const [, month, day] = isoDate.split("-").map(Number);
  return `${day} ${MONTHS[lang][month - 1]}`;
}

export function formatPct(pct: number, lang: Lang): string {
  const n = formatNumber(Math.abs(pct), lang, 1, 1);
  return `${pct < 0 ? "−" : "+"}${n}%`;
}
