import { useMemo } from 'react';
import {
  Banknote,
  CalendarClock,
  Crosshair,
  PiggyBank,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { addYears, format } from 'date-fns';
import { useApp } from '../context/AppContext';
import { daysUntilAge, parseBirthday } from '../lib/dates';
import { DEFAULT_BIRTHDAY } from '../lib/storage';

type Sector = {
  key: 'saving' | 'month' | 'day';
  label: string;
  value: string;
  hint: string;
  icon: typeof PiggyBank;
};

type AgeTarget = {
  age: number;
  title: string;
  subtitle: string;
  accent: 'mint' | 'gold';
  sectors: Sector[];
};

const TARGETS: AgeTarget[] = [
  {
    age: 30,
    title: 'Age 30',
    subtitle: 'First wealth checkpoint',
    accent: 'mint',
    sectors: [
      {
        key: 'saving',
        label: 'Saving',
        value: '৳50 Lakh',
        hint: 'At least 50 lacs in savings',
        icon: PiggyBank,
      },
      {
        key: 'month',
        label: 'Per month earning',
        value: '৳6 Lakh',
        hint: 'Monthly income target',
        icon: Wallet,
      },
      {
        key: 'day',
        label: 'Per day earning',
        value: '৳20,000',
        hint: 'Daily earning pace',
        icon: Banknote,
      },
    ],
  },
  {
    age: 32,
    title: 'Age 32',
    subtitle: 'Scale & compound',
    accent: 'gold',
    sectors: [
      {
        key: 'saving',
        label: 'Saving',
        value: '৳2 Crore',
        hint: 'At least 2 crore in savings',
        icon: PiggyBank,
      },
      {
        key: 'month',
        label: 'Per month earning',
        value: '৳60 Lakh – 1 Cr',
        hint: 'Monthly income target',
        icon: Wallet,
      },
      {
        key: 'day',
        label: 'Per day earning',
        value: '৳2,00,000',
        hint: 'Daily earning pace',
        icon: Banknote,
      },
    ],
  },
];

function formatDaysLeft(days: number): string {
  if (days <= 0) return 'Deadline reached';
  if (days === 1) return '1 day left';
  return `${days.toLocaleString()} days left`;
}

export function TargetByAge() {
  const { data } = useApp();
  const birthdayKey = data.birthday || DEFAULT_BIRTHDAY;
  const today = useMemo(() => new Date(), []);
  const birthday = useMemo(() => parseBirthday(birthdayKey), [birthdayKey]);

  const cards = useMemo(
    () =>
      TARGETS.map((target) => {
        const daysLeft = daysUntilAge(birthday, target.age, today);
        const deadline = addYears(birthday, target.age);
        return {
          ...target,
          daysLeft,
          reached: daysLeft <= 0,
          deadlineLabel: format(deadline, 'MMMM d, yyyy'),
        };
      }),
    [birthday, today],
  );

  return (
    <div className="tba-page">
      <header className="mission-hero tba-hero fade-up">
        <div className="mission-hero-top">
          <div>
            <h1 className="hero-feature">TARGET BY AGE</h1>
            <p className="page-sub">
              Wealth milestones by birthday — saving, monthly earning, and daily
              earning
            </p>
          </div>
          <div className="tba-hero-badge" aria-hidden>
            <Crosshair size={22} />
          </div>
        </div>
        <div className="tba-hero-meta">
          <span className="age-chip">
            <Sparkles size={15} aria-hidden />
            Two checkpoints · 30 &amp; 32
          </span>
          <span className="age-chip soft">
            <CalendarClock size={15} aria-hidden />
            Timed to your birthday
          </span>
        </div>
      </header>

      <div className="tba-stack">
        {cards.map((card, index) => (
          <section
            key={card.age}
            className={`tba-card tba-${card.accent} fade-up fade-up-delay-${Math.min(index + 1, 3)} ${card.reached ? 'reached' : ''}`}
          >
            <div className="tba-card-head">
              <div className="tba-card-title-wrap">
                <div className="tba-age-orb" aria-hidden>
                  <span>{card.age}</span>
                </div>
                <div>
                  <h2 className="tba-card-title">{card.title}</h2>
                  <p className="tba-card-sub">{card.subtitle}</p>
                </div>
              </div>
              <div className="tba-deadline">
                <div className="tba-deadline-label">Within this age by</div>
                <div className="tba-deadline-date">{card.deadlineLabel}</div>
                <div
                  className={`tba-deadline-days ${card.reached ? 'done' : ''}`}
                >
                  {formatDaysLeft(card.daysLeft)}
                </div>
              </div>
            </div>

            <div className="tba-sectors">
              {card.sectors.map((sector) => {
                const Icon = sector.icon;
                return (
                  <article
                    key={sector.key}
                    className={`tba-sector tba-sector-${sector.key}`}
                  >
                    <div className="tba-sector-icon" aria-hidden>
                      <Icon size={22} />
                    </div>
                    <div className="tba-sector-label">{sector.label}</div>
                    <div className="tba-sector-value">{sector.value}</div>
                    <div className="tba-sector-hint">{sector.hint}</div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
