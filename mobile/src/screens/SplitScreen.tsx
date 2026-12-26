import React from "react";
import { Share, StyleSheet, Switch, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CurrencyButton } from "../components/CurrencyButton";
import { useCurrencyPicker } from "../components/CurrencyPicker";
import { Pass } from "../components/Pass";
import { RollingMoney } from "../components/RollingMoney";
import { Screen } from "../components/Screen";
import { currencyName, flagFor } from "../currencies";
import { useLang } from "../i18n";
import { formatMoney } from "../lib/format";
import { parseAmount } from "../lib/number";
import { convert } from "../lib/rates";
import { splitBill } from "../lib/split";
import { isoDay } from "../lib/trip";
import { useRates } from "../state/rates";
import { newId, useTrip } from "../state/trip";
import { usePersisted } from "../storage";
import { useTheme } from "../theme";
import { Button, Card, Chip, Field, IconButton, Press, Stepper, Txt } from "../ui";

type Bill = { bill: string; tip: string; people: number; billIn: string; payIn: string; roundUp: boolean };

const isBill = (x: unknown): x is Bill => {
  const b = x as Bill | null;
  return (
    !!b &&
    [b.bill, b.tip, b.billIn, b.payIn].every((v) => typeof v === "string") &&
    Number.isInteger(b.people) &&
    b.people >= 1 &&
    typeof b.roundUp === "boolean"
  );
};

const TIPS = ["0", "5", "10", "15", "20"];
const MAX_PEOPLE = 50;
const MAX_TIP = 100;
const MAX_FIGURES = 10;

export default function SplitScreen({ active }: { active: boolean }) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const { fx } = useRates();
  const { pick } = useCurrencyPicker();
  const { trip, saveExpense } = useTrip();
  const [state, setState] = usePersisted<Bill>(
    "split_v1",
    { bill: "100", tip: "0", people: 2, billIn: "EUR", payIn: "ALL", roundUp: false },
    isBill
  );
  const [added, setAdded] = React.useState(false);
  const { bill, tip, people, billIn, payIn, roundUp } = state;
  const set = (patch: Partial<Bill>) => {
    setAdded(false);
    setState((s) => ({ ...s, ...patch }));
  };

  const billValue = parseAmount(bill, lang) ?? 0;
  const tipValue = Math.min(MAX_TIP, parseAmount(tip, lang) ?? 0);
  const inPay = convert(billValue, billIn, payIn, fx.rates) ?? 0;
  const result = splitBill(inPay, tipValue, people, roundUp);
  const each = formatMoney(result.perPerson, payIn, lang);
  const total = formatMoney(result.total, payIn, lang);

  const addToBudget = () => {
    saveExpense({
      id: newId(),
      amount: Number(result.perPerson.toFixed(2)),
      currency: payIn,
      perEur: fx.rates[payIn],
      category: "food",
      note: t("sharedBill"),
      day: isoDay(new Date())
    });
    setAdded(true);
  };

  return (
    <Screen active={active}>
      <Pass
        stub={
          <View style={styles.stub}>
            <View style={styles.total}>
              <Txt v="number" numberOfLines={1} adjustsFontSizeToFit>
                {total}
              </Txt>
              <Txt v="small" color="muted">
                {result.roundedExtra >= 0.005
                  ? t("roundedExtra", { amount: formatMoney(result.roundedExtra, payIn, lang) })
                  : t(tipValue > 0 ? "totalWithTip" : "total")}
              </Txt>
            </View>
            {trip && result.perPerson > 0 ? (
              <Button
                label={t(added ? "addedToBudget" : "addMyShare")}
                icon={added ? "checkmark" : "wallet-outline"}
                variant="soft"
                disabled={added}
                onPress={addToBudget}
                style={{ minHeight: 44, paddingHorizontal: 13 }}
              />
            ) : null}
            <IconButton
              icon="share-social-outline"
              label={t("shareSplit")}
              onPress={() => {
                Share.share({ message: t("splitMessage", { total, n: people, each }) }).catch(() => {});
              }}
            />
          </View>
        }
      >
        <View style={styles.passHead}>
          <Txt v="small" color="muted">
            {t("eachPays")}
          </Txt>
          <Press
            onPress={() => pick(payIn, (c) => set({ payIn: c }))}
            accessibilityLabel={t("changeCurrency", { name: currencyName(payIn, lang) })}
            style={[styles.payIn, { backgroundColor: palette.input }]}
          >
            <Txt>{flagFor(payIn)}</Txt>
            <Txt v="number">{payIn}</Txt>
            <Ionicons name="chevron-down" size={15} color={palette.muted} />
          </Press>
        </View>
        <RollingMoney value={result.perPerson} code={payIn} color="accent" />
        <View style={styles.figures} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: Math.min(people, MAX_FIGURES) }, (_, i) => (
            <Ionicons key={i} name="person" size={22} color={i === 0 ? palette.accent : palette.faint} />
          ))}
          {people > MAX_FIGURES ? (
            <Txt v="number" color="muted">
              +{people - MAX_FIGURES}
            </Txt>
          ) : null}
        </View>
      </Pass>

      <Card style={{ gap: 18 }}>
        <Field
          label={t("bill")}
          big
          value={bill}
          onChangeText={(v) => set({ bill: v })}
          keyboardType="decimal-pad"
          placeholder="0"
          selectTextOnFocus
          maxLength={14}
          trailing={<CurrencyButton code={billIn} onPick={(c) => set({ billIn: c })} />}
        />
        <Stepper
          label={t("people")}
          value={String(people)}
          onStep={(d) => set({ people: people + d })}
          canLess={people > 1}
          canMore={people < MAX_PEOPLE}
          lessLabel={t("fewerPeople")}
          moreLabel={t("morePeople")}
        />
        <View>
          <Field
            label={t("tip")}
            value={tip}
            onChangeText={(v) => set({ tip: v })}
            keyboardType="decimal-pad"
            placeholder="0"
            selectTextOnFocus
            maxLength={5}
            trailing={
              <Txt v="number" color="muted">
                %
              </Txt>
            }
          />
          <View style={styles.tips}>
            {TIPS.map((p) => (
              <Chip
                key={p}
                label={`${p}%`}
                active={tipValue === Number(p)}
                onPress={() => set({ tip: p })}
                style={styles.tip}
              />
            ))}
          </View>
        </View>
        <View style={styles.round}>
          <View style={{ flex: 1 }}>
            <Txt v="strong">{t("roundUp")}</Txt>
            <Txt v="small" color="muted">
              {t("roundUpHint")}
            </Txt>
          </View>
          <Switch
            value={roundUp}
            onValueChange={(v) => set({ roundUp: v })}
            accessibilityLabel={t("roundUp")}
            trackColor={{ false: palette.border, true: palette.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stub: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  total: { flexGrow: 1, flexShrink: 1, flexBasis: 100 },
  passHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  payIn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 22 },
  figures: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, minHeight: 25 },
  tips: { flexDirection: "row", gap: 6, marginTop: 8 },
  tip: { flex: 1, paddingHorizontal: 4 },
  round: { flexDirection: "row", alignItems: "center", gap: 12 }
});
