import type { Category } from "../lib/trip";
import type { IconName } from "../ui";

export const CATEGORY_ICONS: Record<Category, IconName> = {
  food: "restaurant",
  transport: "bus",
  stay: "bed",
  fun: "ticket",
  shopping: "bag-handle",
  other: "ellipsis-horizontal"
};
