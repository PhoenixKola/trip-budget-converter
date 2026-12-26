import React from "react";
import { View } from "react-native";
import { useLang } from "../i18n";
import { formatDay } from "../lib/format";
import { amountToInput, parseAmount } from "../lib/number";
import { addDays, isoDay, type Trip } from "../lib/trip";
import { useTrip } from "../state/trip";
import { Button, Field, Stepper } from "../ui";
import { Sheet } from "../ui/Sheet";
import { confirm } from "../ui/confirm";
import { CurrencyButton } from "./CurrencyButton";
import { useDayLabel } from "./useDayLabel";

const MAX_DAYS = 90;

export function TripSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { lang, t } = useLang();
  const { trip, saveTrip, deleteTrip } = useTrip();
  const dayLabel = useDayLabel();
  const [name, setName] = React.useState("");
  const [budget, setBudget] = React.useState("");
  const [currency, setCurrency] = React.useState("EUR");
  const [start, setStart] = React.useState(() => isoDay(new Date()));
  const [days, setDays] = React.useState(7);

  React.useEffect(() => {
    if (!visible) return;
    setName(trip?.name ?? "");
    setBudget(trip ? amountToInput(trip.budget, lang) : "");
    setCurrency(trip?.currency ?? "EUR");
    setStart(trip?.start ?? isoDay(new Date()));
    setDays(trip?.days ?? 7);
    // Only opening the sheet resets the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const parsed = parseAmount(budget, lang);
  const valid = parsed !== null && parsed > 0;

  const save = () => {
    if (!valid) return;
    const next: Trip = { name: name.trim(), budget: parsed, currency, start, days };
    saveTrip(next);
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t(trip ? "editTrip" : "planTrip")}
      footer={
        <>
          {trip ? (
            <Button
              label={t("endTrip")}
              variant="danger"
              onPress={() =>
                confirm(t("endTripAsk"), t("delete"), t("cancel"), () => {
                  deleteTrip();
                  onClose();
                })
              }
            />
          ) : null}
          <Button label={t("save")} disabled={!valid} onPress={save} style={{ flex: 1 }} />
        </>
      }
    >
      <Field
        label={t("budget")}
        big
        value={budget}
        onChangeText={setBudget}
        keyboardType="decimal-pad"
        placeholder="0"
        maxLength={14}
        trailing={<CurrencyButton code={currency} onPick={setCurrency} />}
      />
      <Field
        label={t("tripName")}
        value={name}
        onChangeText={setName}
        placeholder={t("tripNamePlaceholder")}
        maxLength={40}
        returnKeyType="done"
      />
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Stepper
          label={t("startDate")}
          value={dayLabel(start) ?? formatDay(start, lang)}
          onStep={(d) => setStart((s) => addDays(s, d))}
          style={{ flex: 1 }}
        />
        <Stepper
          label={t("tripLength")}
          value={days === 1 ? t("dayCountOne") : t("dayCount", { n: days })}
          onStep={(d) => setDays((n) => n + d)}
          canLess={days > 1}
          canMore={days < MAX_DAYS}
          style={{ flex: 1 }}
        />
      </View>
    </Sheet>
  );
}
