import { useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarDays, Check, HeartPulse, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { ProgressRing } from '../components/ProgressRing';
import { useApp } from '../context/AppContext';
import {
  formatMonthLabel,
  formatMonthRange,
  monthRangeIncludes,
  toMonthKey,
} from '../lib/dates';
import type { HealthTarget } from '../types';

export function Health() {
  const {
    data,
    addHealthTarget,
    updateHealthTarget,
    setHealthTargetPercent,
    toggleHealthTarget,
    deleteHealthTarget,
  } = useApp();
  const [viewMonth, setViewMonth] = useState(toMonthKey());
  const [title, setTitle] = useState('');
  const [startMonth, setStartMonth] = useState(toMonthKey());
  const [endMonth, setEndMonth] = useState(toMonthKey());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editStart, setEditStart] = useState(toMonthKey());
  const [editEnd, setEditEnd] = useState(toMonthKey());
  const [burstId, setBurstId] = useState<string | null>(null);

  const monthLabel = formatMonthLabel(viewMonth);
  const createRangeLabel = formatMonthRange(startMonth, endMonth);

  const targets = useMemo(
    () =>
      (data.healthTargets ?? []).filter((t) =>
        monthRangeIncludes(t.startMonth, t.endMonth, viewMonth),
      ),
    [data.healthTargets, viewMonth],
  );

  const doneCount = targets.filter((t) => t.percent >= 100).length;
  const pct = targets.length
    ? Math.round(targets.reduce((sum, t) => sum + t.percent, 0) / targets.length)
    : 0;

  const chartData = targets.map((t) => ({
    id: t.id,
    name: t.title,
    percent: t.percent,
    color: t.color,
  }));

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!addHealthTarget(title, startMonth, endMonth)) return;
    setTitle('');
    if (!monthRangeIncludes(startMonth, endMonth, viewMonth)) {
      setViewMonth(startMonth <= endMonth ? startMonth : endMonth);
    }
  };

  const startEdit = (target: HealthTarget) => {
    setEditingId(target.id);
    setEditTitle(target.title);
    setEditStart(target.startMonth);
    setEditEnd(target.endMonth);
  };

  const saveEdit = () => {
    if (!editingId) return;
    if (updateHealthTarget(editingId, editTitle, editStart, editEnd)) {
      setEditingId(null);
      setEditTitle('');
    }
  };

  const onToggle = (target: HealthTarget) => {
    const willComplete = target.percent < 100;
    toggleHealthTarget(target.id);
    if (willComplete) {
      setBurstId(target.id);
      window.setTimeout(() => {
        setBurstId((id) => (id === target.id ? null : id));
      }, 700);
    }
  };

  return (
    <div className="hl-page">
      <header className="hl-hero fade-up">
        <div>
          <h1 className="hero-feature">HEALTH</h1>
          <p className="page-sub">
            Set monthly health targets, choose the months they cover, and track
            how much you achieved
          </p>
        </div>
        <div className="hl-hero-badge" aria-hidden>
          <HeartPulse size={26} />
        </div>
      </header>

      <div className="hl-options fade-up fade-up-delay-1">
        <div className="hl-option active">
          <span className="hl-option-title">Target this month</span>
          <span className="hl-option-hint">
            Name a target and pick the start and end month
          </span>
          <span className="hl-option-range">{monthLabel}</span>
        </div>
      </div>

      <div className="panel goal-picker-bar fade-up fade-up-delay-1">
        <div className="goal-picker-copy">
          <CalendarDays size={18} aria-hidden />
          <div>
            <strong>Target this month</strong>
            <span>{monthLabel}</span>
          </div>
        </div>
        <label className="goal-picker-field">
          <span>Select month</span>
          <input
            type="month"
            value={viewMonth}
            onChange={(e) => {
              if (e.target.value) setViewMonth(e.target.value);
            }}
          />
        </label>
      </div>

      <div className="grid-2 fade-up fade-up-delay-2" style={{ marginBottom: '1.25rem' }}>
        <div className="panel hl-chart-panel">
          <div className="hl-chart-kicker">Target achieved</div>
          <ProgressRing
            percent={pct}
            size={200}
            stroke={16}
            label={targets.length ? monthLabel : 'No targets'}
          />
          <div className="hl-chart-meta">
            <span>
              <strong>{doneCount}</strong> complete
            </span>
            <span>
              <strong>{targets.length}</strong> this month
            </span>
          </div>
        </div>
        <div className="panel">
          <div className="panel-title">Achievement by target</div>
          {chartData.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 12, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(21, 37, 31, 0.08)" />
                  <XAxis type="number" domain={[0, 100]} stroke="#95a59c" fontSize={12} unit="%" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#95a59c"
                    fontSize={11}
                    width={120}
                    tickFormatter={(value: string) =>
                      value.length > 16 ? `${value.slice(0, 15)}…` : value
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
                    formatter={(value) => [`${value}%`, 'Achieved']}
                  />
                  <Bar dataKey="percent" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {chartData.map((row) => (
                      <Cell key={row.id} fill={row.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">Add a target to see achievement</div>
          )}
        </div>
      </div>

      <div className="panel goal-composer fade-up fade-up-delay-3">
        <div className="goal-composer-copy">
          <div className="goal-composer-kicker">Create a target</div>
          <h2 className="goal-composer-title">Target this month</h2>
          <p className="goal-composer-range">{createRangeLabel}</p>
        </div>
        <form className="hl-form" onSubmit={handleAdd}>
          <input
            className="hl-form-input"
            type="text"
            placeholder="Target title — e.g. Walk 8,000 steps"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            aria-label="New health target"
          />
          <label className="goal-picker-field">
            <span>Start month</span>
            <input
              type="month"
              value={startMonth}
              onChange={(e) => {
                if (e.target.value) setStartMonth(e.target.value);
              }}
              aria-label="Start month"
            />
          </label>
          <label className="goal-picker-field">
            <span>End month</span>
            <input
              type="month"
              value={endMonth}
              onChange={(e) => {
                if (e.target.value) setEndMonth(e.target.value);
              }}
              aria-label="End month"
            />
          </label>
          <button
            type="submit"
            className="btn btn-primary hl-form-btn"
            disabled={!title.trim()}
          >
            <Plus size={22} strokeWidth={2.5} aria-hidden />
            Add Target
          </button>
        </form>
      </div>

      {targets.length === 0 ? (
        <div className="empty-state fade-up fade-up-delay-3">
          <Sparkles size={28} aria-hidden />
          <strong>No health targets for {monthLabel}</strong>
          Add a title, choose start and end month, and create as many as you want.
        </div>
      ) : (
        <ul className="hl-list fade-up fade-up-delay-3">
          {targets.map((target, index) => {
            const done = target.percent >= 100;
            const editing = editingId === target.id;
            return (
              <li
                key={target.id}
                className={`hl-item ${done ? 'done' : ''} ${burstId === target.id ? 'burst' : ''}`}
                style={{
                  animationDelay: `${0.04 * index}s`,
                  ['--tick' as string]: target.color,
                }}
              >
                <button
                  type="button"
                  className={`hl-check ${done ? 'on' : ''}`}
                  onClick={() => onToggle(target)}
                  aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                  style={{ ['--tick' as string]: target.color }}
                >
                  <span className="hl-check-ring" aria-hidden />
                  {done && <Check size={26} strokeWidth={3.2} />}
                </button>

                <div className="hl-item-ring" aria-hidden>
                  <ProgressRing
                    percent={target.percent}
                    size={72}
                    stroke={7}
                    color={target.color}
                    compact
                  />
                </div>

                <div className="hl-item-body">
                  {editing ? (
                    <div className="hl-edit">
                      <input
                        className="hl-edit-input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEdit();
                          }
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        aria-label="Edit target title"
                      />
                      <label className="goal-picker-field">
                        <span>Start</span>
                        <input
                          type="month"
                          value={editStart}
                          onChange={(e) => {
                            if (e.target.value) setEditStart(e.target.value);
                          }}
                          aria-label="Edit start month"
                        />
                      </label>
                      <label className="goal-picker-field">
                        <span>End</span>
                        <input
                          type="month"
                          value={editEnd}
                          onChange={(e) => {
                            if (e.target.value) setEditEnd(e.target.value);
                          }}
                          aria-label="Edit end month"
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary hl-edit-save"
                        onClick={saveEdit}
                        disabled={!editTitle.trim()}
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
                    <>
                      <p className="hl-title">{target.title}</p>
                      <p className="hl-range">
                        {formatMonthRange(target.startMonth, target.endMonth)}
                      </p>
                    </>
                  )}

                  <label className="hl-percent">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={target.percent}
                      onChange={(e) =>
                        setHealthTargetPercent(target.id, Number(e.target.value))
                      }
                      style={{ ['--tick' as string]: target.color }}
                      aria-label={`${target.title} percent achieved`}
                    />
                    <span>{target.percent}%</span>
                  </label>
                </div>

                {!editing && (
                  <div className="hl-item-actions">
                    <button
                      type="button"
                      className="hl-icon-btn"
                      aria-label="Edit target"
                      title="Edit"
                      onClick={() => startEdit(target)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="hl-icon-btn danger"
                      aria-label="Delete target"
                      title="Delete"
                      onClick={() => {
                        if (
                          window.confirm(`Delete this target?\n“${target.title}”`)
                        ) {
                          deleteHealthTarget(target.id);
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
    </div>
  );
}
