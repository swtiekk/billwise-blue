// Philippine national holidays, so a payday that falls on one moves to the working day before
// (panel comment #7). Same list as the backend (api/holidays.py); keep both in sync.
// Sources: Proclamations No. 727 (2025 holidays), 839 and 911 (2025 Eid), 729 (INC 2025),
// 1006 (2026 holidays) and 1264 (2026 Eid'l Adha).

/** "MM-DD" holidays that fall on the same date every year. */
const FIXED = new Set([
  "01-01", // New Year's Day
  "04-09", // Araw ng Kagitingan
  "05-01", // Labor Day
  "06-12", // Independence Day
  "08-21", // Ninoy Aquino Day
  "11-01", // All Saints' Day
  "11-30", // Bonifacio Day
  "12-08", // Immaculate Conception
  "12-25", // Christmas Day
  "12-30", // Rizal Day
  "12-31", // Last Day of the Year
]);

/** Movable holidays, per year (YYYY-MM-DD). */
const MOVABLE = new Set([
  // 2025
  "2025-01-29", "2025-04-01", "2025-04-17", "2025-04-18", "2025-04-19",
  "2025-06-06", "2025-07-27", "2025-08-25", "2025-10-31", "2025-12-24",
  // 2026
  "2026-02-17", "2026-03-20", "2026-04-02", "2026-04-03", "2026-04-04",
  "2026-05-27", "2026-08-31", "2026-11-02", "2026-12-24",
]);

const pad = (n: number) => String(n).padStart(2, "0");

export function isHoliday(d: Date): boolean {
  const md = `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return FIXED.has(md) || MOVABLE.has(`${d.getFullYear()}-${md}`);
}

const isWorkingDay = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6 && !isHoliday(d);

/** The same day if it is a working day, otherwise the closest working day before it. */
export function previousWorkingDay(d: Date): Date {
  const x = new Date(d);
  while (!isWorkingDay(x)) x.setDate(x.getDate() - 1);
  return x;
}
