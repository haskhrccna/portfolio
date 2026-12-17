import type { Tables } from "@/integrations/supabase/types";

export type VisitorRow = Tables<"visitors">;

export const DAY_MS = 24 * 60 * 60 * 1000;

export const inRange = (iso: string | null, from: number, to: number) => {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return t >= from && t < to;
};

export const percentChange = (current: number, previous: number): number | null =>
  previous > 0 ? ((current - previous) / previous) * 100 : null;

export const formatDuration = (seconds: number | null) => {
  if (seconds === null || Number.isNaN(seconds)) return "—";
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

export const countryName = (code: string | null) => {
  if (!code) return "Unknown";
  if (code.length !== 2) return code;
  try {
    return regionNames?.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};

/** Visits recorded with the new tracking (sources, devices, time on site). */
export const isDetailed = (v: VisitorRow) => Boolean(v.session_id);

export const averageDuration = (rows: VisitorRow[]) => {
  const timed = rows.filter((v) => typeof v.duration_seconds === "number");
  if (!timed.length) return null;
  return timed.reduce((sum, v) => sum + (v.duration_seconds || 0), 0) / timed.length;
};

export const countBy = (rows: VisitorRow[], pick: (v: VisitorRow) => string | null) => {
  const counts = new Map<string, number>();
  rows.forEach((v) => {
    const key = pick(v) || "Unknown";
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return [...counts.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
};
