import React from "react";
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Path } from "react-native-svg";
import { useTheme } from "../theme";
import { useReducedMotion } from "../ui";

type Phase = "dawn" | "day" | "dusk" | "night";

const SKIES: Record<Phase, { top: string; middle: string; low: string }> = {
  dawn: { top: "#34508F", middle: "#A8709F", low: "#F6B79A" },
  day: { top: "#0B57D0", middle: "#4C97F0", low: "#BBDCFB" },
  dusk: { top: "#33296F", middle: "#8C4A93", low: "#F29A78" },
  night: { top: "#0B1838", middle: "#152C5E", low: "#2C4A86" }
};

function phaseAt(hour: number): Phase {
  if (hour < 5 || hour >= 21) return "night";
  if (hour < 8) return "dawn";
  if (hour < 17) return "day";
  return "dusk";
}

export function useSky() {
  const { isDark } = useTheme();
  const [hour, setHour] = React.useState(() => new Date().getHours());
  React.useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const phase = isDark ? "night" : phaseAt(hour);
  return { phase, ...SKIES[phase] };
}

export const SKY_HEIGHT = 440;

const STARS = [
  [0.08, 40, 1.4], [0.2, 96, 1], [0.31, 22, 1.2], [0.44, 70, 0.9], [0.53, 18, 1.5], [0.62, 104, 1.1],
  [0.7, 48, 1], [0.9, 118, 1.3], [0.95, 30, 0.9], [0.03, 150, 1], [0.38, 128, 1.2], [0.97, 190, 1.1]
];

const CLOUD = "M18 44a16 16 0 0 1 2-31.8A24 24 0 0 1 66 10a18 18 0 0 1 30 10 12.5 12.5 0 0 1 2 24Z";

function Drift({
  children,
  top,
  from,
  to,
  duration,
  startAt = 0,
  rise = 0,
  running
}: {
  children: React.ReactNode;
  top: number;
  from: number;
  to: number;
  duration: number;
  startAt?: number;
  rise?: number;
  running: boolean;
}) {
  const p = React.useRef(new Animated.Value(startAt)).current;

  React.useEffect(() => {
    if (!running) return;
    const cycle = Animated.loop(
      Animated.timing(p, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true })
    );
    // The first pass starts mid-way, so the sky is never empty; later passes cover the full width.
    const first = Animated.timing(p, {
      toValue: 1,
      duration: duration * (1 - startAt),
      easing: Easing.linear,
      useNativeDriver: true
    });
    first.start(({ finished }) => {
      if (!finished) return;
      p.setValue(0);
      cycle.start();
    });
    return () => {
      first.stop();
      cycle.stop();
    };
  }, [running, duration, startAt, p]);

  return (
    <Animated.View
      style={{
        position: "absolute",
        top,
        transform: [
          { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, -rise] }) }
        ]
      }}
    >
      {children}
    </Animated.View>
  );
}

/** The view from a window seat: it follows the time of day and sits behind each screen's main card. */
export function Sky({ active }: { active: boolean }) {
  const { palette } = useTheme();
  const { width } = useWindowDimensions();
  const sky = useSky();
  const running = !useReducedMotion() && active;
  const night = sky.phase === "night";

  return (
    <View
      style={styles.sky}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <LinearGradient
        colors={[sky.top, sky.middle, sky.low, palette.bg]}
        locations={[0, 0.4, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.seam, { backgroundColor: palette.bg }]} />

      <Svg width={width} height={SKY_HEIGHT} style={StyleSheet.absoluteFill}>
        {night
          ? STARS.map(([x, y, r]) => <Circle key={x} cx={x * width} cy={y} r={r} fill="#FFFFFF" opacity={0.75} />)
          : null}
        {[25, 20].map((halo) => (
          <Circle key={halo} cx={width * 0.8} cy={27} r={halo} fill="#FFF3CF" opacity={night ? 0.08 : 0.22} />
        ))}
        <Circle cx={width * 0.8} cy={27} r={night ? 12 : 15} fill={night ? "#F4F1E4" : "#FFE9A8"} />
      </Svg>

      <Drift top={4} from={-130} to={width} duration={90_000} startAt={0.3} running={running}>
        <Svg width={104} height={50} viewBox="0 -6 104 50">
          <Path d={CLOUD} fill="#FFFFFF" opacity={night ? 0.08 : 0.3} />
        </Svg>
      </Drift>
      <Drift top={34} from={-80} to={width} duration={64_000} startAt={0.72} running={running}>
        <Svg width={64} height={31} viewBox="0 -6 104 50">
          <Path d={CLOUD} fill="#FFFFFF" opacity={night ? 0.1 : 0.42} />
        </Svg>
      </Drift>
      <Drift top={48} from={-140} to={width + 20} duration={26_000} startAt={0.45} rise={46} running={running}>
        <View style={styles.plane}>
          <LinearGradient
            colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.75)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.trail}
          />
          <Ionicons name="airplane" size={18} color="#FFFFFF" />
        </View>
      </Drift>
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { position: "absolute", top: 0, left: 0, right: 0, height: SKY_HEIGHT, overflow: "hidden" },
  seam: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2 },
  plane: { flexDirection: "row", alignItems: "center", transform: [{ rotate: "-6deg" }] },
  trail: { width: 90, height: 2, borderRadius: 1, marginRight: -1 }
});
