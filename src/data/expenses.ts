import type { Expense, ExpenseCategory } from '../types';

export const EXPENSE_CATEGORIES: {
  id: ExpenseCategory;
  label: string;
  color: string;
}[] = [
  { id: 'personal', label: 'Personal Cost', color: '#5fbf4a' },
  { id: 'hatBazar', label: 'HatBazar', color: '#f0a04b' },
  { id: 'healthcare', label: 'HealthCare', color: '#e85d5d' },
  { id: 'houseRent', label: 'House Rent', color: '#5bb8c4' },
  { id: 'utility', label: 'Utility Bills', color: '#9b8fd9' },
  { id: 'selfImprovement', label: 'Self Improvement', color: '#3d8f2e' },
  { id: 'travel', label: 'Travel & Tours', color: '#4a90e2' },
  { id: 'entertainment', label: 'Entertainment', color: '#e87ab5' },
  { id: 'other', label: 'Other', color: '#95a59c' },
];

const CUSTOM_COLORS = [
  '#7aa2f7',
  '#e0af68',
  '#bb9af7',
  '#ff9e64',
  '#2ac3de',
  '#9ece6a',
  '#f7768e',
  '#c0caf5',
];

export const CUSTOM_CATEGORY_VALUE_PREFIX = 'custom:';

export function expenseCategoryLabel(id: ExpenseCategory): string {
  return EXPENSE_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export function expenseCategoryColor(id: ExpenseCategory): string {
  return EXPENSE_CATEGORIES.find((c) => c.id === id)?.color ?? '#95a59c';
}

export function customCategoryColor(name: string): string {
  const key = name.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CUSTOM_COLORS[Math.abs(hash) % CUSTOM_COLORS.length];
}

export function expenseDisplayLabel(expense: Expense): string {
  if (expense.category === 'other' && expense.customCategory?.trim()) {
    return expense.customCategory.trim();
  }
  return expenseCategoryLabel(expense.category);
}

export function expenseDisplayColor(expense: Expense): string {
  if (expense.category === 'other' && expense.customCategory?.trim()) {
    return customCategoryColor(expense.customCategory);
  }
  return expenseCategoryColor(expense.category);
}

export function expenseGroupKey(expense: Expense): string {
  if (expense.category === 'other' && expense.customCategory?.trim()) {
    return `${CUSTOM_CATEGORY_VALUE_PREFIX}${expense.customCategory.trim().toLowerCase()}`;
  }
  return expense.category;
}

export function toCustomCategoryValue(name: string): string {
  return `${CUSTOM_CATEGORY_VALUE_PREFIX}${name}`;
}

export function fromCustomCategoryValue(value: string): string | null {
  if (!value.startsWith(CUSTOM_CATEGORY_VALUE_PREFIX)) return null;
  return value.slice(CUSTOM_CATEGORY_VALUE_PREFIX.length);
}

export function findBuiltInCategoryByLabel(label: string): ExpenseCategory | undefined {
  const key = label.trim().toLowerCase();
  return EXPENSE_CATEGORIES.find(
    (c) => c.id !== 'other' && c.label.toLowerCase() === key,
  )?.id;
}

export function rememberCustomCategory(list: string[] | undefined, name: string): string[] {
  const source = Array.isArray(list) ? list : [];
  const trimmed = name.trim();
  if (!trimmed) return source;
  if (findBuiltInCategoryByLabel(trimmed)) return source;
  const key = trimmed.toLowerCase();
  if (source.some((item) => item.toLowerCase() === key)) return source;
  return [...source, trimmed].sort((a, b) => a.localeCompare(b));
}

export function mergeCustomCategories(
  saved: string[] | undefined,
  expenses: Expense[],
): string[] {
  let next = Array.isArray(saved) ? [...saved] : [];
  for (const expense of expenses) {
    if (expense.category === 'other' && expense.customCategory) {
      next = rememberCustomCategory(next, expense.customCategory);
    }
  }
  return next.sort((a, b) => a.localeCompare(b));
}

export function formatTaka(amount: number): string {
  return `৳${amount.toLocaleString('en-BD', { maximumFractionDigits: 0 })}`;
}
