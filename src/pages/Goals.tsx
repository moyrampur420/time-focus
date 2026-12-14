import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { CalendarDays, Check, Plus, Trash2 } from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ProgressRing } from '../components/ProgressRing';
import { useApp } from '../context/AppContext';
import {
  getFridayWeekRange,
  goalMatchesPeriod,
  toDateKey,
  toMonthKey,
} from '../lib/dates';
import type { GoalPeriod } from '../types';

const OPTIONS: {
  id: GoalPeriod;
  title: string;
  hint: string;
}[] = [
  {
    id: 'week',
    title: 'This Week Goal',
    hint: 'Friday to Friday',
  },
  {
    id: 'month',
    title: 'This Month Goal',
    hint: 'Full calendar month',
  },
  {
    id: 'year',
    title: 'This Year Goal',
    hint: 'Full calendar year',
  },
];

export function Goals() {
  const { data, addGoal, toggleGoal, deleteGoal } = useApp();
  const [text, setText] = useState('');
  const [view, setView] = useState<GoalPeriod>('week');
  const [selectedDate, setSelectedDate] = useState(toDateKey());
  const [selectedMonth, setSelectedMonth] = useState(toMonthKey());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());

  const focusDate = useMemo(() => {
    if (view === 'week') return parseISO(selectedDate);
    if (view === 'month') return parseISO(`${selectedMonth}-01`);
    return new Date(selectedYear, 0, 1);
  }, [view, selectedDate, selectedMonth, selectedYear]);

  const weekRange = useMemo(
    () => getFridayWeekRange(parseISO(selectedDate)),
    [selectedDate],
  );

  const rangeLabel = useMemo(() => {
    if (view === 'week') return weekRange.longLabel;
    if (view === 'month') return format(focusDate, 'MMMM yyyy');
    return String(selectedYear);
  }, [view, weekRange, focusDate, selectedYear]);

  const visible = useMemo(
    () => data.goals.filter((g) => goalMatchesPeriod(g, view, focusDate)),
    [data.goals, view, focusDate],
  );

  const completed = visible.filter((g) => g.completed).length;
  const pct = visible.length
    ? Math.round((completed / visible.length) * 100)
    : 0;

  const pieData = [
    { name: 'Done', value: completed },
    { name: 'Remaining', value: Math.max(0, visible.length - completed) },
  ].filter((d) => d.value > 0);

  const yearOptions = useMemo(() => {
    const now = new Date().getFullYear();
    const years = new Set<number>([now, now + 1, now - 1, now - 2]);
    for (const g of data.goals) {
      if (g.period === 'year') {
        const y = Number(g.periodKey);
        if (Number.isFinite(y)) years.add(y);
      }
    }
    return [...years].sort((a, b) => b - a);
  }, [data.goals]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addGoal(text, view, focusDate);
    setText('');
  };

  const selectedOption = OPTIONS.find((o) => o.id === view);

  return (
    <div>
      <header className="page-header fade-up">
        <div>
          <h1 className="hero-feature">GOAL</h1>
          <p className="page-sub">
            Choose week, month, or year — then add and check off targets
          </p>
        </div>
      </header>

      <div className="goal-options fade-up fade-up-delay-1">
        {OPTIONS.map((option) => {
          const active = view === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={`goal-option ${active ? 'active' : ''}`}
              onClick={() => setView(option.id)}
            >
              <span className="goal-option-title">{option.title}</span>
              <span className="goal-option-hint">{option.hint}</span>
              {option.id === 'week' && (
                <span className="goal-option-range">{weekRange.label}</span>
              )}
              {option.id === 'month' && (
                <span className="goal-option-range">
                  {format(parseISO(`${selectedMonth}-01`), 'MMMM yyyy')}
                </span>
              )}
              {option.id === 'year' && (
                <span className="goal-option-range">{selectedYear}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="panel goal-picker-bar fade-up fade-up-delay-1">
        <div className="goal-picker-copy">
          <CalendarDays size={18} aria-hidden />
          <div>
            <strong>{selectedOption?.title}</strong>
            <span>{rangeLabel}</span>
          </div>
        </div>
        {view === 'week' && (
          <label className="goal-picker-field">
            <span>Select date</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
            />
          </label>
        )}
        {view === 'month' && (
          <label className="goal-picker-field">
            <span>Select month</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => {
                if (e.target.value) setSelectedMonth(e.target.value);
              }}
            />
          </label>
        )}
        {view === 'year' && (
          <label className="goal-picker-field">
            <span>Select year</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="grid-2 fade-up fade-up-delay-2" style={{ marginBottom: '1.25rem' }}>
        <div className="panel">
          <div className="panel-title">Completion</div>
          <ProgressRing percent={pct} label={`${completed} of ${visible.length} goals`} />
        </div>
        <div className="panel">
          <div className="panel-title">Breakdown</div>
          {pieData.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={4}
                  >
                    <Cell fill="#5fbf4a" />
                    <Cell fill="rgba(21, 37, 31, 0.08)" />
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: '#ffffff',
                      border: '1px solid rgba(21, 37, 31, 0.1)',
                      borderRadius: 12,
                      color: '#1a2e24',
                      boxShadow: '0 8px 24px rgba(21, 37, 31, 0.08)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">Add goals to track progress</div>
          )}
        </div>
      </div>

      <div className="panel goal-composer fade-up fade-up-delay-3">
        <div className="goal-composer-copy">
          <div className="goal-composer-kicker">Create a goal</div>
          <h2 className="goal-composer-title">{selectedOption?.title}</h2>
          <p className="goal-composer-range">{rangeLabel}</p>
        </div>
        <form className="goal-form" onSubmit={handleAdd}>
          <input
            className="goal-form-input"
            type="text"
            placeholder="Write a clear, specific target…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={160}
            aria-label="New goal"
          />
          <button
            type="submit"
            className="btn btn-primary goal-form-btn"
            disabled={!text.trim()}
          >
            <Plus size={22} strokeWidth={2.5} aria-hidden />
            Add Goal
          </button>
        </form>
      </div>

      <div className="panel fade-up fade-up-delay-3">
        <div className="panel-title">
          {selectedOption?.title} · {rangeLabel}
        </div>

        {visible.length === 0 ? (
          <div className="empty-state">
            <strong>No goals in this {view}</strong>
            Add a target for {rangeLabel}.
          </div>
        ) : (
          visible.map((goal) => (
            <div
              key={goal.id}
              className={`goal-item ${goal.completed ? 'done' : ''}`}
            >
              <button
                type="button"
                className={`check-circle ${goal.completed ? 'on' : ''}`}
                onClick={() => toggleGoal(goal.id)}
                aria-label="Toggle goal"
              >
                {goal.completed && <Check size={14} strokeWidth={3} />}
              </button>
              <div className="goal-text">{goal.text}</div>
              <button
                type="button"
                className="status-btn"
                onClick={() => deleteGoal(goal.id)}
                title="Delete"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
