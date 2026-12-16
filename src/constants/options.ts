// Housing is only about rent: does the household pay rent or not?
// Living in a parent's house, or owning a house (even one still being paid off with a housing loan),
// is "Not renting". A housing loan is not rent; it is added as a Loan bill instead.
export const HOUSING_TYPES = ["Renting", "Not renting"];

/** Older saved households may still say "Own House" / "With Relatives"; both mean not renting. */
export function normalizeHousing(h: string | null | undefined): string {
  if (!h) return "";
  return h === "Renting" ? "Renting" : "Not renting";
}

// A dependent is just a relationship. They are automatically dependents of the household's earners,
// so there is no name to type and no earner to link.
// Relationship to the account owner (panel comments #4-#6). A spouse who works is added as an earner,
// a spouse who doesn't as a dependent. The account owner is always the first earner ("Self").
export const DEPENDENT_RELATIONSHIPS = ["Spouse", "Child", "Parent", "Grandparent", "Sibling", "Other relative"];
export const EARNER_RELATIONSHIPS = ["Spouse", "Child", "Parent", "Sibling", "Other relative"];
// Food and transport can be entered per day, week or month (panel comment #8).
// The backend always gets the per-day amount; a month counts as 30 days.
export const EXPENSE_PERIODS = ["Per day", "Per week", "Per month"] as const;
export type ExpensePeriod = (typeof EXPENSE_PERIODS)[number];
const PERIOD_DAYS: Record<ExpensePeriod, number> = { "Per day": 1, "Per week": 7, "Per month": 30 };
const PERIOD_KEY: Record<ExpensePeriod, "day" | "week" | "month"> = { "Per day": "day", "Per week": "week", "Per month": "month" };

/** Amount entered for a period -> amount per day (2 decimals). */
export const toPerDay = (amount: string | number, period: ExpensePeriod) =>
  Math.round((Number(amount) / PERIOD_DAYS[period]) * 100) / 100;

/** Stored per-day amount -> the amount for the period it was entered in (whole pesos for week/month). */
export const fromPerDay = (perDay: string | number, period: ExpensePeriod) => {
  const v = Number(perDay) * PERIOD_DAYS[period];
  return period === "Per day" ? v : Math.round(v);
};

export const periodKey = (p: ExpensePeriod) => PERIOD_KEY[p];
export const periodFromKey = (k?: string | null): ExpensePeriod =>
  k === "week" ? "Per week" : k === "month" ? "Per month" : "Per day";

export const OWNER_RELATIONSHIP = "Self";
/** Only for dependents saved before relationships were stored (older households kept just a count). */
export const LEGACY_DEPENDENT_RELATIONSHIP = "Dependent";


export const FREQUENCIES = ["Weekly", "Twice a month", "Monthly"];

/** Old saved data may say "Bi-monthly"; it always meant twice a month. */
export function normalizeFrequency(f: string | null | undefined): string {
  if (f && FREQUENCIES.includes(f)) return f;
  const t = (f ?? "").toLowerCase();
  if (t.includes("week")) return "Weekly";
  if (t.includes("bi") || t.includes("twice") || t.includes("semi")) return "Twice a month";
  return "Monthly";
}

// Payday schedule. Weekday numbers match the API: 0 = Monday ... 6 = Sunday.
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const END_OF_MONTH = 31;

const ordinal = (n: number) => {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
};
export const dayLabel = (d: number) => (d === END_OF_MONTH ? "End of month" : ordinal(d));
export const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => dayLabel(i + 1));
export const dayFromLabel = (label: string) => DAY_OPTIONS.indexOf(label) + 1;

export const PAYDAY_PRESETS = [
  { label: "Kinsenas / Katapusan (15th & end of month)", days: [15, END_OF_MONTH] },
];

/** The question changes with how often the person is paid. */
export const INCOME_QUESTION: Record<string, string> = {
  Weekly: "How much do you receive every week?",
  "Twice a month": "How much do you receive each payday?",
  Monthly: "How much do you receive every month?",
};

// Income is one exact amount per payday (panel comment #9), typed by the user.
// The backend saves it in Income.income_amount (a decimal).

/** "15000" -> 15000 for Income.income_amount; null when it isn't a valid amount. */
export function incomeToAmount(amount: string): number | null {
  const n = Number(String(amount).replace(/[,\s]/g, ""));
  return amount.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : null;
}

/** "15000.00" from the backend -> "15000" for the text field. */
export function incomeFromAmount(value: string | number | null | undefined): string {
  if (value == null || String(value).trim() === "") return "";
  const n = Number(value);
  return Number.isFinite(n) ? String(Math.round(n * 100) / 100) : "";
}

// Names line up with the keywords in classify_bill() on the backend
// (electric / water / rent / loan / internet / subscription / shopping / entertainment).
// There is no Groceries or Gas category: food and transport are daily costs collected in setup
// ("What do you spend each day?"), so they are not bills. A one-off purchase with no due date goes in Other.
// GCash-style categories. Each one belongs to a rule group in the backend (classify_bill):
//   Essential:     Electricity, Water, Real Estate, Loans, Credit Cards
//   Important:     Cable/Internet (incl. streaming), Telecoms, Insurance, Healthcare, Schools, Transportation
//   Discretionary: Others (shopping, entertainment and anything else)
// Bills saved under the old names (Rent, Loan, Internet, Subscription, Phone, Other ...) are renamed by the
// backend migration 0022 and keep the same rule group.
export const BILL_CATEGORIES = [
  "Electricity", "Water", "Real Estate", "Loans", "Credit Cards", "Cable/Internet",
  "Telecoms", "Insurance", "Healthcare", "Schools", "Transportation", "Others",
];

/** Common government and housing loans in the Philippines, offered under Loan even if the server list lacks them. */
export const COMMON_LOAN_BILLERS = ["SSS Loan", "Pag-IBIG Loan", "GSIS Loan", "Pag-IBIG Housing Loan"];

export const QUICK_ADD_CATEGORIES = ["Electricity", "Water", "Cable/Internet", "Real Estate", "Loans", "Telecoms"];
