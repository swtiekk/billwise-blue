import { api } from "./client";

/** Bonuses, 13th month pay, side income. Counted only in the pay period they are received. */
export const EXTRA_INCOME_TYPES = ["13th month pay", "Bonus", "Side income", "Other"];

export interface ExtraIncomeItem {
  id: number;
  earner_id: number;
  earner_name: string;
  income_type: string;
  amount: string;
  received_date: string; // YYYY-MM-DD
  counted: boolean; // true when it falls in the current pay period
}

export interface ExtraIncomeList {
  period_start: string | null;
  period_end: string | null;
  items: ExtraIncomeItem[];
}

export interface ExtraIncomeInput {
  earner_id: number;
  income_type: string;
  amount: number;
  received_date: string;
}

export const listExtraIncome = () => api.get<ExtraIncomeList>("/api/extra-income/");
export const addExtraIncome = (x: ExtraIncomeInput) => api.post<ExtraIncomeList>("/api/extra-income/", x);
export const updateExtraIncome = (id: number, x: ExtraIncomeInput) => api.put<ExtraIncomeList>(`/api/extra-income/${id}/`, x);
export const deleteExtraIncome = (id: number) => api.delete<ExtraIncomeList>(`/api/extra-income/${id}/`);
