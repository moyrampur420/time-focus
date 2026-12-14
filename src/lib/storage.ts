import type {
  AppData,
  EarningSource,
  Expense,
  GoldenRule,
  HealthTarget,
  PortfolioEarning,
} from '../types';
import { mergeCustomCategories } from '../data/expenses';
import { DEFAULT_EARNING_SOURCES } from '../data/sources';
import { orderMonthKeys, parseMonthKey, toMonthKey } from './dates';
import { normalizeReward } from './rewards';

function normalizeEarningSource(source: EarningSource): EarningSource | null {
  if (!source || typeof source.id !== 'string' || typeof source.name !== 'string') {
    return null;
  }
  if (
    source.category !== 'active' &&
    source.category !== 'passive' &&
    source.category !== 'software'
  ) {
    return null;
  }
  const name = source.name.trim();
  if (!name) return null;
  return { id: source.id, name, category: source.category };
}

function normalizeExpense(expense: Expense): Expense {
  const custom =
    expense.category === 'other' && typeof expense.customCategory === 'string'
      ? expense.customCategory.trim()
      : '';
  return {
    ...expense,
    title: typeof expense.title === 'string' ? expense.title : '',
    customCategory: custom || undefined,
  };
}

function normalizeGoldenRule(rule: GoldenRule): GoldenRule | null {
  if (!rule || typeof rule.id !== 'string' || typeof rule.text !== 'string') {
    return null;
  }
  const text = rule.text.trim();
  if (!text) return null;
  const scopes = ['allTime', 'week', 'month', 'year'] as const;
  if (!scopes.includes(rule.scope)) return null;
  return {
    id: rule.id,
    text,
    scope: rule.scope,
    periodKey: typeof rule.periodKey === 'string' ? rule.periodKey : 'all',
    completed: Boolean(rule.completed),
    color: typeof rule.color === 'string' && rule.color ? rule.color : '#5fbf4a',
    createdAt: rule.createdAt || new Date().toISOString(),
  };
}

function monthFromCreatedAt(createdAt: string): string {
  const parsed = Date.parse(createdAt);
  if (Number.isNaN(parsed)) return toMonthKey();
  return toMonthKey(new Date(parsed));
}

function normalizeHealthTarget(target: HealthTarget): HealthTarget | null {
  if (!target || typeof target.id !== 'string' || typeof target.title !== 'string') {
    return null;
  }
  const title = target.title.trim();
  if (!title) return null;
  const raw = Number(target.percent);
  const percent = Number.isFinite(raw) ? Math.min(100, Math.max(0, Math.round(raw))) : 0;
  const createdAt = target.createdAt || new Date().toISOString();
  const fallbackMonth = monthFromCreatedAt(createdAt);
  const start = parseMonthKey(target.startMonth, fallbackMonth);
  const end = parseMonthKey(target.endMonth, start);
  const [startMonth, endMonth] = orderMonthKeys(start, end);
  return {
    id: target.id,
    title,
    percent,
    color: typeof target.color === 'string' && target.color ? target.color : '#5fbf4a',
    createdAt,
    startMonth,
    endMonth,
  };
}

function normalizePortfolioEarning(
  earning: PortfolioEarning,
): PortfolioEarning | null {
  if (!earning || typeof earning.id !== 'string' || typeof earning.title !== 'string') {
    return null;
  }
  const title = earning.title.trim();
  if (!title) return null;
  if (
    earning.category !== 'active' &&
    earning.category !== 'passive' &&
    earning.category !== 'software'
  ) {
    return null;
  }
  const raw = Number(earning.amount);
  const amount = Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
  return {
    id: earning.id,
    title,
    category: earning.category,
    amount,
    color: typeof earning.color === 'string' && earning.color ? earning.color : '#5fbf4a',
    createdAt: earning.createdAt || new Date().toISOString(),
  };
}

const STORAGE_KEY = 'salman-time-management-v1';

export const DEFAULT_BIRTHDAY = '1997-05-01';

const EMPTY: AppData = {
  routines: [],
  timeEntries: [],
  goals: [],
  missions: [],
  expenses: [],
  customExpenseCategories: [],
  dailyTasks: [],
  dailyTaskCompletions: [],
  earningSources: DEFAULT_EARNING_SOURCES.map((s) => ({ ...s })),
  goldenRules: [],
  healthTargets: [],
  portfolioEarnings: [],
  birthday: DEFAULT_BIRTHDAY,
};

export function emptyData(): AppData {
  return {
    ...EMPTY,
    earningSources: DEFAULT_EARNING_SOURCES.map((s) => ({ ...s })),
  };
}

export function normalizeAppData(parsed: Partial<AppData> | null | undefined): AppData {
  if (!parsed || typeof parsed !== 'object') return emptyData();
  const expenses = (parsed.expenses ?? []).map(normalizeExpense);
  return {
    routines: parsed.routines ?? [],
    timeEntries: parsed.timeEntries ?? [],
    goals: parsed.goals ?? [],
    missions: (parsed.missions ?? []).map((m) => ({
      ...m,
      reward: normalizeReward(m.reward),
    })),
    expenses,
    customExpenseCategories: mergeCustomCategories(
      parsed.customExpenseCategories,
      expenses,
    ),
    dailyTasks: parsed.dailyTasks ?? [],
    dailyTaskCompletions: parsed.dailyTaskCompletions ?? [],
    earningSources: Array.isArray(parsed.earningSources)
      ? parsed.earningSources
          .map(normalizeEarningSource)
          .filter((s): s is EarningSource => s !== null)
      : DEFAULT_EARNING_SOURCES.map((s) => ({ ...s })),
    goldenRules: Array.isArray(parsed.goldenRules)
      ? parsed.goldenRules
          .map(normalizeGoldenRule)
          .filter((r): r is GoldenRule => r !== null)
      : [],
    healthTargets: Array.isArray(parsed.healthTargets)
      ? parsed.healthTargets
          .map(normalizeHealthTarget)
          .filter((t): t is HealthTarget => t !== null)
      : [],
    portfolioEarnings: Array.isArray(parsed.portfolioEarnings)
      ? parsed.portfolioEarnings
          .map(normalizePortfolioEarning)
          .filter((e): e is PortfolioEarning => e !== null)
      : [],
    birthday: parsed.birthday || DEFAULT_BIRTHDAY,
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return normalizeAppData(JSON.parse(raw) as AppData);
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export async function fetchRemoteData(): Promise<AppData> {
  const res = await fetch('/api/data', { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to load remote data');
  return normalizeAppData((await res.json()) as AppData);
}

export async function saveRemoteData(data: AppData): Promise<void> {
  const res = await fetch('/api/data', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to save remote data');
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
