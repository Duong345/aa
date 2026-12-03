import { track } from "./analytics.js";
import { readState, writeState } from "./storage.js";

export const COMPARE_LIMIT = 3;

export function selectedIds(list) {
  const stored = readState(list, []);
  const ids = Array.isArray(stored) ? [...new Set(stored.filter((id) => typeof id === "string"))] : [];
  return list === "compare" ? ids.slice(0, COMPARE_LIMIT) : ids;
}

export function toggleSelection(list, id) {
  const ids = selectedIds(list);
  const selected = ids.includes(id);
  if (!selected && list === "compare" && ids.length >= COMPARE_LIMIT) return { full: true };
  const updated = selected ? ids.filter((value) => value !== id) : [...ids, id];
  const result = writeState(list, updated);
  if (!selected && list === "wishlist" && result.ok) track("add_to_wishlist", { itemId: id });
  return { selected: !selected, ok: result.ok, persistent: result.persistent };
}
