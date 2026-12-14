export type SourceCategory = 'active' | 'passive' | 'software';

export interface EarningSource {
  id: string;
  name: string;
  category: SourceCategory;
}

export type DatePeriod =
  | 'today'
  | 'yesterday'
  | 'thisWeek'
  | 'thisMonth'
  | 'thisYear'
  | 'selectYear';

export type ExpenseViewPeriod =
  | 'today'
  | 'yesterday'
  | 'thisWeek'
  | 'thisMonth'
  | 'thisYear'
  | 'select';

export type ExpenseSelectMode = 'date' | 'month' | 'year';

export type ExpenseCategory =
  | 'personal'
  | 'hatBazar'
  | 'healthcare'
  | 'houseRent'
  | 'utility'
  | 'selfImprovement'
  | 'travel'
  | 'entertainment'
  | 'other';

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: ExpenseCategory;
  /** Used when category is `other` — the name the user typed and saved */
  customCategory?: string;
  amount: number;
  note?: string;
  createdAt: string;
}

export type PrayerName = 'fazar' | 'zohor' | 'asar' | 'magriv' | 'esha';

export interface DailyRoutine {
  date: string; // YYYY-MM-DD
  prayers: Record<PrayerName, boolean>;
  sleep: boolean; // slept by 10:30 PM
  wake: boolean; // woke at 5:30 AM
}

export interface TimeEntry {
  id: string;
  sourceId: string;
  date: string; // YYYY-MM-DD
  plannedMinutes: number;
  completed: boolean | null; // true = tick, false = cross, null = unset
  note?: string;
}

export type GoalPeriod = 'week' | 'month' | 'year';

export interface Goal {
  id: string;
  text: string;
  period: GoalPeriod;
  periodKey: string; // week: Friday start yyyy-MM-dd; month: yyyy-MM; year: yyyy
  completed: boolean;
  createdAt: string;
}

export interface Reward {
  title: string;
  description: string;
  images: string[];
  /** @deprecated use images — kept for older localStorage data */
  imageDataUrl?: string;
}

export interface Mission {
  id: string;
  text: string;
  monthKey: string; // YYYY-MM
  completed: boolean;
  reward: Reward;
  createdAt: string;
}

/** Recurring everyday checklist item */
export interface DailyTask {
  id: string;
  text: string;
  createdAt: string;
}

/** Marks a daily task complete for a specific date */
export interface DailyTaskCompletion {
  taskId: string;
  date: string; // YYYY-MM-DD
}

export type GoldenRuleScope = 'allTime' | 'week' | 'month' | 'year';

export interface GoldenRule {
  id: string;
  text: string;
  scope: GoldenRuleScope;
  /** all | Friday start yyyy-MM-dd | yyyy-MM | yyyy */
  periodKey: string;
  completed: boolean;
  color: string;
  createdAt: string;
}

export interface HealthTarget {
  id: string;
  title: string;
  /** 0–100 how much of this target is achieved */
  percent: number;
  color: string;
  createdAt: string;
  /** yyyy-MM inclusive */
  startMonth: string;
  /** yyyy-MM inclusive */
  endMonth: string;
}

export interface PortfolioEarning {
  id: string;
  title: string;
  category: SourceCategory;
  /** Amount in BDT */
  amount: number;
  color: string;
  createdAt: string;
}

export interface AppData {
  routines: DailyRoutine[];
  timeEntries: TimeEntry[];
  goals: Goal[];
  missions: Mission[];
  expenses: Expense[];
  customExpenseCategories: string[];
  dailyTasks: DailyTask[];
  dailyTaskCompletions: DailyTaskCompletion[];
  earningSources: EarningSource[];
  goldenRules: GoldenRule[];
  healthTargets: HealthTarget[];
  portfolioEarnings: PortfolioEarning[];
  /** YYYY-MM-DD */
  birthday: string;
}
