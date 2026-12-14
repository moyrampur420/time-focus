import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DateFilter } from '../components/DateFilter';
import { useApp } from '../context/AppContext';
import { DEFAULT_EARNING_SOURCES } from '../data/sources';
import {
  formatMinutes,
  getPeriodRange,
  isDateInRange,
  toDateKey,
} from '../lib/dates';
import type { DatePeriod, EarningSource, SourceCategory } from '../types';

const CATEGORY_ORDER: SourceCategory[] = ['active', 'passive', 'software'];

const CATEGORY_LABEL: Record<SourceCategory, string> = {
  active: 'Active Earning',
  passive: 'Passive Earning',
  software: 'Software',
};

const ADD_PLACEHOLDER: Record<SourceCategory, string> = {
  active: 'Add an active earning task…',
  passive: 'Add a passive earning task…',
  software: 'Add a software task…',
};

export function TimeTracking() {
  const {
    data,
    upsertTimeEntry,
    setTimeStatus,
    deleteTimeEntry,
    addEarningSource,
    updateEarningSource,
    deleteEarningSource,
  } = useApp();
  const [period, setPeriod] = useState<DatePeriod>('today');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [draftMinutes, setDraftMinutes] = useState<Record<string, string>>({});
  const [draftNames, setDraftNames] = useState<Record<SourceCategory, string>>({
    active: '',
    passive: '',
    software: '',
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const sources = Array.isArray(data.earningSources)
    ? data.earningSources
    : DEFAULT_EARNING_SOURCES;

  const range = getPeriodRange(period, selectedYear);
  const focusDate =
    period === 'today' || period === 'yesterday'
      ? toDateKey(range.start)
      : toDateKey();

  const entriesInRange = useMemo(
    () =>
      data.timeEntries.filter((e) => isDateInRange(e.date, range.start, range.end)),
    [data.timeEntries, range],
  );

  const todayEntries = useMemo(
    () => data.timeEntries.filter((e) => e.date === focusDate),
    [data.timeEntries, focusDate],
  );

  const chartData = useMemo(() => {
    return sources
      .map((s) => {
        const mins = entriesInRange
          .filter((e) => e.sourceId === s.id)
          .reduce((sum, e) => sum + e.plannedMinutes, 0);
        const done = entriesInRange.filter(
          (e) => e.sourceId === s.id && e.completed === true,
        ).length;
        return { name: s.name, minutes: mins, done };
      })
      .filter((d) => d.minutes > 0);
  }, [entriesInRange, sources]);

  const totals = useMemo(() => {
    const planned = entriesInRange.reduce((s, e) => s + e.plannedMinutes, 0);
    const done = entriesInRange.filter((e) => e.completed === true).length;
    const missed = entriesInRange.filter((e) => e.completed === false).length;
    return { planned, done, missed, total: entriesInRange.length };
  }, [entriesInRange]);

  const saveSourceTime = (sourceId: string) => {
    const raw = draftMinutes[sourceId] ?? '';
    const minutes = Number(raw);
    if (!minutes || minutes <= 0) return;

    const existing = todayEntries.find((e) => e.sourceId === sourceId);
    upsertTimeEntry({
      id: existing?.id,
      sourceId,
      date: focusDate,
      plannedMinutes: minutes,
      completed: existing?.completed ?? null,
    });
    setDraftMinutes((prev) => ({ ...prev, [sourceId]: '' }));
  };

  const addTask = (category: SourceCategory) => {
    const ok = addEarningSource(draftNames[category], category);
    if (ok) {
      setDraftNames((prev) => ({ ...prev, [category]: '' }));
    }
  };

  const startEdit = (source: EarningSource) => {
    setEditingId(source.id);
    setEditName(source.name);
  };

  const saveEdit = () => {
    if (!editingId) return;
    if (updateEarningSource(editingId, editName)) {
      setEditingId(null);
      setEditName('');
    }
  };

  const grouped = {
    active: sources.filter((s) => s.category === 'active'),
    passive: sources.filter((s) => s.category === 'passive'),
    software: sources.filter((s) => s.category === 'software'),
  };

  return (
    <div>
      <header className="page-header fade-up">
        <div>
          <h1 className="page-title">Time Tracking</h1>
          <p className="page-sub">{range.label} · Dedicate time to each earning source</p>
        </div>
        <DateFilter
          period={period}
          selectedYear={selectedYear}
          onPeriodChange={setPeriod}
          onYearChange={setSelectedYear}
        />
      </header>

      <div className="stat-row fade-up fade-up-delay-1">
        <div className="stat-card">
          <div className="stat-label">Planned time</div>
          <div className="stat-value">{formatMinutes(totals.planned)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {totals.done}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Missed</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>
            {totals.missed}
          </div>
        </div>
      </div>

      <div className="grid-2 fade-up fade-up-delay-2" style={{ marginBottom: '1.25rem' }}>
        <div className="panel">
          <div className="panel-title">Time by source</div>
          {chartData.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(21, 37, 31, 0.08)" />
                  <XAxis type="number" stroke="#95a59c" fontSize={12} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#95a59c"
                    fontSize={11}
                    width={110}
                    tickFormatter={(value: string) =>
                      value.length > 14 ? `${value.slice(0, 13)}…` : value
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#ffffff',
                      border: '1px solid rgba(21, 37, 31, 0.1)',
                      borderRadius: 12,
                      color: '#1a2e24',
                      boxShadow: '0 8px 24px rgba(21, 37, 31, 0.08)',
                    }}
                    formatter={(value) => [`${value} min`, 'Minutes']}
                  />
                  <Bar dataKey="minutes" fill="#5fbf4a" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">No time logged for this period</div>
          )}
        </div>

        <div className="panel">
          <div className="panel-title">
            Set time ·{' '}
            {period === 'today' || period === 'yesterday'
              ? range.label
              : 'Today (quick add)'}
          </div>
          <p
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-dim)',
              marginBottom: '0.85rem',
            }}
          >
            Add your own tasks, then enter minutes and mark ✓ or ✗.
            {period !== 'today' &&
              period !== 'yesterday' &&
              ' Quick-add writes to today; use filters above for reports.'}
          </p>
          {CATEGORY_ORDER.map((cat) => (
            <div key={cat} className="source-group">
              <h2 className="source-group-title">{CATEGORY_LABEL[cat]}</h2>
              <div className="source-list">
                {grouped[cat].map((source) => {
                  const entry = todayEntries.find((e) => e.sourceId === source.id);
                  const isEditing = editingId === source.id;
                  return (
                    <div key={source.id} className="source-row">
                      <div>
                        {isEditing ? (
                          <div className="source-edit-form">
                            <input
                              className="source-edit-input"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  saveEdit();
                                }
                                if (e.key === 'Escape') {
                                  setEditingId(null);
                                }
                              }}
                              aria-label="Task name"
                              autoFocus
                            />
                            <button
                              type="button"
                              className="btn btn-primary source-edit-save"
                              onClick={saveEdit}
                              disabled={!editName.trim()}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="source-heading">
                            <div className="source-heading-text">
                              <div className="source-name">{source.name}</div>
                              <div className="source-cat">
                                {entry
                                  ? `${formatMinutes(entry.plannedMinutes)} planned`
                                  : 'No time set'}
                              </div>
                            </div>
                            <div className="source-name-actions">
                              <button
                                type="button"
                                className="source-icon-btn"
                                aria-label={`Edit ${source.name}`}
                                title="Edit task"
                                onClick={() => startEdit(source)}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="source-icon-btn danger"
                                aria-label={`Delete ${source.name}`}
                                title="Delete task"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Delete “${source.name}”? Time logged for this task will also be removed.`,
                                    )
                                  ) {
                                    deleteEarningSource(source.id);
                                  }
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      <input
                        className="time-input"
                        type="number"
                        min={1}
                        placeholder="min"
                        value={draftMinutes[source.id] ?? ''}
                        onChange={(e) =>
                          setDraftMinutes((prev) => ({
                            ...prev,
                            [source.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveSourceTime(source.id);
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => saveSourceTime(source.id)}
                      >
                        Save
                      </button>
                      <div className="status-btns">
                        <button
                          type="button"
                          className={`status-btn tick ${entry?.completed === true ? 'active' : ''}`}
                          disabled={!entry}
                          onClick={() =>
                            entry &&
                            setTimeStatus(
                              entry.id,
                              entry.completed === true ? null : true,
                            )
                          }
                          title="Completed"
                        >
                          <Check size={16} />
                        </button>
                        <button
                          type="button"
                          className={`status-btn cross ${entry?.completed === false ? 'active' : ''}`}
                          disabled={!entry}
                          onClick={() =>
                            entry &&
                            setTimeStatus(
                              entry.id,
                              entry.completed === false ? null : false,
                            )
                          }
                          title="Missed"
                        >
                          <X size={16} />
                        </button>
                        {entry && (
                          <button
                            type="button"
                            className="status-btn"
                            onClick={() => deleteTimeEntry(entry.id)}
                            title="Clear time"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                <form
                  className="source-add"
                  onSubmit={(e) => {
                    e.preventDefault();
                    addTask(cat);
                  }}
                >
                  <input
                    className="source-add-input"
                    type="text"
                    placeholder={ADD_PLACEHOLDER[cat]}
                    value={draftNames[cat]}
                    onChange={(e) =>
                      setDraftNames((prev) => ({
                        ...prev,
                        [cat]: e.target.value,
                      }))
                    }
                    maxLength={60}
                    aria-label={ADD_PLACEHOLDER[cat]}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary source-add-btn"
                    disabled={!draftNames[cat].trim()}
                  >
                    <Plus size={16} aria-hidden />
                    Add
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel fade-up fade-up-delay-3">
        <div className="panel-title">Entries · {range.label}</div>
        {entriesInRange.length === 0 ? (
          <div className="empty-state">
            <strong>No entries yet</strong>
            Set minutes for a source and mark completion to build your report.
          </div>
        ) : (
          <div className="source-list">
            {[...entriesInRange]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((entry) => {
                const source = sources.find((s) => s.id === entry.sourceId);
                return (
                  <div key={entry.id} className="source-row">
                    <div>
                      <div className="source-name">
                        {source?.name ?? 'Deleted task'}
                      </div>
                      <div className="source-cat">{entry.date}</div>
                    </div>
                    <div style={{ textAlign: 'center', fontWeight: 600 }}>
                      {formatMinutes(entry.plannedMinutes)}
                    </div>
                    <span
                      className="badge"
                      style={{
                        justifySelf: 'center',
                        background:
                          entry.completed === true
                            ? 'var(--success-soft)'
                            : entry.completed === false
                              ? 'var(--danger-soft)'
                              : undefined,
                        color:
                          entry.completed === true
                            ? '#86efac'
                            : entry.completed === false
                              ? '#fca5a5'
                              : undefined,
                      }}
                    >
                      {entry.completed === true
                        ? 'Done'
                        : entry.completed === false
                          ? 'Missed'
                          : 'Pending'}
                    </span>
                    <div className="status-btns">
                      <button
                        type="button"
                        className={`status-btn tick ${entry.completed === true ? 'active' : ''}`}
                        onClick={() =>
                          setTimeStatus(
                            entry.id,
                            entry.completed === true ? null : true,
                          )
                        }
                      >
                        <Check size={16} />
                      </button>
                      <button
                        type="button"
                        className={`status-btn cross ${entry.completed === false ? 'active' : ''}`}
                        onClick={() =>
                          setTimeStatus(
                            entry.id,
                            entry.completed === false ? null : false,
                          )
                        }
                      >
                        <X size={16} />
                      </button>
                      <button
                        type="button"
                        className="status-btn"
                        onClick={() => deleteTimeEntry(entry.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
