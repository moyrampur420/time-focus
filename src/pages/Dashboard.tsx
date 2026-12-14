import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DateFilter } from '../components/DateFilter';
import { useApp } from '../context/AppContext';
import { PRAYERS, SLEEP_TIME, WAKE_TIME } from '../data/sources';
import {
  eachDayKeys,
  formatMinutes,
  getPeriodRange,
  goalMatchesPeriod,
  isDateInRange,
  toDateKey,
} from '../lib/dates';
import type { DatePeriod, PrayerName } from '../types';

const CHART_COLORS = ['#5fbf4a', '#5bb8c4', '#3d8f2e', '#f0a04b', '#9b8fd9', '#e85d5d'];
const CHART_GRID = 'rgba(21, 37, 31, 0.08)';
const CHART_AXIS = '#95a59c';
const CHART_TOOLTIP = {
  background: '#ffffff',
  border: '1px solid rgba(21, 37, 31, 0.1)',
  borderRadius: 12,
  color: '#1a2e24',
  boxShadow: '0 8px 24px rgba(21, 37, 31, 0.08)',
};

export function Dashboard() {
  const { data, togglePrayer, toggleSleep, toggleWake } = useApp();
  const [period, setPeriod] = useState<DatePeriod>('today');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const today = toDateKey();
  const selectedRange = getPeriodRange(period, selectedYear);
  const isSingleDay = period === 'today' || period === 'yesterday';
  const focusDate = isSingleDay ? toDateKey(selectedRange.start) : today;

  const routine =
    data.routines.find((r) => r.date === focusDate) ?? {
      date: focusDate,
      prayers: { fazar: false, zohor: false, asar: false, magriv: false, esha: false },
      sleep: false,
      wake: false,
    };

  const todayRange = getPeriodRange('today');
  const weekRange = getPeriodRange('thisWeek');
  const monthRange = getPeriodRange('thisMonth');

  const stats = useMemo(() => {
    const prayerScore = (start: Date, end: Date) => {
      const days = eachDayKeys(start, end);
      let done = 0;
      let total = 0;
      for (const day of days) {
        if (day > today) continue;
        const r = data.routines.find((x) => x.date === day);
        total += 5;
        if (r) {
          done += (Object.values(r.prayers) as boolean[]).filter(Boolean).length;
        }
      }
      return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
    };

    const timeStats = (start: Date, end: Date) => {
      const entries = data.timeEntries.filter((e) =>
        isDateInRange(e.date, start, end),
      );
      const planned = entries.reduce((s, e) => s + e.plannedMinutes, 0);
      const done = entries.filter((e) => e.completed === true).length;
      const missed = entries.filter((e) => e.completed === false).length;
      return { planned, done, missed, total: entries.length };
    };

    return {
      todayPrayer: prayerScore(todayRange.start, todayRange.end),
      weekPrayer: prayerScore(weekRange.start, weekRange.end),
      monthPrayer: prayerScore(monthRange.start, monthRange.end),
      todayTime: timeStats(todayRange.start, todayRange.end),
      weekTime: timeStats(weekRange.start, weekRange.end),
      monthTime: timeStats(monthRange.start, monthRange.end),
      selectedPrayer: prayerScore(selectedRange.start, selectedRange.end),
      selectedTime: timeStats(selectedRange.start, selectedRange.end),
    };
  }, [data, today, todayRange, weekRange, monthRange, selectedRange]);

  const periodPrayerChart = useMemo(() => {
    const days = eachDayKeys(selectedRange.start, selectedRange.end).filter(
      (d) => d <= today,
    );
    // Cap chart points for year views
    const sampled =
      days.length > 31
        ? days.filter((_, i) => i % Math.ceil(days.length / 31) === 0)
        : days;

    return sampled.map((day) => {
      const r = data.routines.find((x) => x.date === day);
      const count = r
        ? (Object.values(r.prayers) as boolean[]).filter(Boolean).length
        : 0;
      return {
        name: day.slice(5),
        prayers: count,
      };
    });
  }, [data.routines, selectedRange, today]);

  const periodTimePie = useMemo(() => {
    const entries = data.timeEntries.filter((e) =>
      isDateInRange(e.date, selectedRange.start, selectedRange.end),
    );
    return [
      { name: 'Completed', value: entries.filter((e) => e.completed === true).length },
      { name: 'Missed', value: entries.filter((e) => e.completed === false).length },
      { name: 'Pending', value: entries.filter((e) => e.completed === null).length },
    ].filter((x) => x.value > 0);
  }, [data.timeEntries, selectedRange]);

  const weekPrayerChart = useMemo(() => {
    const days = eachDayKeys(weekRange.start, weekRange.end);
    return days.map((day) => {
      const r = data.routines.find((x) => x.date === day);
      const count = r
        ? (Object.values(r.prayers) as boolean[]).filter(Boolean).length
        : 0;
      return {
        name: day.slice(5),
        prayers: count,
      };
    });
  }, [data.routines, weekRange]);

  const monthTimePie = useMemo(() => {
    const entries = data.timeEntries.filter((e) =>
      isDateInRange(e.date, monthRange.start, monthRange.end),
    );
    return [
      { name: 'Completed', value: entries.filter((e) => e.completed === true).length },
      { name: 'Missed', value: entries.filter((e) => e.completed === false).length },
      { name: 'Pending', value: entries.filter((e) => e.completed === null).length },
    ].filter((x) => x.value > 0);
  }, [data.timeEntries, monthRange]);

  const activeGoals = useMemo(() => {
    const now = new Date();
    return data.goals.filter((g) => goalMatchesPeriod(g, g.period, now));
  }, [data.goals]);

  const goalPct = activeGoals.length
    ? Math.round(
        (activeGoals.filter((g) => g.completed).length / activeGoals.length) * 100,
      )
    : 0;

  return (
    <div>
      <header className="page-header fade-up">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">{selectedRange.label}</p>
        </div>
        <DateFilter
          period={period}
          selectedYear={selectedYear}
          onPeriodChange={setPeriod}
          onYearChange={setSelectedYear}
        />
      </header>

      <section className="ritual-section fade-up fade-up-delay-1">
        <div className="ritual-heading">
          Five Daily Prayers · Compulsory
          {!isSingleDay && (
            <span style={{ marginLeft: '0.5rem', color: 'var(--text-dim)' }}>
              (checking for today)
            </span>
          )}
        </div>
        <div className="prayer-grid">
          {PRAYERS.map((p) => {
            const done = routine.prayers[p.id as PrayerName];
            return (
              <button
                key={p.id}
                type="button"
                className={`ritual-card ${done ? 'done' : ''}`}
                onClick={() => togglePrayer(focusDate, p.id)}
              >
                <div className="ritual-name">{p.label}</div>
                <div className="ritual-meta">Compulsory</div>
                <div className="ritual-check">
                  <Check size={14} strokeWidth={3} />
                </div>
              </button>
            );
          })}
        </div>

        <div className="sleep-grid">
          <button
            type="button"
            className={`ritual-card sleep-card sleep ${routine.sleep ? 'done' : ''}`}
            onClick={() => toggleSleep(focusDate)}
          >
            <div className="ritual-name">SLEEP {SLEEP_TIME}</div>
            <div className="ritual-meta">Night discipline</div>
            <div className="ritual-check">
              <Check size={14} strokeWidth={3} />
            </div>
          </button>
          <button
            type="button"
            className={`ritual-card sleep-card wake ${routine.wake ? 'done' : ''}`}
            onClick={() => toggleWake(focusDate)}
          >
            <div className="ritual-name">WAKE {WAKE_TIME}</div>
            <div className="ritual-meta">Morning start</div>
            <div className="ritual-check">
              <Check size={14} strokeWidth={3} />
            </div>
          </button>
        </div>
      </section>

      <div className="panel fade-up fade-up-delay-1" style={{ marginBottom: '1.25rem' }}>
        <div className="panel-title">Selected period · {selectedRange.label}</div>
        <div className="stat-row" style={{ marginBottom: '1rem' }}>
          <div className="stat-card">
            <div className="stat-label">Prayer rate</div>
            <div className="stat-value">{stats.selectedPrayer.pct}%</div>
            <div className="stat-hint">
              {stats.selectedPrayer.done}/{stats.selectedPrayer.total} prayers
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Planned time</div>
            <div className="stat-value">
              {formatMinutes(stats.selectedTime.planned)}
            </div>
            <div className="stat-hint">{stats.selectedTime.total} sessions</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Completed sessions</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>
              {stats.selectedTime.done}
            </div>
            <div className="stat-hint">Missed {stats.selectedTime.missed}</div>
          </div>
        </div>
        <div className="grid-2">
          <div>
            <div className="panel-title" style={{ fontSize: '0.9rem' }}>
              Prayer rhythm
            </div>
            {periodPrayerChart.some((d) => d.prayers > 0) ? (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={periodPrayerChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                    <XAxis dataKey="name" stroke={CHART_AXIS} fontSize={11} />
                    <YAxis domain={[0, 5]} stroke={CHART_AXIS} fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP} />
                    <Bar dataKey="prayers" fill="#5fbf4a" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="chart-empty">No prayer data for this period</div>
            )}
          </div>
          <div>
            <div className="panel-title" style={{ fontSize: '0.9rem' }}>
              Time sessions
            </div>
            {periodTimePie.length > 0 ? (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={periodTimePie}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {periodTimePie.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={CHART_TOOLTIP} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="chart-empty">No time data for this period</div>
            )}
          </div>
        </div>
      </div>

      <div className="ritual-heading fade-up fade-up-delay-2">Overview · Always visible</div>
      <div className="stat-row fade-up fade-up-delay-2">
        <div className="stat-card">
          <div className="stat-label">Today</div>
          <div className="stat-value">{stats.todayPrayer.pct}%</div>
          <div className="stat-hint">
            Prayers {stats.todayPrayer.done}/{stats.todayPrayer.total} · Time{' '}
            {formatMinutes(stats.todayTime.planned)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">This Week</div>
          <div className="stat-value">{stats.weekPrayer.pct}%</div>
          <div className="stat-hint">
            Prayers {stats.weekPrayer.done}/{stats.weekPrayer.total} · Done sessions{' '}
            {stats.weekTime.done}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">This Month</div>
          <div className="stat-value">{stats.monthPrayer.pct}%</div>
          <div className="stat-hint">
            Goals {goalPct}% · Time sessions {stats.monthTime.total}
          </div>
        </div>
      </div>

      <div className="grid-2 fade-up fade-up-delay-3">
        <div className="panel">
          <div className="panel-title">This Week · Prayer rhythm</div>
          {weekPrayerChart.some((d) => d.prayers > 0) ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekPrayerChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis dataKey="name" stroke={CHART_AXIS} fontSize={12} />
                  <YAxis domain={[0, 5]} stroke={CHART_AXIS} fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={CHART_TOOLTIP} />
                  <Bar dataKey="prayers" fill="#5bb8c4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">Mark prayers to see your weekly rhythm</div>
          )}
        </div>

        <div className="panel">
          <div className="panel-title">This Month · Time sessions</div>
          {monthTimePie.length > 0 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={monthTimePie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {monthTimePie.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">Add time entries to see monthly breakdown</div>
          )}
        </div>
      </div>
    </div>
  );
}
