/**
 * Pure date helpers — no DOM, fully unit-testable.
 */

export interface DueInfo {
  cls: "" | "overdue" | "today";
  label: string;
}

/**
 * Describe a due date relative to `now` (defaults to the current day).
 * Returns null when there is no due date.
 */
export function dueInfo(
  due: string | null | undefined,
  now: Date = new Date(),
): DueInfo | null {
  if (!due) return null;

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const d = new Date(due + "T00:00:00");
  const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);

  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };

  if (diff < 0) {
    return {
      cls: "overdue",
      label: diff === -1 ? "Yesterday" : d.toLocaleDateString(undefined, opts),
    };
  }
  if (diff === 0) return { cls: "today", label: "Today" };
  if (diff === 1) return { cls: "", label: "Tomorrow" };
  return { cls: "", label: d.toLocaleDateString(undefined, opts) };
}
