import React from "react";
import { SectionList, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { currencyName, flagFor, groupByRegion, searchCurrencies } from "../currencies";
import { useLang } from "../i18n";
import { useRates } from "../state/rates";
import { isStringArray, usePersisted } from "../storage";
import { RADIUS, useTheme } from "../theme";
import { Chip, Field, IconButton, Press, Txt } from "../ui";
import { Sheet } from "../ui/Sheet";

type Request = { value: string; onPick: (code: string) => void };

type PickerValue = { pick: (value: string, onPick: (code: string) => void) => void; favorites: string[] };

const PickerContext = React.createContext<PickerValue | null>(null);
const POPULAR = ["EUR", "ALL", "USD", "GBP", "CHF"];

export function CurrencyPickerProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = usePersisted<string[]>("currency_favorites_v1", [], isStringArray);
  const [recent, setRecent] = usePersisted<string[]>("currency_recent_v1", [], isStringArray);
  const [request, setRequest] = React.useState<Request | null>(null);
  const [visible, setVisible] = React.useState(false);

  const value = React.useMemo<PickerValue>(
    () => ({
      favorites,
      pick: (current, onPick) => {
        setRequest({ value: current, onPick });
        setVisible(true);
      }
    }),
    [favorites]
  );

  return (
    <PickerContext.Provider value={value}>
      {children}
      <PickerSheet
        visible={visible}
        selected={request?.value ?? ""}
        favorites={favorites}
        recent={recent}
        onClose={() => setVisible(false)}
        onToggleFavorite={(code) =>
          setFavorites((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]))
        }
        onPick={(code) => {
          request?.onPick(code);
          setRecent((prev) => [code, ...prev.filter((c) => c !== code)].slice(0, 6));
          setVisible(false);
        }}
      />
    </PickerContext.Provider>
  );
}

export function useCurrencyPicker(): PickerValue {
  const value = React.useContext(PickerContext);
  if (!value) throw new Error("useCurrencyPicker needs a CurrencyPickerProvider");
  return value;
}

function PickerSheet({
  visible,
  selected,
  favorites,
  recent,
  onClose,
  onPick,
  onToggleFavorite
}: {
  visible: boolean;
  selected: string;
  favorites: string[];
  recent: string[];
  onClose: () => void;
  onPick: (code: string) => void;
  onToggleFavorite: (code: string) => void;
}) {
  const { palette } = useTheme();
  const { lang, t } = useLang();
  const { codes } = useRates();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    if (visible) setQuery("");
  }, [visible]);

  const searching = query.trim().length > 0;
  const sections = React.useMemo(() => {
    if (searching) {
      const found = searchCurrencies(codes, query);
      return found.length ? [{ label: "", data: found }] : [];
    }
    return groupByRegion(codes, lang).map((g) => ({ label: g.label, data: g.codes }));
  }, [searching, query, codes, lang]);

  const quick = [...new Set([...favorites, ...recent, ...POPULAR])].filter((c) => codes.includes(c)).slice(0, 8);

  return (
    <Sheet visible={visible} onClose={onClose} title={t("chooseCurrency")} tall>
      <View style={styles.search}>
        <Field
          label={t("searchCurrency")}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="done"
          leading={<Ionicons name="search" size={19} color={palette.muted} />}
          trailing={
            searching ? <IconButton icon="close-circle" label={t("clear")} bg="none" color="muted" size={32} onPress={() => setQuery("")} /> : null
          }
        />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(code) => code}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        stickySectionHeadersEnabled={false}
        initialNumToRender={14}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
        ListHeaderComponent={
          searching ? null : (
            <View style={styles.quick}>
              {quick.map((c) => (
                <Chip key={c} label={c} leading={<Txt>{flagFor(c)}</Txt>} active={c === selected} onPress={() => onPick(c)} />
              ))}
            </View>
          )
        }
        ListEmptyComponent={
          <Txt color="muted" style={styles.empty}>
            {t("noMatch", { q: query.trim() })}
          </Txt>
        }
        renderSectionHeader={({ section }) =>
          section.label ? (
            <Txt v="heading" style={styles.region}>
              {section.label}
            </Txt>
          ) : null
        }
        renderItem={({ item: code }) => {
          const name = currencyName(code, lang);
          const favorite = favorites.includes(code);
          const active = code === selected;
          return (
            <View style={[styles.row, active && { backgroundColor: palette.accentSoft }]}>
              <Press
                onPress={() => onPick(code)}
                style={styles.rowMain}
                accessibilityLabel={`${name}, ${code}`}
                accessibilityState={{ selected: active }}
              >
                <Txt style={styles.flag}>{flagFor(code)}</Txt>
                <Txt v="number" style={styles.code}>
                  {code}
                </Txt>
                <Txt color="muted" numberOfLines={1} style={{ flex: 1 }}>
                  {name}
                </Txt>
              </Press>
              <Press
                onPress={() => onToggleFavorite(code)}
                accessibilityLabel={t(favorite ? "removeFavorite" : "addFavorite", { name })}
                style={styles.star}
              >
                <Ionicons
                  name={favorite ? "star" : "star-outline"}
                  size={20}
                  color={favorite ? palette.sun : palette.faint}
                />
              </Press>
            </View>
          );
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: 20, paddingBottom: 14 },
  quick: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  region: { marginTop: 22, marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", marginHorizontal: -10, borderRadius: RADIUS.md },
  rowMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingLeft: 10 },
  flag: { fontSize: 24, lineHeight: 30 },
  code: { width: 42 },
  star: { width: 48, height: 54, alignItems: "center", justifyContent: "center" },
  empty: { textAlign: "center", marginTop: 40 }
});
