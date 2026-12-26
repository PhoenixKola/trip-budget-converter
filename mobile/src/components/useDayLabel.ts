import { useLang } from "../i18n";
import { daysBetween, isoDay } from "../lib/trip";

/** "Today", "Yesterday" or "Tomorrow", else null. */
export function useDayLabel(): (day: string) => string | null {
  const { t } = useLang();
  return (day) => {
    const diff = daysBetween(isoDay(new Date()), day);
    return diff === 0 ? t("today") : diff === -1 ? t("yesterday") : diff === 1 ? t("tomorrow") : null;
  };
}
