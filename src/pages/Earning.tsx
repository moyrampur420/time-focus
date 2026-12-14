import { useMemo, useState, type FormEvent } from 'react';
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
import { Coins, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { formatTaka } from '../data/expenses';
import { useApp } from '../context/AppContext';
import type { PortfolioEarning, SourceCategory } from '../types';

const OPTIONS: {
  id: SourceCategory;
  title: string;
  hint: string;
  color: string;
}[] = [
  {
    id: 'active',
    title: 'Active Earning',
    hint: 'Work, sales, and effort you put in',
    color: '#5fbf4a',
  },
  {
    id: 'passive',
    title: 'Passive Earning',
    hint: 'Investments, DPS, and ongoing income',
    color: '#4a90e2',
  },
  {
    id: 'software',
    title: 'Software Earning',
    hint: 'Apps, products, and digital income',
    color: '#9b8fd9',
  },
];

const CHART_GRID = 'rgba(21, 37, 31, 0.08)';
const CHART_AXIS = '#95a59c';
const CHART_TOOLTIP = {
  background: '#ffffff',
  border: '1px solid rgba(21, 37, 31, 0.1)',
  borderRadius: 12,
  color: '#1a2e24',
  boxShadow: '0 8px 24px rgba(21, 37, 31, 0.08)',
};

function parseAmount(raw: string): number {
  const value = Number(raw.replace(/,/g, '').trim());
  return Number.isFinite(value) ? value : NaN;
}

export function Earning() {
  const {
    data,
    addPortfolioEarning,
    updatePortfolioEarning,
    deletePortfolioEarning,
  } = useApp();
  const [view, setView] = useState<SourceCategory>('active');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');

  const items = data.portfolioEarnings ?? [];
  const selected = OPTIONS.find((o) => o.id === view)!;
  const visible = items.filter((e) => e.category === view);

  const totals = useMemo(() => {
    const byCategory: Record<SourceCategory, number> = {
      active: 0,
      passive: 0,
      software: 0,
    };
    for (const item of items) byCategory[item.category] += item.amount;
    const total = byCategory.active + byCategory.passive + byCategory.software;
    return { ...byCategory, total };
  }, [items]);

  const pieData = OPTIONS.map((option) => ({
    name: option.title,
    amount: totals[option.id],
    color: option.color,
  })).filter((d) => d.amount > 0);

  const barData = visible.map((item) => ({
    id: item.id,
    name: item.title,
    amount: item.amount,
    color: item.color,
  }));

  const amountValue = parseAmount(amount);
  const canAdd = Boolean(title.trim()) && Number.isFinite(amountValue) && amountValue >= 0;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!canAdd) return;
    if (addPortfolioEarning(title, view, amountValue)) {
      setTitle('');
      setAmount('');
    }
  };

  const startEdit = (item: PortfolioEarning) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditAmount(String(item.amount));
  };

  const saveEdit = () => {
    if (!editingId) return;
    const value = parseAmount(editAmount);
    if (updatePortfolioEarning(editingId, editTitle, value)) {
      setEditingId(null);
      setEditTitle('');
      setEditAmount('');
    }
  };

  return (
    <div className="en-page">
      <header className="en-hero fade-up">
        <div>
          <h1 className="hero-feature">EARNING</h1>
          <p className="page-sub">
            Track Active, Passive, and Software earnings in BDT — and see your
            full portfolio
          </p>
        </div>
        <div className="en-hero-badge" aria-hidden>
          <Coins size={26} />
        </div>
      </header>

      <div className="en-total fade-up fade-up-delay-1">
        <div className="en-total-kicker">Total portfolio</div>
        <div className="en-total-value">{formatTaka(totals.total)}</div>
        <div className="en-total-hint">
          {items.length} earning{items.length === 1 ? '' : 's'} across 3 sources
        </div>
      </div>

      <div className="en-options fade-up fade-up-delay-1">
        {OPTIONS.map((option) => {
          const active = view === option.id;
          const share = totals.total
            ? Math.round((totals[option.id] / totals.total) * 100)
            : 0;
          return (
            <button
              key={option.id}
              type="button"
              className={`en-option ${active ? 'active' : ''}`}
              style={{ ['--en' as string]: option.color }}
              onClick={() => {
                setView(option.id);
                setEditingId(null);
              }}
            >
              <span className="en-option-title">{option.title}</span>
              <span className="en-option-hint">{option.hint}</span>
              <span className="en-option-amount">{formatTaka(totals[option.id])}</span>
              <span className="en-option-share">{share}% of portfolio</span>
            </button>
          );
        })}
      </div>

      <div className="grid-2 fade-up fade-up-delay-2" style={{ marginBottom: '1.25rem' }}>
        <div className="panel">
          <div className="panel-title">Portfolio mix</div>
          {pieData.length > 0 ? (
            <div className="chart-box en-chart-box">
              <ResponsiveContainer width="100%" height="100%" minHeight={260}>
                <PieChart key={pieData.map((d) => d.amount).join('-')}>
                  <Pie
                    data={pieData}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                    label={({ percent }) => `${Math.round((percent ?? 0) * 100)}%`}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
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
            <div className="chart-empty">Add earnings to see the mix</div>
          )}
        </div>
        <div className="panel">
          <div className="panel-title">{selected.title} breakdown</div>
          {barData.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis type="number" stroke={CHART_AXIS} fontSize={12} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke={CHART_AXIS}
                    fontSize={11}
                    width={120}
                    tickFormatter={(value: string) =>
                      value.length > 16 ? `${value.slice(0, 15)}…` : value
                    }
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP}
                    formatter={(value) => formatTaka(Number(value ?? 0))}
                  />
                  <Bar dataKey="amount" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {barData.map((row) => (
                      <Cell key={row.id} fill={row.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">No items in {selected.title} yet</div>
          )}
        </div>
      </div>

      <div className="panel goal-composer fade-up fade-up-delay-3">
        <div className="goal-composer-copy">
          <div className="goal-composer-kicker">Add to portfolio</div>
          <h2 className="goal-composer-title">{selected.title}</h2>
          <p className="goal-composer-range">Amount in BDT (৳)</p>
        </div>
        <form className="en-form" onSubmit={handleAdd}>
          <input
            className="hl-form-input"
            type="text"
            placeholder={`Name — e.g. ${
              view === 'active'
                ? 'Mosquito Net shop'
                : view === 'passive'
                  ? 'DPS'
                  : 'Ad Tracker Pro'
            }`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            aria-label="Earning title"
          />
          <label className="goal-picker-field">
            <span>Amount (BDT)</span>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="e.g. 50000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-label="Amount in BDT"
            />
          </label>
          <button type="submit" className="btn btn-primary hl-form-btn" disabled={!canAdd}>
            <Plus size={22} strokeWidth={2.5} aria-hidden />
            Add Earning
          </button>
        </form>
      </div>

      {visible.length === 0 ? (
        <div className="empty-state fade-up fade-up-delay-3">
          <Sparkles size={28} aria-hidden />
          <strong>No {selected.title.toLowerCase()} yet</strong>
          Add a name and an amount in BDT. You can create as many as you want.
        </div>
      ) : (
        <ul className="en-list fade-up fade-up-delay-3">
          {visible.map((item, index) => {
            const editing = editingId === item.id;
            return (
              <li
                key={item.id}
                className="en-item"
                style={{
                  animationDelay: `${0.04 * index}s`,
                  ['--en' as string]: item.color,
                }}
              >
                <div className="en-item-dot" aria-hidden />
                <div className="en-item-body">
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
                        aria-label="Edit earning title"
                      />
                      <label className="goal-picker-field">
                        <span>Amount (BDT)</span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                          aria-label="Edit amount in BDT"
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary hl-edit-save"
                        onClick={saveEdit}
                        disabled={!editTitle.trim() || !Number.isFinite(parseAmount(editAmount))}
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
                      <p className="en-item-title">{item.title}</p>
                      <p className="en-item-amount">{formatTaka(item.amount)}</p>
                    </>
                  )}
                </div>
                {!editing && (
                  <div className="hl-item-actions">
                    <button
                      type="button"
                      className="hl-icon-btn"
                      aria-label="Edit earning"
                      title="Edit"
                      onClick={() => startEdit(item)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="hl-icon-btn danger"
                      aria-label="Delete earning"
                      title="Delete"
                      onClick={() => {
                        if (window.confirm(`Delete this earning?\n“${item.title}”`)) {
                          deletePortfolioEarning(item.id);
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
