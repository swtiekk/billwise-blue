import { toISO } from "./dates";
import { isHoliday, previousWorkingDay } from "../constants/holidays";

interface Schedule {
  frequency: string;
  paydayWeekday: number | null;
  payday1: number | null;
  payday2: number | null;
}

/** Same rules as the backend (api/payday.py): a payday on a weekend or a holiday moves to the working day before. */
function payDate(year: number, month: number, day: number): Date {
  const last = new Date(year, month + 1, 0).getDate();
  return previousWorkingDay(new Date(year, month, Math.min(day, last)));
}

/** True when the schedule has everything its frequency needs. */
export function scheduleComplete(s: Schedule): boolean {
  if (s.frequency === "Weekly") return s.paydayWeekday != null;
  if (s.frequency === "Monthly") return s.payday1 != null;
  return s.payday1 != null && s.payday2 != null && s.payday1 !== s.payday2;
}

/** Next payday as YYYY-MM-DD, or null while the schedule is incomplete. Used for previews. */
export function nextPaydayISO(s: Schedule, now: Date = new Date()): string | null {
  if (!scheduleComplete(s)) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (s.frequency === "Weekly") {
    // The weekday picked; if that date is a holiday it is paid on the working day before.
    const mondayBased = (today.getDay() + 6) % 7;
    for (let weeks = 0; weeks < 3; weeks++) {
      const d = new Date(today);
      d.setDate(today.getDate() + (((s.paydayWeekday as number) - mondayBased + 7) % 7) + 7 * weeks);
      const paid = isHoliday(d) ? previousWorkingDay(d) : d;
      if (paid.getTime() >= today.getTime()) return toISO(paid);
    }
    return null;
  }

  const days = s.frequency === "Monthly" ? [s.payday1 as number] : [s.payday1 as number, s.payday2 as number];
  const candidates: Date[] = [];
  for (const offset of [-1, 0, 1]) {
    for (const d of days) candidates.push(payDate(today.getFullYear(), today.getMonth() + offset, d));
  }
  const upcoming = candidates.filter((c) => c.getTime() >= today.getTime()).sort((a, b) => a.getTime() - b.getTime());
  return upcoming.length ? toISO(upcoming[0]) : null;
}
