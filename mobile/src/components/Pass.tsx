import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Line, Path } from "react-native-svg";
import { useTheme } from "../theme";

const R = 24;
const NOTCH = 11;

function ticket(w: number, h: number, y: number): string {
  return [
    `M${R} 0H${w - R}A${R} ${R} 0 0 1 ${w} ${R}`,
    `V${y - NOTCH}A${NOTCH} ${NOTCH} 0 0 0 ${w} ${y + NOTCH}`,
    `V${h - R}A${R} ${R} 0 0 1 ${w - R} ${h}`,
    `H${R}A${R} ${R} 0 0 1 0 ${h - R}`,
    `V${y + NOTCH}A${NOTCH} ${NOTCH} 0 0 0 0 ${y - NOTCH}`,
    `V${R}A${R} ${R} 0 0 1 ${R} 0Z`
  ].join("");
}

/** Lower edge only, so the shade never shows through the notches. */
function bottomEdge(w: number, h: number): string {
  return `M0 ${h - R}H${w}A${R} ${R} 0 0 1 ${w - R} ${h}H${R}A${R} ${R} 0 0 1 0 ${h - R}Z`;
}

/** A boarding pass: main part, perforation, and a tear-off stub. */
export function Pass({ children, stub }: { children: React.ReactNode; stub: React.ReactNode }) {
  const { palette } = useTheme();
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [tear, setTear] = React.useState(0);
  const ready = size.w > 0 && tear > 0;
  const shape = ready ? ticket(size.w, size.h, tear) : "";

  return (
    <View
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={!ready && { backgroundColor: palette.card, borderRadius: R }}
    >
      {ready ? (
        <Svg width={size.w} height={size.h + 10} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path d={bottomEdge(size.w, size.h + 7)} fill={palette.passShade} />
          <Path d={shape} fill={palette.card} />
          <Line
            x1={NOTCH + 10}
            x2={size.w - NOTCH - 10}
            y1={tear}
            y2={tear}
            stroke={palette.border}
            strokeWidth={2}
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
        </Svg>
      ) : null}
      <View style={styles.main} onLayout={(e) => setTear(e.nativeEvent.layout.height)}>
        {children}
      </View>
      <View style={styles.stub}>{stub}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  main: { padding: 20, paddingBottom: 18 },
  stub: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 }
});
