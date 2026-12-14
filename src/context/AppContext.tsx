import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppData,
  DailyTask,
  EarningSource,
  Expense,
  ExpenseCategory,
  Goal,
  GoalPeriod,
  GoldenRule,
  GoldenRuleScope,
  HealthTarget,
  Mission,
  PortfolioEarning,
  PrayerName,
  Reward,
  SourceCategory,
  TimeEntry,
} from '../types';
import { emptyData, fetchRemoteData, saveRemoteData, uid } from '../lib/storage';
import { goalPeriodKey, goldenRulePeriodKey, orderMonthKeys, parseMonthKey, toDateKey, toMonthKey } from '../lib/dates';
import {
  findBuiltInCategoryByLabel,
  rememberCustomCategory,
} from '../data/expenses';
import { DEFAULT_EARNING_SOURCES } from '../data/sources';

interface AppContextValue {
  data: AppData;
  togglePrayer: (date: string, prayer: PrayerName) => void;
  toggleSleep: (date: string) => void;
  toggleWake: (date: string) => void;
  upsertTimeEntry: (entry: Omit<TimeEntry, 'id'> & { id?: string }) => void;
  setTimeStatus: (id: string, completed: boolean | null) => void;
  deleteTimeEntry: (id: string) => void;
  addGoal: (text: string, period: GoalPeriod, date?: Date) => void;
  toggleGoal: (id: string) => void;
  deleteGoal: (id: string) => void;
  addMission: (text: string, reward: Reward) => { ok: true } | { ok: false; error: string };
  toggleMission: (id: string) => void;
  deleteMission: (id: string) => void;
  updateMissionReward: (id: string, reward: Reward) => void;
  setBirthday: (birthday: string) => void;
  addExpense: (input: {
    date: string;
    title: string;
    category: ExpenseCategory;
    customCategory?: string;
    amount: number;
    note?: string;
  }) => void;
  updateExpense: (
    id: string,
    input: {
      date: string;
      title: string;
      category: ExpenseCategory;
      customCategory?: string;
      amount: number;
      note?: string;
    },
  ) => void;
  deleteExpense: (id: string) => void;
  addCustomExpenseCategory: (name: string) => string | null;
  addDailyTask: (text: string) => void;
  toggleDailyTask: (taskId: string, date: string) => void;
  deleteDailyTask: (id: string) => void;
  addEarningSource: (name: string, category: SourceCategory) => boolean;
  updateEarningSource: (id: string, name: string) => boolean;
  deleteEarningSource: (id: string) => void;
  addGoldenRule: (
    text: string,
    scope: GoldenRuleScope,
    date?: Date,
  ) => { ok: true } | { ok: false; error: string };
  updateGoldenRule: (id: string, text: string) => boolean;
  toggleGoldenRule: (id: string) => void;
  deleteGoldenRule: (id: string) => void;
  addHealthTarget: (
    title: string,
    startMonth: string,
    endMonth: string,
  ) => boolean;
  updateHealthTarget: (
    id: string,
    title: string,
    startMonth?: string,
    endMonth?: string,
  ) => boolean;
  setHealthTargetPercent: (id: string, percent: number) => void;
  toggleHealthTarget: (id: string) => void;
  deleteHealthTarget: (id: string) => void;
  addPortfolioEarning: (
    title: string,
    category: SourceCategory,
    amount: number,
  ) => boolean;
  updatePortfolioEarning: (id: string, title: string, amount: number) => boolean;
  deletePortfolioEarning: (id: string) => void;
}

const GOLDEN_TICK_COLORS = [
  '#5fbf4a',
  '#4a90e2',
  '#f0a04b',
  '#e87ab5',
  '#9b8fd9',
  '#e85d5d',
  '#2ac3de',
];

const AppContext = createContext<AppContextValue | null>(null);

function currentSources(prev: AppData): EarningSource[] {
  return Array.isArray(prev.earningSources)
    ? prev.earningSources
    : DEFAULT_EARNING_SOURCES.map((s) => ({ ...s }));
}

function emptyRoutine(date: string) {
  return {
    date,
    prayers: {
      fazar: false,
      zohor: false,
      asar: false,
      magriv: false,
      esha: false,
    },
    sleep: false,
    wake: false,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => emptyData());
  const [ready, setReady] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const remote = await fetchRemoteData();
        if (!cancelled) {
          setData(remote);
          setHydrated(true);
          setReady(true);
        }
      } catch {
        if (!cancelled) {
          setData(emptyData());
          setHydrated(true);
          setReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      void saveRemoteData(data).catch((err) => {
        console.error('Failed to sync data', err);
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [data, hydrated]);

  const ensureRoutine = useCallback((prev: AppData, date: string) => {
    const existing = prev.routines.find((r) => r.date === date);
    if (existing) return { routines: prev.routines, routine: existing };
    const routine = emptyRoutine(date);
    return { routines: [...prev.routines, routine], routine };
  }, []);

  const togglePrayer = useCallback(
    (date: string, prayer: PrayerName) => {
      setData((prev) => {
        const { routines } = ensureRoutine(prev, date);
        return {
          ...prev,
          routines: routines.map((r) =>
            r.date === date
              ? { ...r, prayers: { ...r.prayers, [prayer]: !r.prayers[prayer] } }
              : r,
          ),
        };
      });
    },
    [ensureRoutine],
  );

  const toggleSleep = useCallback(
    (date: string) => {
      setData((prev) => {
        const { routines } = ensureRoutine(prev, date);
        return {
          ...prev,
          routines: routines.map((r) =>
            r.date === date ? { ...r, sleep: !r.sleep } : r,
          ),
        };
      });
    },
    [ensureRoutine],
  );

  const toggleWake = useCallback(
    (date: string) => {
      setData((prev) => {
        const { routines } = ensureRoutine(prev, date);
        return {
          ...prev,
          routines: routines.map((r) =>
            r.date === date ? { ...r, wake: !r.wake } : r,
          ),
        };
      });
    },
    [ensureRoutine],
  );

  const upsertTimeEntry = useCallback(
    (entry: Omit<TimeEntry, 'id'> & { id?: string }) => {
      setData((prev) => {
        if (entry.id) {
          return {
            ...prev,
            timeEntries: prev.timeEntries.map((e) =>
              e.id === entry.id ? { ...e, ...entry, id: entry.id } : e,
            ),
          };
        }
        const next: TimeEntry = {
          id: uid(),
          sourceId: entry.sourceId,
          date: entry.date,
          plannedMinutes: entry.plannedMinutes,
          completed: entry.completed ?? null,
          note: entry.note,
        };
        return { ...prev, timeEntries: [...prev.timeEntries, next] };
      });
    },
    [],
  );

  const setTimeStatus = useCallback((id: string, completed: boolean | null) => {
    setData((prev) => ({
      ...prev,
      timeEntries: prev.timeEntries.map((e) =>
        e.id === id ? { ...e, completed } : e,
      ),
    }));
  }, []);

  const deleteTimeEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      timeEntries: prev.timeEntries.filter((e) => e.id !== id),
    }));
  }, []);

  const addGoal = useCallback((text: string, period: GoalPeriod, date?: Date) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const goal: Goal = {
      id: uid(),
      text: trimmed,
      period,
      periodKey: goalPeriodKey(period, date),
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, goals: [...prev.goals, goal] }));
  }, []);

  const toggleGoal = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, completed: !g.completed } : g,
      ),
    }));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  }, []);

  const addMission = useCallback(
    (text: string, reward: Reward): { ok: true } | { ok: false; error: string } => {
      const trimmed = text.trim();
      if (!trimmed) return { ok: false, error: 'Mission text is required.' };
      if (!reward.title.trim()) return { ok: false, error: 'Reward title is required.' };

      const monthKey = toMonthKey();
      let allowed = true;
      const mission: Mission = {
        id: uid(),
        text: trimmed,
        monthKey,
        completed: false,
        reward: {
          title: reward.title.trim(),
          description: reward.description.trim(),
          images: reward.images ?? [],
        },
        createdAt: new Date().toISOString(),
      };

      setData((prev) => {
        const count = prev.missions.filter((m) => m.monthKey === monthKey).length;
        if (count >= 2) {
          allowed = false;
          return prev;
        }
        return { ...prev, missions: [...prev.missions, mission] };
      });

      if (!allowed) {
        return { ok: false, error: 'You can only create 2 missions per month.' };
      }
      return { ok: true };
    },
    [],
  );

  const toggleMission = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      missions: prev.missions.map((m) =>
        m.id === id ? { ...m, completed: !m.completed } : m,
      ),
    }));
  }, []);

  const deleteMission = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      missions: prev.missions.filter((m) => m.id !== id),
    }));
  }, []);

  const updateMissionReward = useCallback((id: string, reward: Reward) => {
    setData((prev) => ({
      ...prev,
      missions: prev.missions.map((m) =>
        m.id === id ? { ...m, reward } : m,
      ),
    }));
  }, []);

  const setBirthday = useCallback((birthday: string) => {
    setData((prev) => ({ ...prev, birthday }));
  }, []);

  const addExpense = useCallback(
    (input: {
      date: string;
      title: string;
      category: ExpenseCategory;
      customCategory?: string;
      amount: number;
      note?: string;
    }) => {
      const title = input.title.trim();
      if (!title || !input.amount || input.amount <= 0) return;
      const customCategory =
        input.category === 'other' ? input.customCategory?.trim() || undefined : undefined;
      if (input.category === 'other' && !customCategory) return;
      const expense: Expense = {
        id: uid(),
        date: input.date,
        title,
        category: input.category,
        customCategory,
        amount: input.amount,
        note: input.note?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        expenses: [expense, ...prev.expenses],
        customExpenseCategories: customCategory
          ? rememberCustomCategory(prev.customExpenseCategories, customCategory)
          : prev.customExpenseCategories ?? [],
      }));
    },
    [],
  );

  const updateExpense = useCallback(
    (
      id: string,
      input: {
        date: string;
        title: string;
        category: ExpenseCategory;
        customCategory?: string;
        amount: number;
        note?: string;
      },
    ) => {
      const title = input.title.trim();
      if (!title || !input.amount || input.amount <= 0) return;
      const customCategory =
        input.category === 'other' ? input.customCategory?.trim() || undefined : undefined;
      if (input.category === 'other' && !customCategory) return;
      setData((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === id
            ? {
                ...e,
                date: input.date,
                title,
                category: input.category,
                customCategory,
                amount: input.amount,
                note: input.note?.trim() || undefined,
              }
            : e,
        ),
        customExpenseCategories: customCategory
          ? rememberCustomCategory(prev.customExpenseCategories, customCategory)
          : prev.customExpenseCategories ?? [],
      }));
    },
    [],
  );

  const addCustomExpenseCategory = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    if (findBuiltInCategoryByLabel(trimmed)) return null;
    let saved: string | null = null;
    setData((prev) => {
      const next = rememberCustomCategory(prev.customExpenseCategories, trimmed);
      const match = next.find((item) => item.toLowerCase() === trimmed.toLowerCase());
      saved = match ?? trimmed;
      return {
        ...prev,
        customExpenseCategories: next,
      };
    });
    return saved;
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  }, []);

  const addDailyTask = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const task: DailyTask = {
      id: uid(),
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      dailyTasks: [...prev.dailyTasks, task],
    }));
  }, []);

  const toggleDailyTask = useCallback((taskId: string, date: string) => {
    setData((prev) => {
      const exists = prev.dailyTaskCompletions.some(
        (c) => c.taskId === taskId && c.date === date,
      );
      return {
        ...prev,
        dailyTaskCompletions: exists
          ? prev.dailyTaskCompletions.filter(
              (c) => !(c.taskId === taskId && c.date === date),
            )
          : [...prev.dailyTaskCompletions, { taskId, date }],
      };
    });
  }, []);

  const deleteDailyTask = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.filter((t) => t.id !== id),
      dailyTaskCompletions: prev.dailyTaskCompletions.filter(
        (c) => c.taskId !== id,
      ),
    }));
  }, []);

  const addEarningSource = useCallback((name: string, category: SourceCategory) => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    let added = false;
    setData((prev) => {
      const sources = currentSources(prev);
      const exists = sources.some(
        (s) =>
          s.category === category && s.name.toLowerCase() === trimmed.toLowerCase(),
      );
      if (exists) return prev;
      added = true;
      const source: EarningSource = {
        id: uid(),
        name: trimmed,
        category,
      };
      return { ...prev, earningSources: [...sources, source] };
    });
    return added;
  }, []);

  const updateEarningSource = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    let updated = false;
    setData((prev) => {
      const sources = currentSources(prev);
      const current = sources.find((s) => s.id === id);
      if (!current) return prev;
      const exists = sources.some(
        (s) =>
          s.id !== id &&
          s.category === current.category &&
          s.name.toLowerCase() === trimmed.toLowerCase(),
      );
      if (exists) return prev;
      updated = true;
      return {
        ...prev,
        earningSources: sources.map((s) =>
          s.id === id ? { ...s, name: trimmed } : s,
        ),
      };
    });
    return updated;
  }, []);

  const deleteEarningSource = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      earningSources: currentSources(prev).filter((s) => s.id !== id),
      timeEntries: prev.timeEntries.filter((e) => e.sourceId !== id),
    }));
  }, []);

  const addGoldenRule = useCallback(
    (
      text: string,
      scope: GoldenRuleScope,
      date?: Date,
    ): { ok: true } | { ok: false; error: string } => {
      const trimmed = text.trim();
      if (!trimmed) return { ok: false, error: 'Write a rule first.' };
      const periodKey = goldenRulePeriodKey(scope, date);
      let result: { ok: true } | { ok: false; error: string } = { ok: true };
      setData((prev) => {
        const rules = prev.goldenRules ?? [];
        if (scope === 'allTime') {
          const allTimeCount = rules.filter((r) => r.scope === 'allTime').length;
          if (allTimeCount >= 5) {
            result = {
              ok: false,
              error: 'Keep all-time golden rules to five.',
            };
            return prev;
          }
        }
        const color =
          GOLDEN_TICK_COLORS[rules.length % GOLDEN_TICK_COLORS.length];
        const rule: GoldenRule = {
          id: uid(),
          text: trimmed,
          scope,
          periodKey,
          completed: false,
          color,
          createdAt: new Date().toISOString(),
        };
        return { ...prev, goldenRules: [...rules, rule] };
      });
      return result;
    },
    [],
  );

  const updateGoldenRule = useCallback((id: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return false;
    let updated = false;
    setData((prev) => {
      const rules = prev.goldenRules ?? [];
      if (!rules.some((r) => r.id === id)) return prev;
      updated = true;
      return {
        ...prev,
        goldenRules: rules.map((r) =>
          r.id === id ? { ...r, text: trimmed } : r,
        ),
      };
    });
    return updated;
  }, []);

  const toggleGoldenRule = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      goldenRules: (prev.goldenRules ?? []).map((r) =>
        r.id === id ? { ...r, completed: !r.completed } : r,
      ),
    }));
  }, []);

  const deleteGoldenRule = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      goldenRules: (prev.goldenRules ?? []).filter((r) => r.id !== id),
    }));
  }, []);

  const addHealthTarget = useCallback(
    (title: string, startMonth: string, endMonth: string) => {
      const trimmed = title.trim();
      if (!trimmed) return false;
      const start = parseMonthKey(startMonth);
      const end = parseMonthKey(endMonth, start);
      const [from, to] = orderMonthKeys(start, end);
      setData((prev) => {
        const targets = prev.healthTargets ?? [];
        const target: HealthTarget = {
          id: uid(),
          title: trimmed,
          percent: 0,
          color: GOLDEN_TICK_COLORS[targets.length % GOLDEN_TICK_COLORS.length],
          createdAt: new Date().toISOString(),
          startMonth: from,
          endMonth: to,
        };
        return { ...prev, healthTargets: [...targets, target] };
      });
      return true;
    },
    [],
  );

  const updateHealthTarget = useCallback(
    (id: string, title: string, startMonth?: string, endMonth?: string) => {
      const trimmed = title.trim();
      if (!trimmed) return false;
      let updated = false;
      setData((prev) => {
        const targets = prev.healthTargets ?? [];
        const current = targets.find((t) => t.id === id);
        if (!current) return prev;
        updated = true;
        const start = parseMonthKey(startMonth ?? current.startMonth, current.startMonth);
        const end = parseMonthKey(endMonth ?? current.endMonth, current.endMonth);
        const [from, to] = orderMonthKeys(start, end);
        return {
          ...prev,
          healthTargets: targets.map((t) =>
            t.id === id
              ? { ...t, title: trimmed, startMonth: from, endMonth: to }
              : t,
          ),
        };
      });
      return updated;
    },
    [],
  );

  const setHealthTargetPercent = useCallback((id: string, percent: number) => {
    const next = Math.min(100, Math.max(0, Math.round(percent)));
    setData((prev) => ({
      ...prev,
      healthTargets: (prev.healthTargets ?? []).map((t) =>
        t.id === id ? { ...t, percent: next } : t,
      ),
    }));
  }, []);

  const toggleHealthTarget = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      healthTargets: (prev.healthTargets ?? []).map((t) =>
        t.id === id
          ? { ...t, percent: t.percent >= 100 ? 0 : 100 }
          : t,
      ),
    }));
  }, []);

  const deleteHealthTarget = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      healthTargets: (prev.healthTargets ?? []).filter((t) => t.id !== id),
    }));
  }, []);

  const addPortfolioEarning = useCallback(
    (title: string, category: SourceCategory, amount: number) => {
      const trimmed = title.trim();
      const value = Math.round(Number(amount));
      if (!trimmed || !Number.isFinite(value) || value < 0) return false;
      setData((prev) => {
        const items = prev.portfolioEarnings ?? [];
        const item: PortfolioEarning = {
          id: uid(),
          title: trimmed,
          category,
          amount: value,
          color: GOLDEN_TICK_COLORS[items.length % GOLDEN_TICK_COLORS.length],
          createdAt: new Date().toISOString(),
        };
        return { ...prev, portfolioEarnings: [...items, item] };
      });
      return true;
    },
    [],
  );

  const updatePortfolioEarning = useCallback(
    (id: string, title: string, amount: number) => {
      const trimmed = title.trim();
      const value = Math.round(Number(amount));
      if (!trimmed || !Number.isFinite(value) || value < 0) return false;
      let updated = false;
      setData((prev) => {
        const items = prev.portfolioEarnings ?? [];
        if (!items.some((e) => e.id === id)) return prev;
        updated = true;
        return {
          ...prev,
          portfolioEarnings: items.map((e) =>
            e.id === id ? { ...e, title: trimmed, amount: value } : e,
          ),
        };
      });
      return updated;
    },
    [],
  );

  const deletePortfolioEarning = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      portfolioEarnings: (prev.portfolioEarnings ?? []).filter((e) => e.id !== id),
    }));
  }, []);

  // Ensure today's routine exists on load
  useEffect(() => {
    const today = toDateKey();
    setData((prev) => {
      if (prev.routines.some((r) => r.date === today)) return prev;
      return { ...prev, routines: [...prev.routines, emptyRoutine(today)] };
    });
  }, []);

  const value = useMemo(
    () => ({
      data,
      togglePrayer,
      toggleSleep,
      toggleWake,
      upsertTimeEntry,
      setTimeStatus,
      deleteTimeEntry,
      addGoal,
      toggleGoal,
      deleteGoal,
      addMission,
      toggleMission,
      deleteMission,
      updateMissionReward,
      setBirthday,
      addExpense,
      updateExpense,
      deleteExpense,
      addCustomExpenseCategory,
      addDailyTask,
      toggleDailyTask,
      deleteDailyTask,
      addEarningSource,
      updateEarningSource,
      deleteEarningSource,
      addGoldenRule,
      updateGoldenRule,
      toggleGoldenRule,
      deleteGoldenRule,
      addHealthTarget,
      updateHealthTarget,
      setHealthTargetPercent,
      toggleHealthTarget,
      deleteHealthTarget,
      addPortfolioEarning,
      updatePortfolioEarning,
      deletePortfolioEarning,
    }),
    [
      data,
      togglePrayer,
      toggleSleep,
      toggleWake,
      upsertTimeEntry,
      setTimeStatus,
      deleteTimeEntry,
      addGoal,
      toggleGoal,
      deleteGoal,
      addMission,
      toggleMission,
      deleteMission,
      updateMissionReward,
      setBirthday,
      addExpense,
      updateExpense,
      deleteExpense,
      addCustomExpenseCategory,
      addDailyTask,
      toggleDailyTask,
      deleteDailyTask,
      addEarningSource,
      updateEarningSource,
      deleteEarningSource,
      addGoldenRule,
      updateGoldenRule,
      toggleGoldenRule,
      deleteGoldenRule,
      addHealthTarget,
      updateHealthTarget,
      setHealthTargetPercent,
      toggleHealthTarget,
      deleteHealthTarget,
      addPortfolioEarning,
      updatePortfolioEarning,
      deletePortfolioEarning,
    ],
  );

  if (!ready) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-brand-mark">Loading your data…</div>
        </div>
      </div>
    );
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
