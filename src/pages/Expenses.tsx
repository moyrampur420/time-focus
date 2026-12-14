import { useMemo, useState, type FormEvent } from 'react';
import { format, subMonths } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookmarkPlus, Pencil, Plus, Receipt, Search, Trash2, Wallet, X } from 'lucide-react';
import { ExpenseDateFilter } from '../components/ExpenseDateFilter';
import { useApp } from '../context/AppContext';
import {
  EXPENSE_CATEGORIES,
  expenseDisplayColor,
  expenseDisplayLabel,
  expenseGroupKey,
  findBuiltInCategoryByLabel,
  formatTaka,
  fromCustomCategoryValue,
  toCustomCategoryValue,
} from '../data/expenses';
import {
  eachDayKeys,
  getExpensePeriodRange,
  getPeriodRange,
  isDateInRange,
  toDateKey,
  toMonthKey,
} from '../lib/dates';
import type {
  Expense,
  ExpenseCategory,
  ExpenseSelectMode,
  ExpenseViewPeriod,
} from '../types';

const CHART_GRID = 'rgba(21, 37, 31, 0.08)';
const CHART_AXIS = '#95a59c';
const CHART_TOOLTIP = {
  background: '#ffffff',
  border: '1px solid rgba(21, 37, 31, 0.1)',
  borderRadius: 12,
  color: '#1a2e24',
  boxShadow: '0 8px 24px rgba(21, 37, 31, 0.08)',
};

export function Expenses() {
  const { data, addExpense, updateExpense, deleteExpense, addCustomExpenseCategory } = useApp();

  const [period, setPeriod] = useState<ExpenseViewPeriod>('today');
  const [selectMode, setSelectMode] = useState<ExpenseSelectMode>('date');
  const [selectedDate, setSelectedDate] = useState(toDateKey());
  const [selectedMonth, setSelectedMonth] = useState(toMonthKey());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formDate, setFormDate] = useState(toDateKey());
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('personal');
  const [customCategory, setCustomCategory] = useState('');
  const [creatingCustom, setCreatingCustom] = useState(false);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');

  const range = useMemo(
    () =>
      getExpensePeriodRange(period, {
        selectMode,
        selectedDate,
        selectedMonth,
        selectedYear,
      }),
    [period, selectMode, selectedDate, selectedMonth, selectedYear],
  );

  const monthRange = useMemo(() => getPeriodRange('thisMonth'), []);
  const lastMonthRange = useMemo(() => {
    const last = subMonths(new Date(), 1);
    return {
      start: new Date(last.getFullYear(), last.getMonth(), 1),
      end: new Date(last.getFullYear(), last.getMonth() + 1, 0),
      label: format(last, 'MMMM yyyy'),
    };
  }, []);

  const inPeriod = useMemo(
    () =>
      data.expenses
        .filter((e) => isDateInRange(e.date, range.start, range.end))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [data.expenses, range],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return inPeriod;
    return inPeriod.filter((e) => {
      const haystack = [
        e.title,
        e.note,
        expenseDisplayLabel(e),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [inPeriod, search]);

  const total = useMemo(
    () => inPeriod.reduce((sum, e) => sum + e.amount, 0),
    [inPeriod],
  );

  const categoryChart = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; short: string; amount: number; color: string }
    >();
    for (const e of inPeriod) {
      const id = expenseGroupKey(e);
      const name = expenseDisplayLabel(e);
      const existing = map.get(id);
      if (existing) {
        existing.amount += e.amount;
      } else {
        map.set(id, {
          id,
          name,
          short: name.split(' ')[0],
          amount: e.amount,
          color: expenseDisplayColor(e),
        });
      }
    }
    return [...map.values()].filter((d) => d.amount > 0);
  }, [inPeriod]);

  const thisMonthExpenses = useMemo(
    () =>
      data.expenses.filter((e) =>
        isDateInRange(e.date, monthRange.start, monthRange.end),
      ),
    [data.expenses, monthRange],
  );

  const lastMonthExpenses = useMemo(
    () =>
      data.expenses.filter((e) =>
        isDateInRange(e.date, lastMonthRange.start, lastMonthRange.end),
      ),
    [data.expenses, lastMonthRange],
  );

  const thisMonthTotal = useMemo(
    () => thisMonthExpenses.reduce((s, e) => s + e.amount, 0),
    [thisMonthExpenses],
  );

  const lastMonthTotal = useMemo(
    () => lastMonthExpenses.reduce((s, e) => s + e.amount, 0),
    [lastMonthExpenses],
  );

  const dailyMonthChart = useMemo(() => {
    const today = toDateKey();
    const days = eachDayKeys(monthRange.start, monthRange.end).filter(
      (d) => d <= today,
    );
    return days.map((day) => {
      const amountSum = thisMonthExpenses
        .filter((e) => e.date === day)
        .reduce((s, e) => s + e.amount, 0);
      return {
        name: day.slice(8),
        amount: amountSum,
      };
    });
  }, [monthRange, thisMonthExpenses]);

  const monthCompareChart = useMemo(() => {
    const keys = new Map<string, string>();
    for (const e of [...thisMonthExpenses, ...lastMonthExpenses]) {
      keys.set(expenseGroupKey(e), expenseDisplayLabel(e));
    }
    return [...keys.entries()]
      .map(([id, name]) => {
        const thisAmt = thisMonthExpenses
          .filter((e) => expenseGroupKey(e) === id)
          .reduce((s, e) => s + e.amount, 0);
        const lastAmt = lastMonthExpenses
          .filter((e) => expenseGroupKey(e) === id)
          .reduce((s, e) => s + e.amount, 0);
        return {
          name: name.length > 12 ? name.slice(0, 11) + '…' : name,
          thisMonth: thisAmt,
          lastMonth: lastAmt,
        };
      })
      .filter((d) => d.thisMonth > 0 || d.lastMonth > 0);
  }, [thisMonthExpenses, lastMonthExpenses]);

  const resetForm = () => {
    setEditingId(null);
    setFormDate(toDateKey());
    setTitle('');
    setCategory('personal');
    setCustomCategory('');
    setCreatingCustom(false);
    setAmount('');
    setNote('');
  };

  const startEdit = (item: Expense) => {
    setEditingId(item.id);
    setFormDate(item.date);
    setTitle(item.title);
    setCategory(item.category);
    setCustomCategory(item.customCategory ?? '');
    setCreatingCustom(
      item.category === 'other' &&
        !(data.customExpenseCategories ?? []).some(
          (name) =>
            name.toLowerCase() === (item.customCategory ?? '').trim().toLowerCase(),
        ),
    );
    setAmount(String(item.amount));
    setNote(item.note ?? '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const categorySelectValue = creatingCustom
    ? 'other'
    : category === 'other' && customCategory
      ? toCustomCategoryValue(
          (data.customExpenseCategories ?? []).find(
            (name) => name.toLowerCase() === customCategory.trim().toLowerCase(),
          ) ?? customCategory,
        )
      : category;

  const handleCategoryChange = (value: string) => {
    if (value === 'other') {
      setCategory('other');
      setCustomCategory('');
      setCreatingCustom(true);
      return;
    }
    const customName = fromCustomCategoryValue(value);
    if (customName) {
      setCategory('other');
      setCustomCategory(customName);
      setCreatingCustom(false);
      return;
    }
    setCategory(value as ExpenseCategory);
    setCustomCategory('');
    setCreatingCustom(false);
  };

  const handleSaveCustomCategory = () => {
    const trimmed = customCategory.trim();
    if (!trimmed) return;
    const builtIn = findBuiltInCategoryByLabel(trimmed);
    if (builtIn) {
      setCategory(builtIn);
      setCustomCategory('');
      setCreatingCustom(false);
      return;
    }
    const saved = addCustomExpenseCategory(trimmed);
    if (!saved) return;
    setCustomCategory(saved);
    setCategory('other');
    setCreatingCustom(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !value || value <= 0) return;

    let nextCategory = category;
    let nextCustom = category === 'other' ? customCategory.trim() : undefined;
    if (category === 'other') {
      if (!nextCustom) return;
      const builtIn = findBuiltInCategoryByLabel(nextCustom);
      if (builtIn) {
        nextCategory = builtIn;
        nextCustom = undefined;
      }
    }

    const payload = {
      date: formDate,
      title: trimmedTitle,
      category: nextCategory,
      customCategory: nextCustom,
      amount: value,
      note,
    };

    if (editingId) {
      updateExpense(editingId, payload);
    } else {
      addExpense(payload);
    }
    resetForm();
  };

  return (
    <div className="expenses-page">
      <header className="page-header fade-up">
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-sub">
            {range.label} · Track daily spending by title and category
          </p>
        </div>
        <ExpenseDateFilter
          period={period}
          selectMode={selectMode}
          selectedDate={selectedDate}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          onPeriodChange={setPeriod}
          onSelectModeChange={setSelectMode}
          onDateChange={setSelectedDate}
          onMonthChange={setSelectedMonth}
          onYearChange={setSelectedYear}
        />
      </header>

      <div className="stat-row fade-up fade-up-delay-1">
        <div className="stat-card">
          <div className="stat-label">Period total</div>
          <div className="stat-value">{formatTaka(total)}</div>
          <div className="stat-hint">{inPeriod.length} entries</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">This month</div>
          <div className="stat-value" style={{ color: 'var(--accent-deep)' }}>
            {formatTaka(thisMonthTotal)}
          </div>
          <div className="stat-hint">{monthRange.label}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Last month</div>
          <div className="stat-value">{formatTaka(lastMonthTotal)}</div>
          <div className="stat-hint">{lastMonthRange.label}</div>
        </div>
      </div>

      <form
        className={`panel expense-form fade-up fade-up-delay-1 ${editingId ? 'editing' : ''}`}
        onSubmit={handleSubmit}
      >
        <div className="panel-title expense-form-title">
          {editingId ? <Pencil size={18} aria-hidden /> : <Plus size={18} aria-hidden />}
          {editingId ? 'Edit expense' : 'Add daily expense'}
        </div>
        <div className="expense-form-grid">
          <label className="expense-field expense-field-title">
            <span>Title</span>
            <input
              type="text"
              placeholder="e.g. Lunch at HatBazar"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={80}
            />
          </label>
          <label className="expense-field">
            <span>Date</span>
            <input
              type="date"
              value={formDate}
              max={toDateKey()}
              onChange={(e) => setFormDate(e.target.value)}
              required
            />
          </label>
          <label className="expense-field">
            <span>Category</span>
            <select
              value={categorySelectValue}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              {EXPENSE_CATEGORIES.filter((c) => c.id !== 'other').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
              {data.customExpenseCategories?.length > 0 && (
                <optgroup label="My categories">
                  {(data.customExpenseCategories ?? []).map((name) => (
                    <option key={name} value={toCustomCategoryValue(name)}>
                      {name}
                    </option>
                  ))}
                </optgroup>
              )}
              <option value="other">Other</option>
            </select>
          </label>
          <label className="expense-field">
            <span>Amount (৳)</span>
            <input
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>
          <div className="expense-form-actions">
            {editingId && (
              <button
                type="button"
                className="btn btn-ghost expense-cancel-btn"
                onClick={resetForm}
              >
                <X size={16} aria-hidden />
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary expense-add-btn">
              {editingId ? (
                <>
                  <Pencil size={16} aria-hidden />
                  Save changes
                </>
              ) : (
                <>
                  <Wallet size={16} aria-hidden />
                  Add expense
                </>
              )}
            </button>
          </div>
          {creatingCustom && (
            <div className="expense-field-custom">
              <label className="expense-field">
                <span>Custom category</span>
                <input
                  type="text"
                  placeholder="e.g. Gifts, Donation"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveCustomCategory();
                    }
                  }}
                  required
                  maxLength={40}
                  autoFocus
                />
              </label>
              <button
                type="button"
                className="btn btn-primary expense-save-category-btn"
                onClick={handleSaveCustomCategory}
                disabled={!customCategory.trim()}
              >
                <BookmarkPlus size={16} aria-hidden />
                Save category
              </button>
            </div>
          )}
          <label className="expense-field expense-field-note">
            <span>Note</span>
            <input
              type="text"
              placeholder="Optional note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>
      </form>

      <div className="grid-2 fade-up fade-up-delay-2" style={{ marginBottom: '1.25rem' }}>
        <div className="panel">
          <div className="panel-title">Spending by category</div>
          {categoryChart.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChart}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {categoryChart.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={CHART_TOOLTIP}
                    formatter={(value) => formatTaka(Number(value ?? 0))}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state">
              <strong>No expenses</strong>
              Add spending for this period to see the category chart.
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-title">Category cost breakdown</div>
          {categoryChart.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryChart}
                  layout="vertical"
                  margin={{ left: 8, right: 12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis type="number" stroke={CHART_AXIS} fontSize={12} />
                  <YAxis
                    type="category"
                    dataKey="short"
                    stroke={CHART_AXIS}
                    fontSize={11}
                    width={78}
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP}
                    formatter={(value) => formatTaka(Number(value ?? 0))}
                    labelFormatter={(_, payload) =>
                      String(payload?.[0]?.payload?.name ?? '')
                    }
                  />
                  <Bar dataKey="amount" radius={[0, 8, 8, 0]}>
                    {categoryChart.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state">
              <strong>Nothing to compare</strong>
              Category costs will appear here once you add expenses.
            </div>
          )}
        </div>
      </div>

      <div className="grid-2 fade-up fade-up-delay-3" style={{ marginBottom: '1.25rem' }}>
        <div className="panel">
          <div className="panel-title">This month · daily comparison</div>
          {dailyMonthChart.some((d) => d.amount > 0) ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyMonthChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis dataKey="name" stroke={CHART_AXIS} fontSize={11} />
                  <YAxis stroke={CHART_AXIS} fontSize={12} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP}
                    formatter={(value) => formatTaka(Number(value ?? 0))}
                    labelFormatter={(label) => `Day ${label}`}
                  />
                  <Bar dataKey="amount" fill="#5fbf4a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state">
              <strong>No spending this month yet</strong>
              Daily bars will fill in as you log expenses.
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-title">This month vs last month</div>
          {monthCompareChart.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthCompareChart} margin={{ bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis dataKey="name" stroke={CHART_AXIS} fontSize={10} />
                  <YAxis stroke={CHART_AXIS} fontSize={12} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP}
                    formatter={(value) => formatTaka(Number(value ?? 0))}
                  />
                  <Legend />
                  <Bar
                    dataKey="thisMonth"
                    name="This month"
                    fill="#5fbf4a"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="lastMonth"
                    name="Last month"
                    fill="#5bb8c4"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state">
              <strong>No month data yet</strong>
              Compare categories once this or last month has expenses.
            </div>
          )}
        </div>
      </div>

      <section className="panel fade-up fade-up-delay-3">
        <div className="expense-list-header">
          <div className="panel-title expense-list-title">
            <Receipt size={18} aria-hidden />
            Expenses · {range.label}
          </div>
          <label className="expense-search">
            <Search size={16} aria-hidden />
            <input
              type="search"
              placeholder="Search title, category, or note"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        {filtered.length === 0 ? (
          <div className="empty-state">
            <strong>
              {inPeriod.length === 0
                ? 'No expenses in this period'
                : 'No matching expenses'}
            </strong>
            {inPeriod.length === 0
              ? 'Add a daily expense above, or pick another date range.'
              : 'Try another title or clear the search.'}
          </div>
        ) : (
          <ul className="expense-list">
            {filtered.map((item) => (
              <li
                key={item.id}
                className={`expense-item ${editingId === item.id ? 'is-editing' : ''}`}
              >
                <span
                  className="expense-dot"
                  style={{ background: expenseDisplayColor(item) }}
                  aria-hidden
                />
                <div className="expense-item-main">
                  <div className="expense-item-top">
                    <strong>{item.title.trim() || expenseDisplayLabel(item)}</strong>
                    <span className="expense-amount">{formatTaka(item.amount)}</span>
                  </div>
                  <div className="expense-item-meta">
                    {expenseDisplayLabel(item)}
                    {' · '}
                    {format(new Date(item.date + 'T00:00:00'), 'EEE, MMM d, yyyy')}
                    {item.note ? ` · ${item.note}` : ''}
                  </div>
                </div>
                <div className="expense-item-actions">
                  <button
                    type="button"
                    className="btn btn-ghost expense-edit"
                    aria-label="Edit expense"
                    onClick={() => startEdit(item)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-danger expense-delete"
                    aria-label="Delete expense"
                    onClick={() => {
                      if (editingId === item.id) resetForm();
                      deleteExpense(item.id);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
