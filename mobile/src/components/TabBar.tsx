import React from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme";
import { Press, Txt, type IconName } from "../ui";

export type TabDef<T extends string> = { key: T; label: string; icon: IconName; iconActive: IconName };

export function TabBar<T extends string>({
  tabs,
  active,
  onChange
}: {
  tabs: TabDef<T>[];
  active: T;
  onChange: (key: T) => void;
}) {
  const { palette } = useTheme();
  const [width, setWidth] = React.useState(0);
  const slot = width / tabs.length;
  const index = tabs.findIndex((t) => t.key === active);
  const x = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (slot) Animated.spring(x, { toValue: index * slot, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
  }, [index, slot, x]);

  return (
    <View style={[styles.bar, { backgroundColor: palette.card, borderTopColor: palette.border }]}>
      <View style={styles.row} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="tablist">
        {slot > 0 ? (
          <Animated.View style={[styles.slot, { width: slot, transform: [{ translateX: x }] }]}>
            <View style={[styles.pill, { backgroundColor: palette.accentSoft }]} />
          </Animated.View>
        ) : null}
        {tabs.map((tab) => {
          const on = tab.key === active;
          return (
            <Press
              key={tab.key}
              onPress={() => onChange(tab.key)}
              haptic={!on}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={styles.tab}
            >
              <View style={styles.icon}>
                <Ionicons name={on ? tab.iconActive : tab.icon} size={21} color={on ? palette.accent : palette.muted} />
              </View>
              <Txt v="small" color={on ? "accent" : "muted"} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                {tab.label}
              </Txt>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, alignItems: "center" },
  row: { flexDirection: "row", width: "100%", maxWidth: 640, paddingVertical: 7 },
  slot: { position: "absolute", top: 7, left: 0, alignItems: "center" },
  pill: { width: 58, height: 30, borderRadius: 15 },
  tab: { flex: 1, alignItems: "center", gap: 2 },
  icon: { height: 30, justifyContent: "center" }
});
