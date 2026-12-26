import React from "react";
import { useColorScheme } from "react-native";
import type { Category } from "./lib/trip";
import { usePersisted } from "./storage";

export type ThemeMode = "system" | "light" | "dark";

export type Palette = {
  bg: string;
  card: string;
  input: string;
  border: string;
  text: string;
  muted: string;
  faint: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  sun: string;
  onSun: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
  passShade: string;
};

const LIGHT: Palette = {
  bg: "#EEF3FA",
  card: "#FFFFFF",
  input: "#F1F5FB",
  border: "#DCE4F0",
  text: "#0B1B38",
  muted: "#52607A",
  faint: "#7A879D",
  accent: "#0B57D0",
  accentSoft: "#E3EDFD",
  onAccent: "#FFFFFF",
  sun: "#FFC629",
  onSun: "#0B1B38",
  success: "#0B7A4B",
  successSoft: "#E0F5EA",
  danger: "#BF2F28",
  dangerSoft: "#FCE8E6",
  overlay: "rgba(5, 14, 33, 0.55)",
  passShade: "rgba(9, 27, 66, 0.14)"
};

const DARK: Palette = {
  bg: "#070E1C",
  card: "#101C31",
  input: "#182742",
  border: "#22344F",
  text: "#F0F4FB",
  muted: "#9DACC6",
  faint: "#7C8CA9",
  accent: "#6FA8FF",
  accentSoft: "#17305A",
  onAccent: "#07152C",
  sun: "#FFC629",
  onSun: "#0B1B38",
  success: "#4CD08E",
  successSoft: "#113527",
  danger: "#FF8A80",
  dangerSoft: "#3A1D20",
  overlay: "rgba(0, 0, 0, 0.65)",
  passShade: "rgba(0, 0, 0, 0.35)"
};

/** Fixed hue per category, checked for colour-blind separation on both card surfaces. */
const CATEGORY_LIGHT: Record<Category, string> = {
  food: "#F47230",
  transport: "#257DE0",
  stay: "#6A4CE2",
  fun: "#F2A600",
  shopping: "#00B894",
  other: "#8A96AB"
};

const CATEGORY_DARK: Record<Category, string> = {
  food: "#E76624",
  transport: "#338CED",
  stay: "#9887EF",
  fun: "#D28E05",
  shopping: "#00A888",
  other: "#71819D"
};

export const FONTS = {
  displayBold: "BarlowCondensed_700Bold",
  display: "BarlowCondensed_600SemiBold",
  bold: "Barlow_700Bold",
  semi: "Barlow_600SemiBold",
  medium: "Barlow_500Medium"
} as const;

export const RADIUS = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;
export const GUTTER = 16;

const isMode = (x: unknown): x is ThemeMode => x === "system" || x === "light" || x === "dark";

type ThemeValue = {
  palette: Palette;
  categoryColors: Record<Category, string>;
  isDark: boolean;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
};

const ThemeContext = React.createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setMode] = usePersisted<ThemeMode>("theme_mode_v1", "system", isMode);
  const isDark = mode === "system" ? system === "dark" : mode === "dark";

  const value = React.useMemo(
    () => ({
      palette: isDark ? DARK : LIGHT,
      categoryColors: isDark ? CATEGORY_DARK : CATEGORY_LIGHT,
      isDark,
      mode,
      setMode
    }),
    [isDark, mode, setMode]
  );

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): ThemeValue {
  const value = React.useContext(ThemeContext);
  if (!value) throw new Error("useTheme needs a ThemeProvider");
  return value;
}
