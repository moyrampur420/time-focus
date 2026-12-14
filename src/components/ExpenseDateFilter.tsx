import type { ExpenseSelectMode, ExpenseViewPeriod } from '../types';
import { toDateKey, toMonthKey } from '../lib/dates';

const FILTERS: { id: ExpenseViewPeriod; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'thisWeek', label: 'This Week' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'select', label: 'Select' },
];

const SELECT_MODES: { id: ExpenseSelectMode; label: string }[] = [
  { id: 'date', label: 'Date' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
];

interface Props {
  period: ExpenseViewPeriod;
  selectMode: ExpenseSelectMode;
  selectedDate: string;
  selectedMonth: string;
  selectedYear: number;
  onPeriodChange: (period: ExpenseViewPeriod) => void;
  onSelectModeChange: (mode: ExpenseSelectMode) => void;
  onDateChange: (date: string) => void;
  onMonthChange: (month: string) => void;
  onYearChange: (year: number) => void;
}

export function ExpenseDateFilter({
  period,
  selectMode,
  selectedDate,
  selectedMonth,
  selectedYear,
  onPeriodChange,
  onSelectModeChange,
  onDateChange,
  onMonthChange,
  onYearChange,
}: Props) {
  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="expense-filters">
      <div className="date-filters">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`filter-btn ${period === f.id ? 'active' : ''}`}
            onClick={() => onPeriodChange(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {period === 'select' && (
        <div className="expense-select-panel fade-up">
          <div className="date-filters">
            {SELECT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`filter-btn ${selectMode === m.id ? 'active' : ''}`}
                onClick={() => onSelectModeChange(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          {selectMode === 'date' && (
            <input
              type="date"
              className="year-select expense-picker"
              value={selectedDate}
              max={toDateKey()}
              onChange={(e) => {
                if (e.target.value) onDateChange(e.target.value);
              }}
            />
          )}

          {selectMode === 'month' && (
            <input
              type="month"
              className="year-select expense-picker"
              value={selectedMonth}
              max={toMonthKey()}
              onChange={(e) => {
                if (e.target.value) onMonthChange(e.target.value);
              }}
            />
          )}

          {selectMode === 'year' && (
            <select
              className="year-select expense-picker"
              value={selectedYear}
              onChange={(e) => onYearChange(Number(e.target.value))}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </div>
  );
}
