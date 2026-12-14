import { useState, type FormEvent } from 'react';
import { LockKeyhole, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await login(email, password);
      if (!result.ok) setError(result.error);
    } catch {
      setError('Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card fade-up">
        <div className="login-brand">
          <div className="login-brand-icon" aria-hidden>
            <Sun size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div className="login-brand-mark">Time Focus</div>
            <div className="login-brand-sub">Salman · Daily Discipline</div>
          </div>
        </div>

        <h1 className="login-title">Sign in</h1>
        <p className="login-sub">Enter your email and password to open your portfolio</p>

        <form className="login-form" onSubmit={onSubmit}>
          <label className="login-field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@email.com"
            />
          </label>
          <label className="login-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </label>

          {error ? <div className="login-error">{error}</div> : null}

          <button type="submit" className="btn btn-primary login-btn" disabled={busy}>
            <LockKeyhole size={18} aria-hidden />
            {busy ? 'Signing in…' : 'Enter Time Focus'}
          </button>
        </form>
      </div>
    </div>
  );
}
