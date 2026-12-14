import { useMemo, useState, type FormEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { Check, Crown, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getFridayWeekRange,
  goldenRulePeriodKey,
  toDateKey,
  toMonthKey,
} from '../lib/dates';
import type { GoldenRule, GoldenRuleScope } from '../types';

const OPTIONS: {
  id: GoldenRuleScope;
  title: string;
  hint: string;
}[] = [
  {
    id: 'allTime',
    title: '5 All Time Golden Rules',
    hint: 'Standing rules that never expire',
  },
  {
    id: 'week',
    title: 'Rules for this week',
    hint: 'Friday to Friday',
  },
  {
    id: 'month',
    title: 'Rules for this month',
    hint: 'This calendar month',
  },
  {
    id: 'year',
    title: 'Rules for this year',
    hint: 'This calendar year',
  },
];

export function GoldenRules() {
  const {
    data,
    addGoldenRule,
    updateGoldenRule,
    toggleGoldenRule,
    deleteGoldenRule,
  } = useApp();
  const [scope, setScope] = useState<GoldenRuleScope>('allTime');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [selectedDate, setSelectedDate] = useState(toDateKey());
  const [selectedMonth, setSelectedMonth] = useState(toMonthKey());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [burstId, setBurstId] = useState<string | null>(null);

  const focusDate = useMemo(() => {
    if (scope === 'week') return parseISO(selectedDate);
    if (scope === 'month') return parseISO(`${selectedMonth}-01`);
    if (scope === 'year') return new Date(selectedYear, 0, 1);
    return new Date();
  }, [scope, selectedDate, selectedMonth, selectedYear]);

  const periodKey = goldenRulePeriodKey(scope, focusDate);
  const weekRange = useMemo(
    () => getFridayWeekRange(parseISO(selectedDate)),
    [selectedDate],
  );

  const rangeLabel = useMemo(() => {
    if (scope === 'allTime') return 'Always on';
    if (scope === 'week') return weekRange.longLabel;
    if (scope === 'month') return format(focusDate, 'MMMM yyyy');
    return String(selectedYear);
  }, [scope, weekRange, focusDate, selectedYear]);

  const rules = useMemo(
    () =>
      (data.goldenRules ?? []).filter(
        (r) => r.scope === scope && r.periodKey === periodKey,
      ),
    [data.goldenRules, scope, periodKey],
  );

  const selectedOption = OPTIONS.find((o) => o.id === scope);
  const allTimeFull = scope === 'allTime' && rules.length >= 5;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = addGoldenRule(text, scope, focusDate);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setText('');
  };

  const startEdit = (rule: GoldenRule) => {
    setEditingId(rule.id);
    setEditText(rule.text);
  };

  const saveEdit = () => {
    if (!editingId) return;
    if (updateGoldenRule(editingId, editText)) {
      setEditingId(null);
      setEditText('');
    }
  };

  const onToggle = (rule: GoldenRule) => {
    const willComplete = !rule.completed;
    toggleGoldenRule(rule.id);
    if (willComplete) {
      setBurstId(rule.id);
      window.setTimeout(() => {
        setBurstId((id) => (id === rule.id ? null : id));
      }, 700);
    }
  };

  const yearOptions = useMemo(() => {
    const now = new Date().getFullYear();
    const years = new Set<number>([now, now + 1, now - 1, now - 2]);
    for (const r of data.goldenRules ?? []) {
      if (r.scope === 'year') {
        const y = Number(r.periodKey);
        if (Number.isFinite(y)) years.add(y);
      }
    }
    return [...years].sort((a, b) => b - a);
  }, [data.goldenRules]);

  return (
    <div className="gr-page">
      <header className="gr-hero fade-up">
        <div>
          <h1 className="hero-feature">5 GOLDEN RULES</h1>
          <p className="page-sub">
            Write the rules you live by — tick them off with color
          </p>
        </div>
        <div className="gr-hero-badge" aria-hidden>
          <Crown size={26} />
        </div>
      </header>

      <div className="gr-options fade-up fade-up-delay-1">
        {OPTIONS.map((option) => {
          const active = scope === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={`gr-option ${active ? 'active' : ''}`}
              onClick={() => {
                setScope(option.id);
                setError('');
                setEditingId(null);
              }}
            >
              <span className="gr-option-title">{option.title}</span>
              <span className="gr-option-hint">{option.hint}</span>
              {option.id === 'week' && (
                <span className="gr-option-range">{weekRange.label}</span>
              )}
              {option.id === 'month' && (
                <span className="gr-option-range">
                  {format(parseISO(`${selectedMonth}-01`), 'MMMM yyyy')}
                </span>
              )}
              {option.id === 'year' && (
                <span className="gr-option-range">{selectedYear}</span>
              )}
            </button>
          );
        })}
      </div>

      {scope !== 'allTime' && (
        <div className="panel gr-picker fade-up fade-up-delay-1">
          <strong>{rangeLabel}</strong>
          {scope === 'week' && (
            <label className="gr-picker-field">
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
          {scope === 'month' && (
            <label className="gr-picker-field">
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
          {scope === 'year' && (
            <label className="gr-picker-field">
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
      )}

      <div className="panel gr-composer fade-up fade-up-delay-2">
        <div className="gr-composer-kicker">Write a rule</div>
        <h2 className="gr-composer-title">{selectedOption?.title}</h2>
        <p className="gr-composer-range">{rangeLabel}</p>
        <form className="gr-form" onSubmit={handleAdd}>
          <input
            className="gr-form-input"
            type="text"
            placeholder="Write it in your own words…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={160}
            disabled={allTimeFull}
            aria-label="New golden rule"
          />
          <button
            type="submit"
            className="btn btn-primary gr-form-btn"
            disabled={!text.trim() || allTimeFull}
          >
            <Plus size={22} strokeWidth={2.5} aria-hidden />
            Add Rule
          </button>
        </form>
        {error && <p className="gr-error">{error}</p>}
        {allTimeFull && (
          <p className="gr-hint">All five standing rules are set. Edit or delete one to change them.</p>
        )}
      </div>

      <section className="panel fade-up fade-up-delay-3">
        <div className="panel-title">
          {selectedOption?.title}
          {scope === 'allTime' ? ` · ${rules.length}/5` : ` · ${rules.length}`}
        </div>
        {rules.length === 0 ? (
          <div className="empty-state">
            <Sparkles size={28} aria-hidden />
            <strong>No rules here yet</strong>
            Add one above and tick it off as you keep it.
          </div>
        ) : (
          <ul className="gr-list">
            {rules.map((rule, index) => {
              const editing = editingId === rule.id;
              return (
                <li
                  key={rule.id}
                  className={`gr-item ${rule.completed ? 'done' : ''} ${burstId === rule.id ? 'burst' : ''}`}
                  style={{
                    animationDelay: `${0.04 * index}s`,
                    ['--tick' as string]: rule.color,
                  }}
                >
                  <button
                    type="button"
                    className={`gr-check ${rule.completed ? 'on' : ''}`}
                    onClick={() => onToggle(rule)}
                    aria-label={
                      rule.completed ? 'Mark incomplete' : 'Mark complete'
                    }
                    style={{ ['--tick' as string]: rule.color }}
                  >
                    <span className="gr-check-ring" aria-hidden />
                    {rule.completed && <Check size={26} strokeWidth={3.2} />}
                  </button>

                  {editing ? (
                    <div className="gr-edit">
                      <input
                        className="gr-edit-input"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEdit();
                          }
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="btn btn-primary gr-edit-save"
                        onClick={saveEdit}
                        disabled={!editText.trim()}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => setEditingId(null)}
                      >
                        <X size={16} aria-hidden />
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <p className="gr-text">{rule.text}</p>
                  )}

                  {!editing && (
                    <div className="gr-item-actions">
                      <button
                        type="button"
                        className="gr-icon-btn"
                        aria-label="Edit rule"
                        title="Edit"
                        onClick={() => startEdit(rule)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="gr-icon-btn danger"
                        aria-label="Delete rule"
                        title="Delete"
                        onClick={() => {
                          if (
                            window.confirm(`Delete this rule?\n“${rule.text}”`)
                          ) {
                            deleteGoldenRule(rule.id);
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
