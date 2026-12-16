import { api } from "./client";
import { getRecommendations, getRisk } from "./insights";
import type { Household } from "./types";
import { dependentCounts, type SetupDraft } from "../context/SetupContext";
import { incomeToAmount, periodKey, toPerDay } from "../constants/options";

export interface SetupPayload {
  household: { no_of_children: number; no_of_seniors: number; no_of_dependents: number; total_members: number; housing_type: string };
  dependents: { name: string; relationship: string }[];
  earners: {
    first_name: string;
    last_name: string;
    relationship: string;
    frequency: string;
    income_amount: number | null;
    payday_weekday: number | null;
    payday_day_1: number | null;
    payday_day_2: number | null;
  }[];
  bills: {
    item_desc: string;
    category: string;
    due_day: number;
    due_date: string | null;
    grace_period_days: number;
    penalty_classification: boolean;
    biller_id: number | null;
    reminder_day: number | null;
    is_daily: boolean;
    amount: number | null;
    min_amount: number;
    max_amount: number;
  }[];
  daily_food: number;
  daily_transport: number;
  food_period: string;
  transport_period: string;
}

/** The household part of the payload, shared with the edit screens. */
export function householdPayload(d: SetupDraft) {
  const { children, seniors } = dependentCounts(d.dependents);
  return {
    household: {
      no_of_children: children,
      no_of_seniors: seniors,
      no_of_dependents: d.dependents.length,
      total_members: d.earners.length + d.dependents.length,
      housing_type: d.housing,
    },
    dependents: d.dependents.map((x) => ({ name: x.name.trim(), relationship: x.relationship })),
  };
}

export function buildSetupPayload(d: SetupDraft): SetupPayload {
  return {
    ...householdPayload(d),
    earners: d.earners.map((e) => ({
      first_name: e.firstName,
      last_name: e.lastName,
      relationship: e.relationship,
      frequency: e.frequency,
      income_amount: incomeToAmount(e.income),
      payday_weekday: e.frequency === "Weekly" ? e.paydayWeekday : null,
      payday_day_1: e.frequency === "Weekly" ? null : e.payday1,
      payday_day_2: e.frequency === "Twice a month" ? e.payday2 : null,
    })),
    bills: d.bills.map((b) => ({
      item_desc: b.name,
      category: b.category,
      due_day: b.dueDay,
      due_date: b.dueDate ?? null,
      grace_period_days: b.graceDays,
      penalty_classification: b.hasPenalty,
      biller_id: b.billerId ?? null,
      reminder_day: b.reminderDay ?? null,
      is_daily: !!b.isDaily,
      amount: b.amount ?? null,
      min_amount: Number(b.min),
      max_amount: Number(b.max),
    })),
    daily_food: toPerDay(d.dailyFood, d.foodPeriod),
    daily_transport: toPerDay(d.dailyTransport, d.transportPeriod),
    food_period: periodKey(d.foodPeriod),
    transport_period: periodKey(d.transportPeriod),
  };
}

/** One request saves household, earners, incomes and bills in a single transaction. */
export const submitSetup = (payload: SetupPayload) =>
  api.post<{ message: string; household: Household }>("/api/setup/submit/", payload, { timeoutMs: 30000 });

/** Classify bills, then compute risk + recommendations (the "Analysis" screen). */
export async function runAnalysis() {
  await api.post("/api/bills/prioritize/");
  const [risk, recommendations] = await Promise.all([getRisk(), getRecommendations()]);
  return { risk, recommendations };
}
