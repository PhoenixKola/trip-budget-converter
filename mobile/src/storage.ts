import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export async function getJson(key: string): Promise<unknown> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setJson(key: string, value: unknown): void {
  AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
}

/**
 * useState that survives restarts. Nothing is written until the user changes something,
 * so a slow read can never be overwritten by the initial value.
 */
export function usePersisted<T>(
  key: string,
  initial: T | (() => T),
  isValid: (x: unknown) => x is T
): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = React.useState<T>(initial);
  const [ready, setReady] = React.useState(false);
  const latest = React.useRef(value);
  const touched = React.useRef(false);
  const validate = React.useRef(isValid);

  React.useEffect(() => {
    let alive = true;
    getJson(key).then((saved) => {
      if (!alive) return;
      if (!touched.current && saved !== null && validate.current(saved)) {
        latest.current = saved;
        setValue(saved);
      }
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [key]);

  const update = React.useCallback(
    (next: T | ((prev: T) => T)) => {
      touched.current = true;
      latest.current = typeof next === "function" ? (next as (prev: T) => T)(latest.current) : next;
      setValue(latest.current);
      setJson(key, latest.current);
    },
    [key]
  );

  return [value, update, ready];
}

export const isString = (x: unknown): x is string => typeof x === "string";
export const isStringArray = (x: unknown): x is string[] => Array.isArray(x) && x.every(isString);
