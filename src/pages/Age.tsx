import { useMemo } from 'react';
import {
  Cake,
  CalendarHeart,
  Gift,
  Hourglass,
  PartyPopper,
  Sparkles,
  Timer,
} from 'lucide-react';
import { format } from 'date-fns';
import { useApp } from '../context/AppContext';
import {
  daysUntilAge,
  getAgeParts,
  getNextBirthday,
  parseBirthday,
  toDateKey,
} from '../lib/dates';
import { DEFAULT_BIRTHDAY } from '../lib/storage';

const MILESTONE_AGES = [30, 32, 34, 35, 36, 37, 38, 39, 40] as const;

function formatDays(n: number): string {
  const abs = Math.abs(n);
  if (abs === 1) return '1 day';
  return `${abs.toLocaleString()} days`;
}

export function Age() {
  const { data, setBirthday } = useApp();
  const birthdayKey = data.birthday || DEFAULT_BIRTHDAY;
  const today = useMemo(() => new Date(), []);

  const birthday = useMemo(() => parseBirthday(birthdayKey), [birthdayKey]);
  const age = useMemo(() => getAgeParts(birthday, today), [birthday, today]);
  const next = useMemo(() => getNextBirthday(birthday, today), [birthday, today]);

  const milestones = useMemo(
    () =>
      MILESTONE_AGES.map((targetAge) => {
        const daysLeft = daysUntilAge(birthday, targetAge, today);
        return {
          targetAge,
          daysLeft,
          reached: daysLeft <= 0,
          date: format(
            new Date(
              birthday.getFullYear() + targetAge,
              birthday.getMonth(),
              birthday.getDate(),
            ),
            'MMM d, yyyy',
          ),
        };
      }),
    [birthday, today],
  );

  return (
    <div className="age-page">
      <header className="mission-hero age-hero fade-up">
        <div className="mission-hero-top">
          <div>
            <h1 className="hero-feature">AGE</h1>
            <p className="page-sub">
              Your life clock — age today, next birthday, and milestones ahead
            </p>
          </div>
          <label className="age-birthday-picker">
            <CalendarHeart size={18} aria-hidden />
            <span>Birthday</span>
            <input
              type="date"
              value={birthdayKey}
              max={toDateKey()}
              onChange={(e) => {
                if (e.target.value) setBirthday(e.target.value);
              }}
            />
          </label>
        </div>
        <div className="age-hero-meta">
          <span className="age-chip">
            <Cake size={15} aria-hidden />
            Born {format(birthday, 'MMMM d, yyyy')}
          </span>
          <span className="age-chip soft">
            <Sparkles size={15} aria-hidden />
            As of {format(today, 'EEEE, MMM d, yyyy')}
          </span>
        </div>
      </header>

      <section className="age-now fade-up fade-up-delay-1">
        <div className="age-now-label">
          <Timer size={18} aria-hidden />
          Current age
        </div>
        <div className="age-now-grid">
          <div className="age-unit years">
            <div className="age-unit-icon" aria-hidden>
              <Hourglass size={22} />
            </div>
            <div className="age-unit-value">{age.years}</div>
            <div className="age-unit-label">Years</div>
          </div>
          <div className="age-unit months">
            <div className="age-unit-icon" aria-hidden>
              <CalendarHeart size={22} />
            </div>
            <div className="age-unit-value">{age.months}</div>
            <div className="age-unit-label">Months</div>
          </div>
          <div className="age-unit days">
            <div className="age-unit-icon" aria-hidden>
              <Sparkles size={22} />
            </div>
            <div className="age-unit-value">{age.days}</div>
            <div className="age-unit-label">Days</div>
          </div>
        </div>
        <p className="age-now-summary">
          You are <strong>{age.years}</strong> years, <strong>{age.months}</strong>{' '}
          months, and <strong>{age.days}</strong> days old today.
        </p>
      </section>

      <section className="age-next panel fade-up fade-up-delay-2">
        <div className="age-next-icon" aria-hidden>
          <PartyPopper size={26} />
        </div>
        <div className="age-next-body">
          <div className="panel-title" style={{ marginBottom: '0.35rem' }}>
            Next birthday
          </div>
          {next.isToday ? (
            <p className="age-next-headline celebrate">
              Happy birthday — you turn <strong>{next.turningAge}</strong> today!
            </p>
          ) : (
            <p className="age-next-headline">
              <strong>{formatDays(next.daysLeft)}</strong> left until you turn{' '}
              <strong>{next.turningAge}</strong>
            </p>
          )}
          <p className="age-next-sub">
            {format(next.next, 'EEEE, MMMM d, yyyy')} · Age in year:{' '}
            <strong>{next.turningAge}</strong>
          </p>
        </div>
        <div className="age-countdown" aria-label={`${next.daysLeft} days left`}>
          <span className="age-countdown-num">{next.daysLeft}</span>
          <span className="age-countdown-label">
            {next.daysLeft === 1 ? 'day' : 'days'}
          </span>
        </div>
      </section>

      <section className="fade-up fade-up-delay-3">
        <div className="age-milestones-head">
          <Gift size={18} aria-hidden />
          <h2>Milestone countdown</h2>
        </div>
        <p className="page-sub age-milestones-sub">
          Days remaining until each birthday age
        </p>
        <div className="age-milestones">
          {milestones.map((m, i) => (
            <article
              key={m.targetAge}
              className={`age-milestone ${m.reached ? 'reached' : ''}`}
              style={{ animationDelay: `${0.05 * i}s` }}
            >
              <div className="age-milestone-top">
                <div className="age-milestone-badge" aria-hidden>
                  <Cake size={18} />
                </div>
                <div>
                  <div className="age-milestone-age">{m.targetAge} years</div>
                  <div className="age-milestone-date">{m.date}</div>
                </div>
              </div>
              <div className="age-milestone-days">
                {m.reached ? (
                  <span className="passed">Reached</span>
                ) : (
                  <>
                    <strong>{m.daysLeft.toLocaleString()}</strong>
                    <span>days left</span>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
