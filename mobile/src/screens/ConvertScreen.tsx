import React from "react";
import { Animated, Share, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Pass } from "../components/Pass";
import { RollingMoney } from "../components/RollingMoney";
import { Screen } from "../components/Screen";
import { TrendChart } from "../components/TrendChart";
import { useCurrencyPicker } from "../components/CurrencyPicker";
import { currencyName, flagFor } from "../currencies";
import { useLang } from "../i18n";
import { formatDay, formatMoney, formatNumber, formatPct, formatRate } from "../lib/format";
import { parseAmount } from "../lib/number";
import { changePct, convert, headMath, priceLadder, seriesFor } from "../lib/rates";
import { useRates } from "../state/rates";
import { usePersisted } from "../storage";
import { FONTS, RADIUS, useTheme } from "../theme";
import { Card, Chip, IconButton, Press, SectionTitle, Segmented, Txt } from "../ui";

type Pair = { from: string; to: string; amount: string };

const isPair = (x: unknown): x is Pair => {
  const p = x as Pair | null;
  return !!p && [p.from, p.to, p.amount].every((v) => typeof v === "string");
};

const QUICK_AMOUNTS = ["10", "20", "50", "100", "500"];
const ELSEWHERE = ["EUR", "ALL", "USD", "GBP", "CHF", "TRY"];
const RANGES = { "1M": 31, "3M": 92, "6M": 183, "1Y": 366 } as const;
type Range = keyof typeof RANGES;

export default function ConvertScreen({ active }: { active: boolean }) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const { fx, history, offline, refresh } = useRates();
  const { pick, favorites } = useCurrencyPicker();
  const [{ from, to, amount }, setPair] = usePersisted<Pair>(
    "convert_v1",
    { from: "EUR", to: "ALL", amount: "100" },
    isPair
  );
  const [pulling, setPulling] = React.useState(false);

  const value = parseAmount(amount, lang) ?? 0;
  const result = convert(value, from, to, fx.rates);
  const rate = convert(1, from, to, fx.rates);
  const day = formatDay(fx.date, lang);

  const swap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setPair((p) => ({ ...p, from: p.to, to: p.from }));
  };

  // Choosing the currency already on the other side means the person wants them swapped.
  const setSide = (side: "from" | "to", code: string) =>
    setPair((p) => {
      const other = side === "from" ? "to" : "from";
      return code === p[other] ? { ...p, from: p.to, to: p.from } : { ...p, [side]: code };
    });

  const elsewhere = (favorites.length ? favorites : ELSEWHERE)
    .filter((c) => c !== from && c !== to && fx.rates[c])
    .slice(0, 6);

  return (
    <Screen
      active={active}
      refreshing={pulling}
      onRefresh={async () => {
        setPulling(true);
        await refresh();
        setPulling(false);
      }}
    >
      <Pass
        stub={
          <Stub
            rateLine={rate !== null ? `${formatMoney(1, from, lang)} = ${formatRate(rate, to, lang)}` : "–"}
            dateLine={offline ? `${t("offline")} · ${t("ratesOf", { day })}` : t("ratesOf", { day })}
            offline={offline}
            text={result !== null ? formatMoney(result, to, lang) : null}
            shareText={
              result !== null ? `${formatMoney(value, from, lang)} = ${formatMoney(result, to, lang)} (${day})` : null
            }
          />
        }
      >
        <View style={styles.route}>
          <Place label={t("from")} code={from} onPress={() => pick(from, (c) => setSide("from", c))} />
          <SwapButton onPress={swap} />
          <Place label={t("to")} code={to} right onPress={() => pick(to, (c) => setSide("to", c))} />
        </View>

        <View style={[styles.amountBox, { backgroundColor: palette.input }]}>
          <Txt v="small" color="muted">
            {t("youHave")}
          </Txt>
          <TextInput
            value={amount}
            onChangeText={(next) => setPair((p) => ({ ...p, amount: next }))}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={palette.faint}
            selectionColor={palette.accent}
            selectTextOnFocus
            maxLength={14}
            maxFontSizeMultiplier={1.2}
            accessibilityLabel={t("amountIn", { code: from })}
            style={[styles.amount, { color: palette.text }]}
          />
          <Txt v="number" color="muted">
            {from}
          </Txt>
        </View>

        <View style={styles.quick}>
          {QUICK_AMOUNTS.map((q) => (
            <Chip
              key={q}
              label={q}
              active={amount === q}
              onPress={() => setPair((p) => ({ ...p, amount: q }))}
              style={styles.quickChip}
            />
          ))}
        </View>

        <Txt v="small" color="muted">
          {t("youGet")}
        </Txt>
        {result !== null ? (
          <RollingMoney value={result} code={to} color="accent" />
        ) : (
          <Txt style={{ marginVertical: 14 }}>{t("noRate")}</Txt>
        )}
      </Pass>

      {rate !== null && from !== to ? <PriceGuide from={from} to={to} rate={rate} /> : null}
      <Trend key={`${from}${to}`} series={(days) => (history ? seriesFor(history, from, to, days) : null)} to={to} from={from} />

      {elsewhere.length && value > 0 ? (
        <Card>
          <SectionTitle title={t("elsewhere", { amount: formatMoney(value, from, lang) })} />
          {elsewhere.map((code) => (
            <Press
              key={code}
              onPress={() => setSide("to", code)}
              accessibilityLabel={`${currencyName(code, lang)}, ${formatMoney(convert(value, from, code, fx.rates) ?? 0, code, lang)}`}
              style={styles.elsewhereRow}
            >
              <Txt style={styles.flag}>{flagFor(code)}</Txt>
              <Txt color="muted" numberOfLines={1} style={{ flex: 1 }}>
                {currencyName(code, lang)}
              </Txt>
              <Txt v="number">{formatMoney(convert(value, from, code, fx.rates) ?? 0, code, lang)}</Txt>
            </Press>
          ))}
          {!favorites.length ? (
            <Txt v="small" color="muted" style={{ marginTop: 8 }}>
              {t("elsewhereHint")}
            </Txt>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}

function Place({ label, code, right, onPress }: { label: string; code: string; right?: boolean; onPress: () => void }) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const name = currencyName(code, lang);
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={`${label}: ${name}. ${t("changeCurrency", { name })}`}
      style={[styles.place, right && { alignItems: "flex-end" }]}
    >
      <Txt v="small" color="muted">
        {label}
      </Txt>
      <View style={styles.codeRow}>
        <Txt v="code" maxFontSizeMultiplier={1.1}>
          {code}
        </Txt>
        <Ionicons name="chevron-down" size={17} color={palette.muted} />
      </View>
      <Txt v="small" color="muted" numberOfLines={1}>
        {flagFor(code)} {name}
      </Txt>
    </Press>
  );
}

function SwapButton({ onPress }: { onPress: () => void }) {
  const { palette } = useTheme();
  const { t } = useLang();
  const turns = React.useRef(0);
  const spin = React.useRef(new Animated.Value(0)).current;
  const roomy = useWindowDimensions().width >= 360;
  const dash = roomy && <View style={[styles.dash, { borderColor: palette.border }]} />;

  return (
    <View style={styles.swapWrap}>
      {dash}
      <Press
        haptic={false}
        accessibilityLabel={t("swap")}
        onPress={() => {
          turns.current += 1;
          Animated.spring(spin, { toValue: turns.current, useNativeDriver: true, speed: 14, bounciness: 9 }).start();
          onPress();
        }}
        style={[styles.swap, { backgroundColor: palette.sun }]}
      >
        <Animated.View
          style={{
            transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }]
          }}
        >
          <Ionicons name="swap-horizontal" size={24} color={palette.onSun} />
        </Animated.View>
      </Press>
      {dash}
    </View>
  );
}

function Stub({
  rateLine,
  dateLine,
  offline,
  text,
  shareText
}: {
  rateLine: string;
  dateLine: string;
  offline: boolean;
  text: string | null;
  shareText: string | null;
}) {
  const { t } = useLang();
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <View style={styles.stub}>
      <View style={{ flex: 1 }}>
        <Txt v="number" numberOfLines={1} adjustsFontSizeToFit>
          {rateLine}
        </Txt>
        <Txt v="small" color={offline ? "danger" : "muted"} accessibilityLiveRegion="polite">
          {copied ? t("copied") : dateLine}
        </Txt>
      </View>
      {text !== null && shareText !== null ? (
        <>
          <IconButton
            icon={copied ? "checkmark" : "copy-outline"}
            label={t("copy")}
            color={copied ? "success" : "text"}
            onPress={async () => {
              await Clipboard.setStringAsync(text);
              setCopied(true);
            }}
          />
          <IconButton
            icon="share-social-outline"
            label={t("share")}
            onPress={() => {
              Share.share({ message: shareText }).catch(() => {});
            }}
          />
        </>
      ) : null}
    </View>
  );
}

function PriceGuide({ from, to, rate }: { from: string; to: string; rate: number }) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const narrow = useWindowDimensions().width < 360;
  const math = headMath(rate);
  const mathKey = { divide: "headMathDivide", multiply: "headMathMultiply", same: "headMathSame" } as const;

  return (
    <Card>
      <SectionTitle title={t("priceGuide")} />
      <View style={[styles.tip, { backgroundColor: palette.accentSoft }]}>
        <Ionicons name="bulb-outline" size={20} color={palette.accent} />
        <Txt style={{ flex: 1 }}>
          {t(mathKey[math.op], { from, to, n: formatNumber(math.by, lang) })}
        </Txt>
      </View>
      <View style={styles.ladder}>
        {priceLadder(rate).map((price) => (
          <View key={price} style={[styles.rung, narrow && { flexBasis: "100%" }, { borderBottomColor: palette.border }]}>
            <Txt v="number" color="muted" numberOfLines={1}>
              {formatMoney(price, to, lang)}
            </Txt>
            <Txt v="number" numberOfLines={1}>
              {formatMoney(price / rate, from, lang)}
            </Txt>
          </View>
        ))}
      </View>
    </Card>
  );
}

function Trend({
  series: seriesOf,
  from,
  to
}: {
  series: (days: number) => ReturnType<typeof seriesFor>;
  from: string;
  to: string;
}) {
  const { lang, t } = useLang();
  const [range, setRange] = React.useState<Range>("3M");
  const [selected, setSelected] = React.useState<number | null>(null);
  const series = seriesOf(RANGES[range]);

  if (from === to) return null;
  if (!series) {
    return (
      <Card>
        <SectionTitle title={t("trend")} />
        <Txt color="muted">{t("noHistory")}</Txt>
      </Card>
    );
  }

  const rates = series.map((p) => p.rate);
  const point = series[selected ?? series.length - 1] ?? series[series.length - 1];
  const change = formatPct(changePct(series), lang);
  const stats = [
    { label: t("low"), value: Math.min(...rates) },
    { label: t("average"), value: rates.reduce((a, b) => a + b, 0) / rates.length },
    { label: t("high"), value: Math.max(...rates) }
  ].map((s) => ({ ...s, text: formatRate(s.value, to, lang) }));

  return (
    <Card>
      <SectionTitle
        title={t("trend")}
        right={
          <Segmented<Range>
            compact
            options={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: t(`range${r}`) }))}
            value={range}
            onChange={(r) => {
              setSelected(null);
              setRange(r);
            }}
          />
        }
      />
      <View style={styles.trendHead}>
        <Txt v="title">{formatRate(point.rate, to, lang)}</Txt>
        <Txt v="small" color="muted">
          {selected === null ? `${change} · ${t(`range${range}`)}` : formatDay(point.date, lang)}
        </Txt>
      </View>
      <TrendChart
        series={series}
        selected={selected !== null && selected < series.length ? selected : null}
        onSelect={setSelected}
        label={`${from} ${to}, ${change}. ${stats.map((s) => `${s.label} ${s.text}`).join(", ")}`}
      />
      <View style={styles.axis}>
        <Txt v="small" color="muted">
          {formatDay(series[0].date, lang)}
        </Txt>
        <Txt v="small" color="muted">
          {formatDay(series[series.length - 1].date, lang)}
        </Txt>
      </View>
      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={{ flex: 1 }}>
            <Txt v="small" color="muted">
              {s.label}
            </Txt>
            <Txt v="number" numberOfLines={1} adjustsFontSizeToFit>
              {s.text}
            </Txt>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  route: { flexDirection: "row", alignItems: "center" },
  place: { flex: 1, minWidth: 0 },
  codeRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  swapWrap: { flexDirection: "row", alignItems: "center", gap: 6, marginHorizontal: 6 },
  dash: { width: 14, borderTopWidth: 2, borderStyle: "dashed" },
  swap: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },

  amountBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    marginTop: 18
  },
  amount: {
    flex: 1,
    minWidth: 0,
    textAlign: "right",
    fontFamily: FONTS.displayBold,
    fontSize: 36,
    paddingVertical: 8
  },
  quick: { flexDirection: "row", gap: 6, marginTop: 8, marginBottom: 16 },
  quickChip: { flex: 1, paddingHorizontal: 4, minHeight: 40 },

  stub: { flexDirection: "row", alignItems: "center", gap: 8 },

  tip: { flexDirection: "row", alignItems: "center", gap: 10, padding: 13, borderRadius: RADIUS.md },
  ladder: { flexDirection: "row", flexWrap: "wrap", columnGap: 24, marginTop: 6 },
  rung: {
    flexGrow: 1,
    flexBasis: "40%",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth
  },

  trendHead: { flexDirection: "row", alignItems: "baseline", gap: 10, marginBottom: 6 },
  axis: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  stats: { flexDirection: "row", gap: 12, marginTop: 14 },

  elsewhereRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  flag: { fontSize: 22, lineHeight: 28 }
});
