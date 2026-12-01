import { describe, expect, it } from "vitest";
import { dueInfo } from "@/lib/dates";

const NOW = new Date("2026-06-15T10:00:00");

describe("dueInfo", () => {
  it("returns null when there is no due date", () => {
    expect(dueInfo(null, NOW)).toBeNull();
    expect(dueInfo(undefined, NOW)).toBeNull();
    expect(dueInfo("", NOW)).toBeNull();
  });

  it("labels today", () => {
    expect(dueInfo("2026-06-15", NOW)).toEqual({ cls: "today", label: "Today" });
  });

  it("labels tomorrow", () => {
    expect(dueInfo("2026-06-16", NOW)).toEqual({ cls: "", label: "Tomorrow" });
  });

  it("labels yesterday as overdue", () => {
    expect(dueInfo("2026-06-14", NOW)).toEqual({
      cls: "overdue",
      label: "Yesterday",
    });
  });

  it("marks earlier past dates as overdue", () => {
    const info = dueInfo("2026-06-01", NOW);
    expect(info?.cls).toBe("overdue");
    expect(info?.label).toBeTruthy();
  });

  it("formats far future dates without a class", () => {
    const info = dueInfo("2026-12-25", NOW);
    expect(info?.cls).toBe("");
    expect(info?.label).toBeTruthy();
  });
});
