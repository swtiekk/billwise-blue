import { api } from "./client";

export interface ReportCategory {
  category: string;
  amount: number;
}

export interface ReportMonth {
  month: number; // 1-12
  total: number;
  previous_total: number; // same month, the year before
  categories: ReportCategory[]; // biggest first
}

export interface YearReport {
  year: number;
  first_year: number; // the first year with saved history (the year the household signed up, or earlier sample history)
  current_month: number | null; // set when `year` is this year
  includes_sample?: boolean; // NEW: true while demo rows from seed_sample_history are part of the numbers
  total: number;
  previous_total: number;
  months: ReportMonth[];
  changes: { category: string; this_year: number; last_year: number; change: number }[];
}

/** Panel comments #10 (year-end comparison) and #11 (spending by category per month). */
export const getYearReport = (year: number) => api.get<YearReport>(`/api/reports/?year=${year}`);