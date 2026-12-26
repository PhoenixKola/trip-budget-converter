import type { Lang } from "./i18n";

const NAMES: Record<string, [en: string, sq: string]> = {
  EUR: ["Euro", "Euro"],
  ALL: ["Albanian Lek", "Leku shqiptar"],
  USD: ["US Dollar", "Dollari amerikan"],
  GBP: ["British Pound", "Paundi britanik"],
  CHF: ["Swiss Franc", "Franga zvicerane"],
  JPY: ["Japanese Yen", "Jeni japonez"],
  AUD: ["Australian Dollar", "Dollari australian"],
  CAD: ["Canadian Dollar", "Dollari kanadez"],
  SEK: ["Swedish Krona", "Korona suedeze"],
  NOK: ["Norwegian Krone", "Korona norvegjeze"],
  DKK: ["Danish Krone", "Korona daneze"],
  PLN: ["Polish Złoty", "Zllota polake"],
  CZK: ["Czech Koruna", "Korona çeke"],
  HUF: ["Hungarian Forint", "Forinta hungareze"],
  RON: ["Romanian Leu", "Leu rumun"],
  TRY: ["Turkish Lira", "Lira turke"],
  CNY: ["Chinese Yuan", "Juani kinez"],
  HKD: ["Hong Kong Dollar", "Dollari i Hong Kongut"],
  INR: ["Indian Rupee", "Rupia indiane"],
  KRW: ["South Korean Won", "Uoni koreano-jugor"],
  MXN: ["Mexican Peso", "Pesoja meksikane"],
  NZD: ["New Zealand Dollar", "Dollari i Zelandës së Re"],
  SGD: ["Singapore Dollar", "Dollari i Singaporit"],
  THB: ["Thai Baht", "Bahti tajlandez"],
  ZAR: ["South African Rand", "Randi i Afrikës së Jugut"],
  ILS: ["Israeli Shekel", "Shekeli izraelit"],
  BRL: ["Brazilian Real", "Reali brazilian"],
  IDR: ["Indonesian Rupiah", "Rupia indoneziane"],
  PHP: ["Philippine Peso", "Pesoja filipinase"],
  MYR: ["Malaysian Ringgit", "Ringiti malajzian"],
  ISK: ["Icelandic Króna", "Korona islandeze"]
};

// Travellers search by destination, so euro countries need to lead to EUR.
const COUNTRIES: Record<string, string> = {
  EUR: "italy itali greece greqi germany gjermani france franc spain spanj austria austri kosovo kosov montenegro mal i zi croatia kroaci netherlands holland belgium belgjik portugal portugali ireland irland finland finland slovenia slloveni slovakia sllovaki malta malt cyprus qipro bulgaria bullgari",
  ALL: "albania shqiperi tirana",
  USD: "usa america amerik shba",
  GBP: "england angli uk britain britani scotland skoci london",
  CHF: "switzerland zvicer",
  TRY: "turkey turqi istanbul stamboll"
};

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").toLowerCase();

export function currencyName(code: string, lang: Lang): string {
  return NAMES[code]?.[lang === "sq" ? 1 : 0] ?? code;
}

export function searchCurrencies(codes: string[], query: string): string[] {
  const q = plain(query.trim());
  const haystack = (c: string) => plain(`${c} ${NAMES[c]?.join(" ") ?? ""} ${COUNTRIES[c] ?? ""}`);
  return codes
    .filter((c) => haystack(c).includes(q))
    .sort((a, b) => Number(plain(b).startsWith(q)) - Number(plain(a).startsWith(q)));
}

export function flagFor(code: string): string {
  return String.fromCodePoint(...[...code.slice(0, 2)].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

const REGIONS: { en: string; sq: string; codes: string[] }[] = [
  { en: "Balkans and nearby", sq: "Ballkani dhe rreth tij", codes: ["ALL", "EUR", "TRY", "RON", "HUF"] },
  { en: "Europe", sq: "Evropa", codes: ["GBP", "CHF", "SEK", "NOK", "DKK", "PLN", "CZK", "ISK"] },
  { en: "Americas", sq: "Amerikat", codes: ["USD", "CAD", "MXN", "BRL"] },
  {
    en: "Asia and Pacific",
    sq: "Azia dhe Paqësori",
    codes: ["JPY", "CNY", "HKD", "INR", "KRW", "SGD", "THB", "IDR", "PHP", "MYR", "AUD", "NZD"]
  },
  { en: "Middle East and Africa", sq: "Lindja e Mesme dhe Afrika", codes: ["ILS", "ZAR"] }
];

export function groupByRegion(codes: string[], lang: Lang): { label: string; codes: string[] }[] {
  const known = new Set(REGIONS.flatMap((r) => r.codes));
  const groups = REGIONS.map((r) => ({ label: r[lang], codes: r.codes.filter((c) => codes.includes(c)) }));
  groups.push({ label: lang === "sq" ? "Të tjera" : "Other", codes: codes.filter((c) => !known.has(c)) });
  return groups.filter((g) => g.codes.length);
}
