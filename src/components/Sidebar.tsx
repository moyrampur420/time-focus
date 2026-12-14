import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  Clock3,
  Target,
  Rocket,
  Cake,
  Crosshair,
  Wallet,
  Menu,
  X,
  Sun,
  Crown,
  HeartPulse,
  Coins,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Props {
  open: boolean;
  onToggle: () => void;
}

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/daily-task', label: 'Daily Task', icon: ListTodo, hero: true },
  { to: '/golden-rules', label: '5 Golden Rules', icon: Crown, hero: true },
  { to: '/health', label: 'Health', icon: HeartPulse, hero: true },
  { to: '/time', label: 'Time Tracking', icon: Clock3 },
  { to: '/earning', label: 'Earning', icon: Coins, hero: true },
  { to: '/goals', label: 'GOAL', icon: Target, hero: true },
  { to: '/missions', label: 'MISSION', icon: Rocket, hero: true },
  { to: '/age', label: 'AGE', icon: Cake, hero: true },
  { to: '/target-by-age', label: 'Target by Age', icon: Crosshair, hero: true },
  { to: '/expenses', label: 'Expenses', icon: Wallet },
];

export function Sidebar({ open, onToggle }: Props) {
  const { email, logout } = useAuth();
  return (
    <>
      {open && <div className="backdrop" onClick={onToggle} aria-hidden />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-icon" aria-hidden>
            <Sun size={20} strokeWidth={2.4} />
          </div>
          <div>
            <div className="brand-mark">Time Focus</div>
            <div className="brand-sub">Salman · Daily Discipline</div>
          </div>
        </div>

        <nav className="nav-group">
          <div className="nav-label">Navigate</div>
          {links.map(({ to, label, icon: Icon, end, hero }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''} ${hero ? 'nav-hero' : ''}`
              }
              onClick={() => {
                if (window.innerWidth <= 800) onToggle();
              }}
            >
              <Icon className="icon" size={hero ? 22 : 18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-quote">
          <strong>Daily focus</strong>
          Every small step is progress. Make today count.
          {email ? (
            <button
              type="button"
              className="sidebar-logout"
              onClick={() => {
                void logout();
              }}
            >
              <LogOut size={14} aria-hidden />
              Sign out
            </button>
          ) : null}
        </div>
      </aside>

      <button
        type="button"
        className="mobile-toggle"
        onClick={onToggle}
        aria-label="Toggle menu"
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
    </>
  );
}
