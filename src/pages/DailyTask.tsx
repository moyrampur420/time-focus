import { useMemo, useState, type FormEvent } from 'react';
import { format, subDays } from 'date-fns';
import { Check, ListTodo, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ProgressRing } from '../components/ProgressRing';
import { useApp } from '../context/AppContext';
import { toDateKey } from '../lib/dates';

export function DailyTask() {
  const { data, addDailyTask, toggleDailyTask, deleteDailyTask } = useApp();
  const [text, setText] = useState('');
  const [viewDate, setViewDate] = useState(toDateKey());

  const today = toDateKey();
  const yesterday = toDateKey(subDays(new Date(), 1));

  const tasks = data.dailyTasks;
  const doneIds = useMemo(() => {
    const set = new Set(
      data.dailyTaskCompletions
        .filter((c) => c.date === viewDate)
        .map((c) => c.taskId),
    );
    return set;
  }, [data.dailyTaskCompletions, viewDate]);

  const completed = tasks.filter((t) => doneIds.has(t.id)).length;
  const remaining = Math.max(0, tasks.length - completed);
  const pct = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const allDone = tasks.length > 0 && remaining === 0;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    addDailyTask(text);
    setText('');
  };

  const dateLabel = format(new Date(viewDate + 'T00:00:00'), 'EEEE, MMMM d');

  return (
    <div className="dt-page">
      <header className="mission-hero dt-hero fade-up">
        <div className="mission-hero-top">
          <div>
            <h1 className="hero-feature">DAILY TASK</h1>
            <p className="page-sub dt-hero-sub">
              Your everyday checklist — add it once, finish it every day
            </p>
          </div>
          <div className="dt-hero-badge" aria-hidden>
            <ListTodo size={26} />
          </div>
        </div>

        <div className="dt-day-switch">
          <button
            type="button"
            className={`dt-day-btn ${viewDate === today ? 'active' : ''}`}
            onClick={() => setViewDate(today)}
          >
            Today
          </button>
          <button
            type="button"
            className={`dt-day-btn ${viewDate === yesterday ? 'active' : ''}`}
            onClick={() => setViewDate(yesterday)}
          >
            Yesterday
          </button>
          <label className="dt-day-pick">
            <span>Pick day</span>
            <input
              type="date"
              value={viewDate}
              max={today}
              onChange={(e) => {
                if (e.target.value) setViewDate(e.target.value);
              }}
            />
          </label>
        </div>

        <div className="dt-hero-stats">
          <div className="dt-stat">
            <span className="dt-stat-value">{tasks.length}</span>
            <span className="dt-stat-label">Tasks</span>
          </div>
          <div className="dt-stat">
            <span className="dt-stat-value done">{completed}</span>
            <span className="dt-stat-label">Done</span>
          </div>
          <div className="dt-stat">
            <span className="dt-stat-value left">{remaining}</span>
            <span className="dt-stat-label">Left</span>
          </div>
        </div>
      </header>

      <div className="dt-layout fade-up fade-up-delay-1">
        <aside className="dt-progress-panel">
          <div className="dt-progress-date">{dateLabel}</div>
          <ProgressRing
            percent={pct}
            size={180}
            stroke={14}
            label={allDone ? 'All clear' : 'Complete'}
          />
          {allDone ? (
            <p className="dt-progress-msg celebrate">
              <Sparkles size={16} aria-hidden />
              Every task is done. Great day.
            </p>
          ) : (
            <p className="dt-progress-msg">
              {remaining} task{remaining === 1 ? '' : 's'} still open
            </p>
          )}
        </aside>

        <div className="dt-main">
          <form className="dt-add" onSubmit={handleAdd}>
            <input
              type="text"
              className="dt-add-input"
              placeholder="Add an everyday task…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="New daily task"
            />
            <button type="submit" className="btn btn-primary dt-add-btn">
              <Plus size={20} strokeWidth={2.5} aria-hidden />
              Add Task
            </button>
          </form>

          {tasks.length === 0 ? (
            <div className="dt-empty">
              <ListTodo size={36} aria-hidden />
              <strong>No daily tasks yet</strong>
              <p>Add the things you must finish every day — then check them off.</p>
            </div>
          ) : (
            <ul className="dt-list">
              {tasks.map((task, index) => {
                const done = doneIds.has(task.id);
                return (
                  <li
                    key={task.id}
                    className={`dt-item ${done ? 'done' : ''}`}
                    style={{ animationDelay: `${0.04 * index}s` }}
                  >
                    <button
                      type="button"
                      className={`dt-check ${done ? 'on' : ''}`}
                      onClick={() => toggleDailyTask(task.id, viewDate)}
                      aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                    >
                      {done && <Check size={22} strokeWidth={3} />}
                    </button>
                    <span className="dt-text">{task.text}</span>
                    <button
                      type="button"
                      className="dt-delete"
                      onClick={() => deleteDailyTask(task.id)}
                      aria-label="Delete task"
                      title="Remove from everyday list"
                    >
                      <Trash2 size={18} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
