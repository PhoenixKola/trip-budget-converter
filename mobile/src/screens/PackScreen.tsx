import React from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Pass } from "../components/Pass";
import { Screen } from "../components/Screen";
import { useLang, type Lang } from "../i18n";
import { newId } from "../state/trip";
import { isString, isStringArray, usePersisted } from "../storage";
import { useTheme } from "../theme";
import { Button, Card, Chip, Field, IconButton, Press, SectionTitle, Txt } from "../ui";
import { confirm } from "../ui/confirm";

type Item = { id: string; label: string; done: boolean };

const GROUPS = ["documents", "money", "tech", "health", "other"] as const;
type Group = (typeof GROUPS)[number];

const KNOWN: Record<string, { group: Group; en: string; sq: string }> = {
  passport: { group: "documents", en: "Passport or ID", sq: "Pasaporta ose ID" },
  tickets: { group: "documents", en: "Tickets and bookings", sq: "Biletat dhe rezervimet" },
  insurance: { group: "documents", en: "Travel insurance", sq: "Sigurimi i udhëtimit" },
  cards: { group: "money", en: "Bank cards", sq: "Kartat e bankës" },
  cash: { group: "money", en: "Local cash", sq: "Para në monedhën vendase" },
  charger: { group: "tech", en: "Phone charger", sq: "Karikuesi i telefonit" },
  adapter: { group: "tech", en: "Power adapter", sq: "Përshtatësi i prizës" },
  meds: { group: "health", en: "Medicine", sq: "Ilaçet" },
  toothbrush: { group: "health", en: "Toothbrush", sq: "Furça e dhëmbëve" },
  powerbank: { group: "tech", en: "Power bank", sq: "Bateri portative" },
  headphones: { group: "tech", en: "Headphones", sq: "Kufjet" },
  license: { group: "documents", en: "Driving licence", sq: "Leja e drejtimit" },
  sunscreen: { group: "health", en: "Sunscreen", sq: "Krem dielli" },
  swimwear: { group: "other", en: "Swimwear", sq: "Rrobat e banjës" },
  umbrella: { group: "other", en: "Umbrella", sq: "Çadra" },
  bottle: { group: "other", en: "Water bottle", sq: "Shishe uji" }
};

const STARTER = ["passport", "tickets", "insurance", "cards", "cash", "charger", "adapter", "meds", "toothbrush"];

const newItem = (id: string): Item => ({ id, label: KNOWN[id].en, done: false });
const labelOf = (item: Item, lang: Lang) => KNOWN[item.id]?.[lang] ?? item.label;

const isItems = (x: unknown): x is Item[] =>
  Array.isArray(x) && x.every((i) => isString(i?.id) && isString(i?.label) && typeof i?.done === "boolean");

export default function PackScreen({ active }: { active: boolean }) {
  const { lang, t } = useLang();
  const [items, setItems, ready] = usePersisted<Item[]>("trip_checklist_v1", () => STARTER.map(newItem), isItems);
  const [draft, setDraft] = React.useState("");

  const left = items.filter((i) => !i.done).length;
  const suggestions = Object.keys(KNOWN).filter((id) => !items.some((i) => i.id === id));

  const toggle = (id: string) => {
    if (left === 1 && items.some((i) => i.id === id && !i.done)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  };

  const add = () => {
    const label = draft.trim();
    if (!label) return;
    setItems((prev) => [...prev, { id: newId(), label, done: false }]);
    setDraft("");
  };

  return (
    <Screen active={active}>
      <PackPass total={items.length} left={left} ready={ready} onUncheck={() => setItems((p) => p.map((i) => ({ ...i, done: false })))} />

      <Card>
        {GROUPS.map((group) => {
          const inGroup = items.filter((i) => (KNOWN[i.id]?.group ?? "other") === group);
          if (!inGroup.length) return null;
          return (
            <View key={group} style={{ marginBottom: 14 }}>
              <Txt v="heading" accessibilityRole="header" style={{ marginBottom: 2 }}>
                {t(`group.${group}`)}
              </Txt>
              {inGroup.map((item) => {
                const label = labelOf(item, lang);
                return (
                  <PackRow
                    key={item.id}
                    label={label}
                    done={item.done}
                    onToggle={() => toggle(item.id)}
                    onRemove={() =>
                      confirm(t("removeItemAsk", { name: label }), t("remove"), t("cancel"), () =>
                        setItems((prev) => prev.filter((i) => i.id !== item.id))
                      )
                    }
                  />
                );
              })}
            </View>
          );
        })}

        <Field
          label={t("addItem")}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={add}
          submitBehavior="submit"
          returnKeyType="done"
          maxLength={60}
          trailing={
            draft.trim() ? <IconButton icon="add" label={t("add")} color="onAccent" bg="accent" size={38} onPress={add} /> : null
          }
        />
        {suggestions.length ? (
          <View style={{ marginTop: 16 }}>
            <Txt v="small" color="muted" style={{ marginBottom: 8 }}>
              {t("suggestions")}
            </Txt>
            <View style={styles.suggestions}>
              {suggestions.map((id) => (
                <Chip
                  key={id}
                  label={`+ ${KNOWN[id][lang]}`}
                  onPress={() => setItems((prev) => [...prev, newItem(id)])}
                />
              ))}
            </View>
          </View>
        ) : null}
      </Card>

      <Notes />
    </Screen>
  );
}

function PackPass({
  total,
  left,
  ready,
  onUncheck
}: {
  total: number;
  left: number;
  ready: boolean;
  onUncheck: () => void;
}) {
  const { palette } = useTheme();
  const { t } = useLang();
  const done = total - left;
  const allDone = total > 0 && left === 0;
  const progress = total ? done / total : 0;
  const [track, setTrack] = React.useState(0);
  const fly = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (ready) Animated.spring(fly, { toValue: progress, useNativeDriver: true, speed: 6, bounciness: 4 }).start();
  }, [progress, ready, fly]);

  return (
    <Pass
      stub={
        <View style={styles.stub}>
          <Txt v="strong" color={allDone ? "success" : "text"} style={{ flex: 1 }} accessibilityLiveRegion="polite">
            {allDone ? t("packedAll") : left === 1 ? t("leftToPackOne") : t("leftToPack", { n: left })}
          </Txt>
          {done > 0 ? (
            <Button
              label={t("uncheckAll")}
              variant="soft"
              onPress={onUncheck}
              style={{ minHeight: 44, paddingHorizontal: 14 }}
            />
          ) : null}
        </View>
      }
    >
      <Txt v="small" color="muted">
        {t("packed")}
      </Txt>
      <Txt v="figure" color={allDone ? "success" : "accent"}>
        {done}
        <Txt v="title" color="muted">
          {" "}
          / {total}
        </Txt>
      </Txt>
      <View
        style={styles.runway}
        onLayout={(e) => setTrack(e.nativeEvent.layout.width - PLANE)}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={[styles.line, { borderColor: palette.border }]} />
        <Animated.View
          style={{
            transform: [{ translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [0, Math.max(1, track)] }) }]
          }}
        >
          <Ionicons name="airplane" size={PLANE} color={allDone ? palette.success : palette.accent} />
        </Animated.View>
      </View>
    </Pass>
  );
}

function PackRow({
  label,
  done,
  onToggle,
  onRemove
}: {
  label: string;
  done: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const { palette } = useTheme();
  const { t } = useLang();
  return (
    <View style={styles.row}>
      <Press
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={label}
        style={styles.rowMain}
      >
        <View
          style={[
            styles.check,
            done
              ? { backgroundColor: palette.success, borderColor: palette.success }
              : { borderColor: palette.faint }
          ]}
        >
          {done ? <Ionicons name="checkmark" size={17} color={palette.card} /> : null}
        </View>
        <Txt v="strong" color={done ? "muted" : "text"} style={[{ flex: 1 }, done && styles.struck]}>
          {label}
        </Txt>
      </Press>
      <IconButton icon="close" label={t("removeItem", { name: label })} color="faint" bg="none" onPress={onRemove} />
    </View>
  );
}

function Notes() {
  const { palette } = useTheme();
  const { t } = useLang();
  const [notes, setNotes] = usePersisted<string[]>("trip_notes_v2_lines", [], isStringArray);
  const [draft, setDraft] = usePersisted<string>("trip_notes_v2_draft", "", isString);

  const add = () => {
    const note = draft.trim();
    if (!note) return;
    setNotes((prev) => [note, ...prev]);
    setDraft("");
  };

  return (
    <Card>
      <SectionTitle title={t("notes")} />
      <Field
        label={t("notePlaceholder")}
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={add}
        submitBehavior="submit"
        returnKeyType="done"
        maxLength={300}
        trailing={
          draft.trim() ? <IconButton icon="add" label={t("add")} color="onAccent" bg="accent" size={38} onPress={add} /> : null
        }
      />
      {!notes.length ? (
        <Txt v="small" color="muted" style={{ marginTop: 12 }}>
          {t("noNotes")}
        </Txt>
      ) : null}
      {notes.map((note, index) => (
        <View key={`${notes.length - index}-${note}`} style={[styles.note, { borderBottomColor: palette.border }]}>
          <Txt selectable style={{ flex: 1 }}>
            {note}
          </Txt>
          <IconButton
            icon="trash-outline"
            label={t("deleteNote")}
            color="muted"
            bg="none"
            onPress={() =>
              confirm(t("deleteNoteAsk"), t("delete"), t("cancel"), () =>
                setNotes((prev) => prev.filter((_, i) => i !== index))
              )
            }
          />
        </View>
      ))}
    </Card>
  );
}

const PLANE = 26;

const styles = StyleSheet.create({
  stub: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  runway: { height: 34, justifyContent: "center", marginTop: 4 },
  line: { position: "absolute", left: 0, right: 0, borderTopWidth: 2, borderStyle: "dashed" },
  row: { flexDirection: "row", alignItems: "center", marginRight: -10 },
  rowMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50 },
  check: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  struck: { textDecorationLine: "line-through" },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth
  }
});
