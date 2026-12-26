import React from "react";
import type { TextProps } from "react-native";
import { useLang } from "../i18n";
import { formatMoney } from "../lib/format";
import { Txt, useReducedMotion } from "../ui";

const DURATION = 280;

/** A headline amount that rolls to its new value. */
export function RollingMoney({
  value,
  code,
  color,
  ...rest
}: { value: number; code: string; color?: React.ComponentProps<typeof Txt>["color"] } & TextProps) {
  const { lang } = useLang();
  const reduced = useReducedMotion();
  const [shown, setShown] = React.useState(value);
  const current = React.useRef(value);

  React.useEffect(() => {
    const start = current.current;
    if (reduced || start === value) {
      current.current = value;
      setShown(value);
      return;
    }
    const startedAt = Date.now();
    let frame = 0;
    const step = () => {
      const p = Math.min(1, (Date.now() - startedAt) / DURATION);
      current.current = p === 1 ? value : start + (value - start) * (1 - (1 - p) ** 3);
      setShown(current.current);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, code, reduced]);

  return (
    <Txt
      v="figure"
      color={color}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.4}
      accessibilityLabel={formatMoney(value, code, lang)}
      {...rest}
    >
      {formatMoney(shown, code, lang)}
    </Txt>
  );
}
