import React from "react";
import { Linking, View } from "react-native";
import Constants from "expo-constants";
import { adChoicesRequired, openAdChoices } from "../ads";
import { useLang, type Lang } from "../i18n";
import { formatDay } from "../lib/format";
import { useRates } from "../state/rates";
import { useTheme, type ThemeMode } from "../theme";
import { Button, Segmented, Txt } from "../ui";
import { Sheet } from "../ui/Sheet";

const PRIVACY_URL = "https://github.com/PhoenixKola/trip-budget-converter/blob/main/privacy-policy.md";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Txt v="heading" accessibilityRole="header">
        {title}
      </Txt>
      {children}
    </View>
  );
}

export function SettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { mode, setMode } = useTheme();
  const { lang, setLang, t } = useLang();
  const { fx, refresh, refreshing } = useRates();
  const [result, setResult] = React.useState<"refreshed" | "refreshFailed" | null>(null);
  const [showAdChoices, setShowAdChoices] = React.useState(false);

  React.useEffect(() => {
    if (!visible) return;
    setResult(null);
    adChoicesRequired().then(setShowAdChoices);
  }, [visible]);

  return (
    <Sheet visible={visible} onClose={onClose} title={t("settings")}>
      <Group title={t("language")}>
        <Segmented<Lang>
          options={[
            { value: "sq", label: "Shqip" },
            { value: "en", label: "English" }
          ]}
          value={lang}
          onChange={setLang}
        />
      </Group>

      <Group title={t("appearance")}>
        <Segmented<ThemeMode>
          options={[
            { value: "system", label: t("themeSystem") },
            { value: "light", label: t("themeLight") },
            { value: "dark", label: t("themeDark") }
          ]}
          value={mode}
          onChange={setMode}
        />
      </Group>

      <Group title={t("exchangeRates")}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Txt v="strong" style={{ flex: 1 }}>
            {t("ratesOf", { day: formatDay(fx.date, lang) })}
          </Txt>
          <Button
            label={t(refreshing ? "refreshing" : "refresh")}
            icon="refresh"
            variant="soft"
            disabled={refreshing}
            onPress={async () => setResult((await refresh()) ? "refreshed" : "refreshFailed")}
          />
        </View>
        {result && !refreshing ? (
          <Txt v="small" color={result === "refreshed" ? "success" : "danger"} accessibilityLiveRegion="polite">
            {t(result)}
          </Txt>
        ) : null}
        <Txt v="small" color="muted">
          {t("ratesSource")}
        </Txt>
      </Group>

      <Group title={t("privacy")}>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button
            label={t("privacyPolicy")}
            variant="soft"
            style={{ flex: 1 }}
            onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})}
          />
          {showAdChoices ? (
            <Button label={t("adChoices")} variant="soft" style={{ flex: 1 }} onPress={openAdChoices} />
          ) : null}
        </View>
      </Group>

      <Txt v="small" color="muted" style={{ textAlign: "center" }}>
        Udhëto Shkurt {Constants.expoConfig?.version}
      </Txt>
    </Sheet>
  );
}
