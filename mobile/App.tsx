import React from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { AdBanner } from "./src/ads";
import { CurrencyPickerProvider } from "./src/components/CurrencyPicker";
import { SettingsSheet } from "./src/components/SettingsSheet";
import { useSky } from "./src/components/Sky";
import { TabBar, type TabDef } from "./src/components/TabBar";
import { LangProvider, useLang } from "./src/i18n";
import BudgetScreen from "./src/screens/BudgetScreen";
import ConvertScreen from "./src/screens/ConvertScreen";
import PackScreen from "./src/screens/PackScreen";
import SplitScreen from "./src/screens/SplitScreen";
import { RatesProvider } from "./src/state/rates";
import { TripProvider } from "./src/state/trip";
import { GUTTER, ThemeProvider, useTheme } from "./src/theme";
import { Press, Txt } from "./src/ui";
import { useKeyboardInset } from "./src/ui/keyboard";
import { PortalProvider, PortalRoot, useSheetOpen } from "./src/ui/portal";

type Tab = "convert" | "budget" | "split" | "pack";

const SCREENS: Record<Tab, React.ComponentType<{ active: boolean }>> = {
  convert: React.memo(ConvertScreen),
  budget: React.memo(BudgetScreen),
  split: React.memo(SplitScreen),
  pack: React.memo(PackScreen)
};

export default function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <RatesProvider>
          <TripProvider>
            <PortalProvider>
              <CurrencyPickerProvider>
                <PortalRoot>
                  <Main />
                </PortalRoot>
              </CurrencyPickerProvider>
            </PortalProvider>
          </TripProvider>
        </RatesProvider>
      </LangProvider>
    </ThemeProvider>
  );
}

function Main() {
  const { palette } = useTheme();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const sky = useSky();
  const keyboard = useKeyboardInset();
  const sheetOpen = useSheetOpen();
  const [tab, setTab] = React.useState<Tab>("convert");
  const [visited, setVisited] = React.useState<Tab[]>(["convert"]);
  const [settingsOpen, setSettingsOpen] = React.useState(false);

  const openTab = React.useCallback((next: Tab) => {
    setVisited((prev) => (prev.includes(next) ? prev : [...prev, next]));
    setTab(next);
  }, []);

  React.useEffect(() => {
    if (tab === "convert" || sheetOpen) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      openTab("convert");
      return true;
    });
    return () => back.remove();
  }, [tab, sheetOpen, openTab]);

  const tabs: TabDef<Tab>[] = [
    { key: "convert", label: t("tabConvert"), icon: "swap-horizontal-outline", iconActive: "swap-horizontal" },
    { key: "budget", label: t("tabBudget"), icon: "wallet-outline", iconActive: "wallet" },
    { key: "split", label: t("tabSplit"), icon: "people-outline", iconActive: "people" },
    { key: "pack", label: t("tabPack"), icon: "briefcase-outline", iconActive: "briefcase" }
  ];

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingBottom: sheetOpen ? 0 : keyboard }}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: sky.top }]}>
        <Txt v="title" numberOfLines={1} style={styles.brand}>
          Udhëto Shkurt
        </Txt>
        <Press onPress={() => setSettingsOpen(true)} accessibilityLabel={t("settings")} style={styles.settings}>
          <Ionicons name="options-outline" size={22} color="#FFFFFF" />
        </Press>
      </View>

      <View style={{ flex: 1 }}>
        {tabs.map(({ key }) => {
          if (!visited.includes(key)) return null;
          const TabScreen = SCREENS[key];
          return (
            <View key={key} style={[StyleSheet.absoluteFill, key !== tab && styles.hidden]}>
              <TabScreen active={key === tab} />
            </View>
          );
        })}
      </View>

      <View style={keyboard > 0 && styles.hidden}>
        <TabBar tabs={tabs} active={tab} onChange={openTab} />
      </View>
      <AdBanner hidden={keyboard > 0} />

      <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: GUTTER + 4,
    paddingBottom: 8
  },
  brand: { color: "#FFFFFF", flexShrink: 1 },
  settings: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center"
  },
  hidden: { display: "none" }
});
