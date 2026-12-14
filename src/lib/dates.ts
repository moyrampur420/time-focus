import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  startOfDay,
  subDays,
  addDays,
  parseISO,
  isWithinInterval,
  isSameDay,
  getISOWeek,
  getYear,
  differenceInYears,
  differenceInMonths,
  differenceInDays,
  addYears,
  addMonths,
} from 'date-fns';
import type {
  DatePeriod,
  ExpenseSelectMode,
  ExpenseViewPeriod,
  GoalPeriod,
  GoldenRuleScope,
} from '../types';

export function toDateKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function toMonthKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM');
}

export function toWeekKey(date: Date = new Date()): string {
  const year = getYear(date);
  const week = getISOWeek(date);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

export function toYearKey(date: Date = new Date()): string {
  return format(date, 'yyyy');
}

/** Goal weeks run Friday → next Friday. */
export const GOAL_WEEK_STARTS_ON = 5 as const;

export function startOfFridayWeek(date: Date = new Date()): Date {
  return startOfWeek(date, { weekStartsOn: GOAL_WEEK_STARTS_ON });
}

export function endOfFridayWeek(date: Date = new Date()): Date {
  return endOfWeek(date, { weekStartsOn: GOAL_WEEK_STARTS_ON });
}

export function toFridayWeekKey(date: Date = new Date()): string {
  return toDateKey(startOfFridayWeek(date));
}

export function getFridayWeekRange(date: Date = new Date()): {
  start: Date;
  end: Date;
  nextFriday: Date;
  label: string;
  longLabel: string;
} {
  const start = startOfFridayWeek(date);
  const end = endOfFridayWeek(date);
  const nextFriday = addDays(start, 7);
  return {
    start,
    end,
    nextFriday,
    label: `${format(start, 'MMM d')} – ${format(nextFriday, 'MMM d, yyyy')}`,
    longLabel: `${format(start, 'EEE, MMM d')} – ${format(nextFriday, 'EEE, MMM d, yyyy')}`,
  };
}

export function goalPeriodKey(period: GoalPeriod, date: Date = new Date()): string {
  if (period === 'week') return toFridayWeekKey(date);
  if (period === 'month') return toMonthKey(date);
  return toYearKey(date);
}

export function goldenRulePeriodKey(
  scope: GoldenRuleScope,
  date: Date = new Date(),
): string {
  if (scope === 'allTime') return 'all';
  if (scope === 'week') return toFridayWeekKey(date);
  if (scope === 'month') return toMonthKey(date);
  return toYearKey(date);
}

export function goalMatchesPeriod(
  goal: { period: GoalPeriod; periodKey: string },
  period: GoalPeriod,
  date: Date = new Date(),
): boolean {
  if (goal.period !== period) return false;
  const key = goalPeriodKey(period, date);
  if (goal.periodKey === key) return true;
  // Older weekly goals used ISO week keys (Monday-based).
  if (period === 'week' && /^\d{4}-W\d{2}$/.test(goal.periodKey)) {
    return goal.periodKey === toWeekKey(date);
  }
  return false;
}

export function getPeriodRange(
  period: DatePeriod,
  selectedYear?: number,
): { start: Date; end: Date; label: string } {
  const now = new Date();

  switch (period) {
    case 'today': {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return { start, end: start, label: format(start, 'EEEE, MMMM d, yyyy') };
    }
    case 'yesterday': {
      const d = subDays(now, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      return { start, end: start, label: format(start, 'EEEE, MMMM d, yyyy') };
    }
    case 'thisWeek': {
      const start = startOfWeek(now, { weekStartsOn: 6 }); // Saturday start (BD)
      const end = endOfWeek(now, { weekStartsOn: 6 });
      return {
        start,
        end,
        label: `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`,
      };
    }
    case 'thisMonth': {
      const start = startOfMonth(now);
      const end = endOfMonth(now);
      return { start, end, label: format(now, 'MMMM yyyy') };
    }
    case 'thisYear': {
      const start = startOfYear(now);
      const end = endOfYear(now);
      return { start, end, label: format(now, 'yyyy') };
    }
    case 'selectYear': {
      const year = selectedYear ?? now.getFullYear();
      const start = new Date(year, 0, 1);
      const end = new Date(year, 11, 31);
      return { start, end, label: String(year) };
    }
  }
}

export function getExpensePeriodRange(
  period: ExpenseViewPeriod,
  options: {
    selectMode: ExpenseSelectMode;
    selectedDate: string;
    selectedMonth: string;
    selectedYear: number;
  },
): { start: Date; end: Date; label: string } {
  if (period !== 'select') {
    const mapped: DatePeriod =
      period === 'today'
        ? 'today'
        : period === 'yesterday'
          ? 'yesterday'
          : period === 'thisWeek'
            ? 'thisWeek'
            : period === 'thisMonth'
              ? 'thisMonth'
              : 'thisYear';
    return getPeriodRange(mapped);
  }

  const { selectMode, selectedDate, selectedMonth, selectedYear } = options;

  if (selectMode === 'date') {
    const d = parseISO(selectedDate);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return { start, end: start, label: format(start, 'EEEE, MMMM d, yyyy') };
  }

  if (selectMode === 'month') {
    const [y, m] = selectedMonth.split('-').map(Number);
    const start = new Date(y, m - 1, 1);
    const end = endOfMonth(start);
    return { start, end, label: format(start, 'MMMM yyyy') };
  }

  const start = new Date(selectedYear, 0, 1);
  const end = new Date(selectedYear, 11, 31);
  return { start, end, label: String(selectedYear) };
}

export function isDateInRange(dateKey: string, start: Date, end: Date): boolean {
  const d = parseISO(dateKey);
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59);
  return isWithinInterval(d, { start: startDay, end: endDay });
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function eachDayKeys(start: Date, end: Date): string[] {
  const keys: string[] = [];
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  while (cur <= last) {
    keys.push(toDateKey(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return keys;
}

export function parseBirthday(dateKey: string): Date {
  const d = parseISO(dateKey);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Exact calendar age as years, months, and days. */
export function getAgeParts(birthday: Date, today: Date = new Date()) {
  const end = startOfDay(today);
  const start = startOfDay(birthday);
  if (end < start) return { years: 0, months: 0, days: 0 };

  const years = differenceInYears(end, start);
  const afterYears = addYears(start, years);
  const months = differenceInMonths(end, afterYears);
  const afterMonths = addMonths(afterYears, months);
  const days = differenceInDays(end, afterMonths);
  return { years, months, days };
}

export function getNextBirthday(birthday: Date, today: Date = new Date()) {
  const now = startOfDay(today);
  const birth = startOfDay(birthday);
  let next = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
  if (next < now) {
    next = new Date(now.getFullYear() + 1, birth.getMonth(), birth.getDate());
  }
  const daysLeft = differenceInDays(next, now);
  const turningAge = differenceInYears(next, birth);
  const isToday = isSameDay(next, now);
  return { next, daysLeft, turningAge, isToday };
}

export function daysUntilAge(
  birthday: Date,
  targetAge: number,
  today: Date = new Date(),
): number {
  const target = addYears(startOfDay(birthday), targetAge);
  return differenceInDays(target, startOfDay(today));
}

const MONTH_KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isMonthKey(value: string): boolean {
  return MONTH_KEY_RE.test(value);
}

export function parseMonthKey(value: unknown, fallback = toMonthKey()): string {
  if (typeof value === 'string' && isMonthKey(value)) return value;
  return fallback;
}

export function orderMonthKeys(a: string, b: string): [string, string] {
  return a <= b ? [a, b] : [b, a];
}

export function formatMonthLabel(monthKey: string): string {
  return format(parseISO(`${monthKey}-01`), 'MMMM yyyy');
}

export function formatMonthRange(startMonth: string, endMonth: string): string {
  const [start, end] = orderMonthKeys(startMonth, endMonth);
  if (start === end) return formatMonthLabel(start);
  return `${formatMonthLabel(start)} – ${formatMonthLabel(end)}`;
}

export function monthRangeIncludes(
  startMonth: string,
  endMonth: string,
  monthKey: string,
): boolean {
  const [start, end] = orderMonthKeys(startMonth, endMonth);
  return start <= monthKey && end >= monthKey;
}
