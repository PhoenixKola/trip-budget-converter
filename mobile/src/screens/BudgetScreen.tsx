import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CATEGORY_ICONS } from "../components/categories";
import { ExpenseSheet } from "../components/ExpenseSheet";
import { Pass } from "../components/Pass";
import { RollingMoney } from "../components/RollingMoney";
import { Screen } from "../components/Screen";
import { TripSheet } from "../components/TripSheet";
import { useDayLabel } from "../components/useDayLabel";
import { useLang, type Key } from "../i18n";
import { formatDay, formatMoney, formatNumber } from "../lib/format";
import { expenseIn, isoDay, summarize, type Expense, type Trip, type TripSummary } from "../lib/trip";
import { useRates } from "../state/rates";
import { useTrip } from "../state/trip";
import { useTheme } from "../theme";
import { Button, Card, IconButton, Press, SectionTitle, Txt } from "../ui";

export default function BudgetScreen({ active }: { active: boolean }) {
  const { trip, expenses, ready } = useTrip();
  const { fx } = useRates();
  const { t } = useLang();
  const [planning, setPlanning] = React.useState(false);
  const [logging, setLogging] = React.useState(false);
  const [editing, setEditing] = React.useState<Expense | null>(null);

  const openExpense = (e: Expense | null) => {
    setEditing(e);
    setLogging(true);
  };

  const today = isoDay(new Date());
  const summary = trip ? summarize(trip, expenses, fx.rates, today) : null;

  return (
    <Screen active={active}>
      {ready && !trip ? (
        <Pass stub={<Button label={t("planTrip")} icon="map" variant="sun" onPress={() => setPlanning(true)} />}>
          <Txt v="title" style={{ fontSize: 34, lineHeight: 38 }}>
            {t("tripEmptyTitle")}
          </Txt>
          <Txt color="muted" style={{ marginTop: 10 }}>
            {t("tripEmptyBody")}
          </Txt>
        </Pass>
      ) : null}

      {trip && summary ? (
        <>
          <TripPass trip={trip} summary={summary} onEdit={() => setPlanning(true)} />
          <Button label={t("addExpense")} icon="add" onPress={() => openExpense(null)} />
          {summary.byCategory.length ? <Breakdown trip={trip} summary={summary} /> : null}
          <ExpenseList trip={trip} expenses={expenses} onOpen={openExpense} />
        </>
      ) : null}

      <TripSheet visible={planning} onClose={() => setPlanning(false)} />
      <ExpenseSheet visible={logging} editing={editing} onClose={() => setLogging(false)} />
    </Screen>
  );
}

function headline(s: TripSummary): { label: Key; value: number; over: boolean } {
  if (s.phase === "after") {
    const over = s.remaining < 0;
    return { label: over ? "overBudget" : "leftOver", value: s.remaining, over };
  }
  const over = s.leftToday < 0;
  if (s.phase === "before") return { label: over ? "overBudget" : "perDayPlan", value: s.leftToday, over };
  return { label: over ? "overToday" : "leftToday", value: s.leftToday, over };
}

function TripPass({ trip, summary: s, onEdit }: { trip: Trip; summary: TripSummary; onEdit: () => void }) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const head = headline(s);
  const used = Math.min(1, s.spent / trip.budget);
  const money = (n: number) => formatMoney(Math.abs(n), trip.currency, lang);

  const when =
    s.phase === "after"
      ? t("tripOver")
      : s.phase === "during"
        ? t("dayOf", { n: s.dayNumber, total: trip.days })
        : s.daysUntilStart === 1
          ? t("startsTomorrow")
          : t("startsIn", { n: s.daysUntilStart });

  return (
    <Pass
      stub={
        <View style={styles.stub}>
          <View style={{ flex: 1 }}>
            <Txt v="number" color={s.remaining < 0 ? "danger" : "text"}>
              {t(s.remaining < 0 ? "overBy" : "remaining", { amount: money(s.remaining) })}
            </Txt>
            <Txt v="small" color="muted">
              {t("spentOf", { spent: money(s.spent), budget: money(trip.budget) })}
            </Txt>
          </View>
          <IconButton icon="create-outline" label={t("editTrip")} onPress={onEdit} />
        </View>
      }
    >
      <View style={styles.passHead}>
        <Txt v="title" numberOfLines={1} style={{ flexShrink: 1 }}>
          {trip.name || t("myTrip")}
        </Txt>
        <Txt v="small" color="muted">
          {when}
        </Txt>
      </View>
      <Txt v="small" color="muted" style={{ marginTop: 16 }}>
        {t(head.label)}
      </Txt>
      <RollingMoney value={Math.abs(head.value)} code={trip.currency} color={head.over ? "danger" : "accent"} />
      <View style={[styles.track, { backgroundColor: palette.input }]}>
        <View
          style={[
            styles.fill,
            { width: `${used * 100}%`, backgroundColor: s.remaining < 0 ? palette.danger : palette.accent }
          ]}
        />
      </View>
    </Pass>
  );
}

function Breakdown({ trip, summary }: { trip: Trip; summary: TripSummary }) {
  const { palette, categoryColors } = useTheme();
  const { lang, t } = useLang();
  return (
    <Card>
      <SectionTitle title={t("whereItGoes")} />
      <View style={styles.stack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {summary.byCategory.map(({ category, total }) => (
          <View key={category} style={{ flexGrow: (total / summary.spent) * 100, minWidth: 5, backgroundColor: categoryColors[category] }} />
        ))}
      </View>
      {summary.byCategory.map(({ category, total }) => (
        <View key={category} style={styles.legendRow}>
          <View style={[styles.swatch, { backgroundColor: categoryColors[category] }]} />
          <Ionicons name={CATEGORY_ICONS[category]} size={17} color={palette.muted} />
          <Txt style={{ flex: 1 }}>{t(`cat.${category}`)}</Txt>
          <Txt v="small" color="muted">
            {formatNumber((total / summary.spent) * 100, lang, 0, 0)}%
          </Txt>
          <Txt v="number" style={styles.legendAmount}>
            {formatMoney(total, trip.currency, lang)}
          </Txt>
        </View>
      ))}
    </Card>
  );
}

function ExpenseList({ trip, expenses, onOpen }: { trip: Trip; expenses: Expense[]; onOpen: (e: Expense) => void }) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const { fx } = useRates();
  const dayLabel = useDayLabel();
  const days = [...new Set(expenses.map((e) => e.day))].sort().reverse();

  return (
    <Card>
      <SectionTitle title={t("expenses")} />
      {!expenses.length ? <Txt color="muted">{t("noExpenses")}</Txt> : null}
      {days.map((day, i) => {
        const items = expenses.filter((e) => e.day === day);
        const total = items.reduce((sum, e) => sum + expenseIn(e, trip.currency, fx.rates), 0);
        return (
          <View key={day} style={i ? { marginTop: 16 } : null}>
            <View style={styles.dayHead}>
              <Txt v="small" color="muted">
                {dayLabel(day) ?? formatDay(day, lang)}
              </Txt>
              <Txt v="small" color="muted">
                {formatMoney(total, trip.currency, lang)}
              </Txt>
            </View>
            {items.map((e) => {
              const label = e.note || t(`cat.${e.category}`);
              const home = formatMoney(expenseIn(e, trip.currency, fx.rates), trip.currency, lang);
              return (
                <Press
                  key={e.id}
                  onPress={() => onOpen(e)}
                  accessibilityLabel={`${label}, ${home}`}
                  accessibilityHint={t("editExpense")}
                  style={styles.expense}
                >
                  <View style={[styles.expenseIcon, { backgroundColor: palette.input }]}>
                    <Ionicons name={CATEGORY_ICONS[e.category]} size={18} color={palette.text} />
                  </View>
                  <Txt v="strong" numberOfLines={1} style={{ flex: 1 }}>
                    {label}
                  </Txt>
                  <View style={{ alignItems: "flex-end" }}>
                    <Txt v="number">{home}</Txt>
                    {e.currency !== trip.currency ? (
                      <Txt v="small" color="muted">
                        {formatMoney(e.amount, e.currency, lang)}
                      </Txt>
                    ) : null}
                  </View>
                </Press>
              );
            })}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  passHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  track: { height: 10, borderRadius: 5, marginTop: 10, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 5 },
  stub: { flexDirection: "row", alignItems: "center", gap: 10 },

  stack: { flexDirection: "row", height: 14, gap: 2, borderRadius: 4, overflow: "hidden", marginBottom: 8 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 38 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  legendAmount: { minWidth: 84, textAlign: "right" },

  dayHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  expense: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 },
  expenseIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" }
});
