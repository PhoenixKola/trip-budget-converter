import React from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import type { SeriesPoint } from "../lib/rates";
import { useTheme } from "../theme";

const HEIGHT = 150;
const PAD = 10;

/** Line chart that reports the point under the finger. */
export function TrendChart({
  series,
  selected,
  onSelect,
  label
}: {
  series: SeriesPoint[];
  selected: number | null;
  onSelect: (index: number | null) => void;
  label: string;
}) {
  const { palette } = useTheme();
  const [width, setWidth] = React.useState(0);

  const points = React.useMemo(() => {
    const rates = series.map((p) => p.rate);
    const min = Math.min(...rates);
    const span = Math.max(...rates) - min || 1;
    return rates.map((r, i) => ({
      x: PAD + (i / (rates.length - 1)) * (width - PAD * 2),
      y: PAD + (1 - (r - min) / span) * (HEIGHT - PAD * 2)
    }));
  }, [series, width]);

  const live = React.useRef({ width, count: series.length, onSelect });
  live.current = { width, count: series.length, onSelect };

  const pan = React.useRef(
    (() => {
      const pick = (x: number) => {
        const { width: w, count, onSelect: select } = live.current;
        const i = Math.round(((x - PAD) / (w - PAD * 2)) * (count - 1));
        select(Math.max(0, Math.min(count - 1, i)));
      };
      return PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderTerminationRequest: (_, g) => Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: (e) => pick(e.nativeEvent.locationX),
        onPanResponderMove: (e) => pick(e.nativeEvent.locationX),
        onPanResponderRelease: () => live.current.onSelect(null),
        onPanResponderTerminate: () => live.current.onSelect(null)
      });
    })()
  ).current;

  const line = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
  const last = points[points.length - 1];
  const mark = selected !== null ? points[selected] : last;

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ height: HEIGHT }}
      {...pan.panHandlers}
    >
      {width > 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={width} height={HEIGHT}>
            <Defs>
              <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={palette.accent} stopOpacity={0.22} />
                <Stop offset="1" stopColor={palette.accent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={`${line}L${last.x} ${HEIGHT}L${PAD} ${HEIGHT}Z`} fill="url(#area)" />
            {selected !== null ? (
              <Line x1={mark.x} x2={mark.x} y1={0} y2={HEIGHT} stroke={palette.faint} strokeWidth={1} />
            ) : null}
            <Path d={line} stroke={palette.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            <Circle cx={mark.x} cy={mark.y} r={6} fill={palette.accent} stroke={palette.card} strokeWidth={2} />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}
