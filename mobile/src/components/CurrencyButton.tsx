import React from "react";
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { currencyName, flagFor } from "../currencies";
import { useLang } from "../i18n";
import { RADIUS, useTheme } from "../theme";
import { Press, Txt } from "../ui";
import { useCurrencyPicker } from "./CurrencyPicker";

/** Compact currency selector that sits inside a field. */
export function CurrencyButton({ code, onPick }: { code: string; onPick: (code: string) => void }) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const { pick } = useCurrencyPicker();
  return (
    <Press
      onPress={() => pick(code, onPick)}
      accessibilityLabel={t("changeCurrency", { name: currencyName(code, lang) })}
      style={[styles.button, { backgroundColor: palette.card }]}
    >
      <Txt>{flagFor(code)}</Txt>
      <Txt v="number">{code}</Txt>
      <Ionicons name="chevron-down" size={15} color={palette.muted} />
    </Press>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 42,
    paddingHorizontal: 11,
    borderRadius: RADIUS.sm,
    marginRight: -9,
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  }
});
