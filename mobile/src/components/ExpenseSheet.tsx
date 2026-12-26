import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLang } from "../i18n";
import { formatDay, formatMoney } from "../lib/format";
import { amountToInput, parseAmount } from "../lib/number";
import { convert } from "../lib/rates";
import { addDays, CATEGORIES, isoDay, type Category, type Expense } from "../lib/trip";
import { useRates } from "../state/rates";
import { newId, useTrip } from "../state/trip";
import { useTheme } from "../theme";
import { Button, Chip, Field, Stepper, Txt } from "../ui";
import { confirm } from "../ui/confirm";
import { Sheet } from "../ui/Sheet";
import { CATEGORY_ICONS } from "./categories";
import { CurrencyButton } from "./CurrencyButton";
import { useDayLabel } from "./useDayLabel";

export function ExpenseSheet({
  visible,
  editing,
  onClose
}: {
  visible: boolean;
  editing: Expense | null;
  onClose: () => void;
}) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const { fx } = useRates();
  const { trip, expenses, saveExpense, deleteExpense } = useTrip();
  const dayLabel = useDayLabel();
  const [amount, setAmount] = React.useState("");
  const [currency, setCurrency] = React.useState("EUR");
  const [category, setCategory] = React.useState<Category>("food");
  const [note, setNote] = React.useState("");
  const [day, setDay] = React.useState(() => isoDay(new Date()));

  React.useEffect(() => {
    if (!visible) return;
    setAmount(editing ? amountToInput(editing.amount, lang) : "");
    setCurrency(editing?.currency ?? expenses[0]?.currency ?? trip?.currency ?? "EUR");
    setCategory(editing?.category ?? "food");
    setNote(editing?.note ?? "");
    setDay(editing?.day ?? isoDay(new Date()));
    // Only opening the sheet resets the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const parsed = parseAmount(amount, lang);
  const valid = parsed !== null && parsed > 0 && !!fx.rates[currency];
  const home = trip?.currency ?? "EUR";
  const inHome = valid && currency !== home ? convert(parsed, currency, home, fx.rates) : null;

  const save = () => {
    if (!valid) return;
    const keepsRate = editing && editing.currency === currency && editing.day === day;
    saveExpense({
      id: editing?.id ?? newId(),
      amount: parsed,
      currency,
      perEur: keepsRate ? editing.perEur : fx.rates[currency],
      category,
      note: note.trim(),
      day
    });
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t(editing ? "editExpense" : "addExpense")}
      footer={
        <>
          {editing ? (
            <Button
              label={t("delete")}
              variant="danger"
              onPress={() =>
                confirm(t("deleteExpenseAsk"), t("delete"), t("cancel"), () => {
                  deleteExpense(editing.id);
                  onClose();
                })
              }
            />
          ) : null}
          <Button label={t("save")} disabled={!valid} onPress={save} style={{ flex: 1 }} />
        </>
      }
    >
      <View>
        <Field
          label={t("amountIn", { code: currency })}
          big
          autoFocus={!editing}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0"
          maxLength={14}
          trailing={<CurrencyButton code={currency} onPick={setCurrency} />}
        />
        {inHome !== null ? (
          <Txt v="small" color="muted" style={{ marginTop: 6 }}>
            ≈ {formatMoney(inHome, home, lang)}
          </Txt>
        ) : null}
      </View>

      <View style={styles.categories}>
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={t(`cat.${c}`)}
            active={c === category}
            onPress={() => setCategory(c)}
            leading={
              <Ionicons name={CATEGORY_ICONS[c]} size={16} color={c === category ? palette.onAccent : palette.muted} />
            }
            style={styles.category}
          />
        ))}
      </View>

      <Field
        label={t("whatFor")}
        value={note}
        onChangeText={setNote}
        maxLength={60}
        returnKeyType="done"
      />
      <Stepper
        label={t("day")}
        value={dayLabel(day) ?? formatDay(day, lang)}
        onStep={(d) => setDay((s) => addDays(s, d))}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  categories: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  category: { flexGrow: 1, flexBasis: "30%", paddingHorizontal: 8 }
});
