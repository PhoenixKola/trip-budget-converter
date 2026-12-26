import React from "react";
import { AppState } from "react-native";
import seed from "../lib/seedRates.json";
import { isFxJson, isHistoryJson, type FxJson, type HistoryJson } from "../lib/rates";
import { getJson, setJson } from "../storage";

const DATA_URL = "https://raw.githubusercontent.com/PhoenixKola/trip-budget-converter/refs/heads/main/data";
const FX_KEY = "fx_v2";
const HISTORY_KEY = "fx_history_v2";
const HISTORY_KEEP = 270; // about a year of working days
const STALE_AFTER_MS = 3 * 3_600_000;
const TIMEOUT_MS = 12_000;

const SEED: FxJson = { base: "EUR", date: seed.date, rates: seed.rates };

async function fetchJson(file: string): Promise<unknown> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${DATA_URL}/${file}?t=${Date.now()}`, { signal: abort.signal });
    if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

type RatesValue = {
  fx: FxJson;
  codes: string[];
  history: HistoryJson | null;
  offline: boolean;
  refreshing: boolean;
  /** Resolves to whether the latest rates arrived. */
  refresh: () => Promise<boolean>;
};

const RatesContext = React.createContext<RatesValue | null>(null);

export function RatesProvider({ children }: { children: React.ReactNode }) {
  const [fx, setFx] = React.useState<FxJson>(SEED);
  const [history, setHistory] = React.useState<HistoryJson | null>(null);
  const [offline, setOffline] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const lastSuccess = React.useRef(0);
  const inFlight = React.useRef<Promise<boolean> | null>(null);

  const refresh = React.useCallback(() => {
    if (inFlight.current) return inFlight.current;

    const run = async () => {
      setRefreshing(true);
      const [fxResult, historyResult] = await Promise.allSettled([fetchJson("fx.json"), fetchJson("history.json")]);

      const fresh = fxResult.status === "fulfilled" && isFxJson(fxResult.value) ? fxResult.value : null;
      if (fresh) {
        lastSuccess.current = Date.now();
        setFx(fresh);
        setJson(FX_KEY, fresh);
      }
      if (historyResult.status === "fulfilled" && isHistoryJson(historyResult.value)) {
        const trimmed: HistoryJson = { base: "EUR", items: historyResult.value.items.slice(-HISTORY_KEEP) };
        setHistory(trimmed);
        setJson(HISTORY_KEY, trimmed);
      }

      setOffline(!fresh);
      setRefreshing(false);
      inFlight.current = null;
      return !!fresh;
    };

    inFlight.current = run();
    return inFlight.current;
  }, []);

  React.useEffect(() => {
    (async () => {
      const [savedFx, savedHistory] = await Promise.all([getJson(FX_KEY), getJson(HISTORY_KEY)]);
      if (isFxJson(savedFx) && savedFx.date >= SEED.date) setFx(savedFx);
      if (isHistoryJson(savedHistory)) setHistory(savedHistory);
      refresh();
    })();

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && Date.now() - lastSuccess.current > STALE_AFTER_MS) refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const value = React.useMemo(
    () => ({ fx, codes: Object.keys(fx.rates).sort(), history, offline, refreshing, refresh }),
    [fx, history, offline, refreshing, refresh]
  );

  return <RatesContext.Provider value={value}>{children}</RatesContext.Provider>;
}

export function useRates(): RatesValue {
  const value = React.useContext(RatesContext);
  if (!value) throw new Error("useRates needs a RatesProvider");
  return value;
}
