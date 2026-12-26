import React from "react";
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { FONTS, RADIUS, useTheme, type Palette } from "../theme";

export type IconName = React.ComponentProps<typeof Ionicons>["name"];

export const tick = () => {
  Haptics.selectionAsync().catch(() => {});
};

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

const TEXT = StyleSheet.create({
  figure: { fontFamily: FONTS.displayBold, fontSize: 60, lineHeight: 66 },
  code: { fontFamily: FONTS.displayBold, fontSize: 46, lineHeight: 50 },
  title: { fontFamily: FONTS.displayBold, fontSize: 26, lineHeight: 31 },
  heading: { fontFamily: FONTS.display, fontSize: 21, lineHeight: 26 },
  number: { fontFamily: FONTS.display, fontSize: 20, lineHeight: 25 },
  strong: { fontFamily: FONTS.semi, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: FONTS.medium, fontSize: 15, lineHeight: 21 },
  small: { fontFamily: FONTS.medium, fontSize: 13, lineHeight: 18 }
});

export function Txt({
  v = "body",
  color = "text",
  style,
  ...rest
}: TextProps & { v?: keyof typeof TEXT; color?: keyof Palette }) {
  const { palette } = useTheme();
  return <Text maxFontSizeMultiplier={1.35} {...rest} style={[TEXT[v], { color: palette[color] }, style]} />;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Pressable that gives slightly under the finger. */
export function Press({
  style,
  onPress,
  haptic = true,
  disabled,
  accessibilityRole = "button",
  ...rest
}: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle>; haptic?: boolean }) {
  const scale = React.useRef(new Animated.Value(1)).current;
  const to = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 40, bounciness: toValue === 1 ? 8 : 0 }).start();

  return (
    <AnimatedPressable
      accessibilityRole={accessibilityRole}
      disabled={disabled}
      {...rest}
      onPressIn={() => to(0.96)}
      onPressOut={() => to(1)}
      onPress={(e) => {
        if (haptic) tick();
        onPress?.(e);
      }}
      style={[style, { transform: [{ scale }] }, disabled ? { opacity: 0.45 } : null]}
    />
  );
}

export function Card({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { palette, isDark } = useTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: palette.card, borderColor: isDark ? palette.border : palette.card }, style]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <Txt v="heading" accessibilityRole="header" style={{ flexShrink: 1 }}>
        {title}
      </Txt>
      {right}
    </View>
  );
}

type ButtonVariant = "primary" | "sun" | "soft" | "danger";

export function Button({
  label,
  icon,
  onPress,
  variant = "primary",
  disabled,
  style
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useTheme();
  const [bg, fg] = {
    primary: [palette.accent, palette.onAccent],
    sun: [palette.sun, palette.onSun],
    soft: [palette.accentSoft, palette.accent],
    danger: [palette.dangerSoft, palette.danger]
  }[variant];

  return (
    <Press onPress={onPress} disabled={disabled} style={[styles.button, { backgroundColor: bg }, style]}>
      {icon ? <Ionicons name={icon} size={19} color={fg} /> : null}
      <Txt v="strong" numberOfLines={1} style={{ color: fg, flexShrink: 1 }}>
        {label}
      </Txt>
    </Press>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color = "text",
  bg = "input",
  size = 44
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: keyof Palette;
  bg?: keyof Palette | "none";
  size?: number;
}) {
  const { palette } = useTheme();
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      style={[
        styles.iconButton,
        { width: size, height: size, backgroundColor: bg === "none" ? "transparent" : palette[bg] }
      ]}
    >
      <Ionicons name={icon} size={20} color={palette[color]} />
    </Press>
  );
}

export function Chip({
  label,
  leading,
  active = false,
  onPress,
  style
}: {
  label: string;
  leading?: React.ReactNode;
  active?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useTheme();
  return (
    <Press
      onPress={onPress}
      accessibilityState={{ selected: active }}
      style={[styles.chip, { backgroundColor: active ? palette.accent : palette.input }, style]}
    >
      {leading}
      <Txt v="strong" color={active ? "onAccent" : "text"} numberOfLines={1}>
        {label}
      </Txt>
    </Press>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  compact
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  compact?: boolean;
}) {
  const { palette, isDark } = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: palette.input }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Press
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityState={{ selected: active }}
            hitSlop={{ top: 6, bottom: 6 }}
            style={[
              styles.segment,
              compact ? styles.segmentCompact : { flex: 1 },
              active && { backgroundColor: isDark ? palette.border : palette.card }
            ]}
          >
            <Txt v={compact ? "small" : "strong"} color={active ? "text" : "muted"} numberOfLines={1}>
              {o.label}
            </Txt>
          </Press>
        );
      })}
    </View>
  );
}

export function Field({
  label,
  big,
  leading,
  trailing,
  style,
  ...input
}: TextInputProps & {
  label: string;
  big?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useTheme();
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={style}>
      <Txt v="small" color="muted" style={{ marginBottom: 6 }}>
        {label}
      </Txt>
      <View
        style={[styles.field, { backgroundColor: palette.input, borderColor: focused ? palette.accent : palette.input }]}
      >
        {leading}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={palette.faint}
          selectionColor={palette.accent}
          maxFontSizeMultiplier={1.35}
          {...input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[styles.input, big && styles.inputBig, { color: palette.text }]}
        />
        {trailing}
      </View>
    </View>
  );
}

export function Stepper({
  label,
  value,
  onStep,
  canLess = true,
  canMore = true,
  lessLabel,
  moreLabel,
  style
}: {
  label: string;
  value: string;
  onStep: (delta: 1 | -1) => void;
  canLess?: boolean;
  canMore?: boolean;
  lessLabel?: string;
  moreLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useTheme();
  const button = (delta: 1 | -1, enabled: boolean) => (
    <Press
      onPress={() => onStep(delta)}
      disabled={!enabled}
      accessibilityLabel={(delta === 1 ? moreLabel : lessLabel) ?? `${label} ${delta === 1 ? "+1" : "−1"}`}
      style={[styles.step, { backgroundColor: palette.card }]}
    >
      <Ionicons name={delta === 1 ? "add" : "remove"} size={20} color={palette.accent} />
    </Press>
  );

  return (
    <View style={style}>
      <Txt v="small" color="muted" style={{ marginBottom: 6 }}>
        {label}
      </Txt>
      <View style={[styles.field, styles.stepper, { backgroundColor: palette.input, borderColor: palette.input }]}>
        {button(-1, canLess)}
        <Txt v="number" numberOfLines={1} adjustsFontSizeToFit accessibilityLiveRegion="polite" style={styles.stepValue}>
          {value}
        </Txt>
        {button(1, canMore)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, padding: 18, borderWidth: 1 },
  sectionTitle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
    minHeight: 32
  },
  button: {
    minHeight: 50,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  iconButton: { borderRadius: RADIUS.pill, alignItems: "center", justifyContent: "center" },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7
  },
  segmented: { flexDirection: "row", borderRadius: RADIUS.md, padding: 4, gap: 2 },
  segment: { minHeight: 40, borderRadius: RADIUS.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  segmentCompact: { minHeight: 32, minWidth: 40 },
  field: {
    minHeight: 54,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  input: { flex: 1, minWidth: 0, paddingVertical: 8, fontFamily: FONTS.semi, fontSize: 16 },
  inputBig: { fontFamily: FONTS.displayBold, fontSize: 32, paddingVertical: 6 },
  stepper: { paddingHorizontal: 5 },
  step: { width: 42, height: 42, borderRadius: RADIUS.sm, alignItems: "center", justifyContent: "center" },
  stepValue: { flex: 1, textAlign: "center" }
});
