import type { DatePeriod } from '../types';

const FILTERS: { id: DatePeriod; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'thisWeek', label: 'This Week' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'selectYear', label: 'Select Year' },
];

interface Props {
  period: DatePeriod;
  selectedYear: number;
  onPeriodChange: (period: DatePeriod) => void;
  onYearChange: (year: number) => void;
}

export function DateFilter({
  period,
  selectedYear,
  onPeriodChange,
  onYearChange,
}: Props) {
  const years = Array.from({ length: 8 }, (_, i) => new Date().getFullYear() - i);

  return (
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
      {period === 'selectYear' && (
        <select
          className="year-select"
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
  );
}
