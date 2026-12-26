import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { GUTTER, useTheme } from "../theme";
import { Sky } from "./Sky";

export function Screen({
  active,
  children,
  onRefresh,
  refreshing = false
}: {
  active: boolean;
  children: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const { palette } = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[palette.accent]}
            progressBackgroundColor={palette.card}
            tintColor="#FFFFFF"
          />
        ) : undefined
      }
    >
      <Sky active={active} />
      <View style={styles.content}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: GUTTER,
    paddingTop: 64,
    paddingBottom: 28,
    gap: 14,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center"
  }
});
