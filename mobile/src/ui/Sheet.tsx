import React from "react";
import {
  Animated,
  BackHandler,
  Easing,
  Keyboard,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLang } from "../i18n";
import { RADIUS, useTheme } from "../theme";
import { IconButton, Txt } from "./index";
import { useKeyboardInset } from "./keyboard";
import { Portal } from "./portal";

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Pinned under the scrolling content. */
  footer?: React.ReactNode;
  /** Fills the height and leaves scrolling to the children, for long lists. */
  tall?: boolean;
};

export function Sheet(props: Props) {
  const [mounted, setMounted] = React.useState(props.visible);
  if (props.visible && !mounted) setMounted(true);
  if (!mounted) return null;
  return (
    <Portal>
      <SheetBody {...props} onHidden={() => setMounted(false)} />
    </Portal>
  );
}

function SheetBody({ visible, onClose, title, children, footer, tall, onHidden }: Props & { onHidden: () => void }) {
  const { palette } = useTheme();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const keyboard = useKeyboardInset();
  const bottomGap = keyboard ? 0 : insets.bottom;
  const y = React.useRef(new Animated.Value(height)).current;
  const callbacks = React.useRef({ onClose, onHidden });
  callbacks.current = { onClose, onHidden };

  React.useEffect(() => {
    if (visible) {
      Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 16, bounciness: 3 }).start();
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        callbacks.current.onClose();
        return true;
      });
      return () => back.remove();
    }
    Keyboard.dismiss();
    Animated.timing(y, {
      toValue: height,
      duration: 220,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true
    }).start(() => callbacks.current.onHidden());
  }, [visible, y, height]);

  const drag = React.useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.9) callbacks.current.onClose();
        else Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 3 }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 3 }).start();
      }
    })
  ).current;

  const maxHeight = height - insets.top - 24;

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal pointerEvents={visible ? "auto" : "none"}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: palette.overlay,
            opacity: y.interpolate({ inputRange: [0, height * 0.6], outputRange: [1, 0], extrapolate: "clamp" })
          }
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </Animated.View>

      <View style={[styles.avoid, { paddingBottom: keyboard }]} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.sheet,
            { backgroundColor: palette.card, maxHeight, transform: [{ translateY: y }] },
            tall && { height: maxHeight, flexShrink: 1 }
          ]}
        >
          <View {...drag.panHandlers}>
            <View style={[styles.grabber, { backgroundColor: palette.border }]} />
            <View style={styles.header}>
              <Txt v="title" accessibilityRole="header" style={{ flex: 1 }} numberOfLines={1}>
                {title}
              </Txt>
              <IconButton icon="close" label={t("close")} onPress={onClose} />
            </View>
          </View>

          {tall ? (
            <View style={{ flex: 1 }}>{children}</View>
          ) : (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={{ flexShrink: 1 }}
              contentContainerStyle={[styles.content, { paddingBottom: footer ? 12 : bottomGap + 20 }]}
            >
              {children}
            </ScrollView>
          )}
          {footer ? <View style={[styles.footer, { paddingBottom: bottomGap + 14 }]}>{footer}</View> : null}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  avoid: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    overflow: "hidden",
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    flexShrink: 1
  },
  grabber: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, marginTop: 10 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  content: { paddingHorizontal: 20, paddingTop: 2, gap: 18 },
  footer: { paddingHorizontal: 20, paddingTop: 10, flexDirection: "row", gap: 10 }
});
