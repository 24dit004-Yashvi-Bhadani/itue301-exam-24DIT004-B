import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';

function getLandingPath(userRole) {
  if (userRole === 'doctor') return '/doctor';
  if (userRole === 'admin') return '/admin';
  return '/my-appointments';
}

export default function LoginPage() {
  const { login, token, role } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!name.trim() || !email.trim() || !phone.trim() || !password) {
        setError('Please complete all required registration fields.');
        return;
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        setError('Phone number must be exactly 10 digits.');
        return;
      }
    } else if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/v1/auth/register' : '/api/v1/auth/login';
      const payload =
        mode === 'register'
          ? {
              name: name.trim(),
              email: email.trim().toLowerCase(),
              phone: phone.trim(),
              password,
            }
          : {
              email: email.trim().toLowerCase(),
              password,
            };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: payload,
      });

      login(data.user, data.token);
      navigate(getLandingPath(data.user?.role));
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail, demoPassword) => {
    setMode('login');
    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/v1/auth/login', {
        method: 'POST',
        body: { email: demoEmail, password: demoPassword },
      });
      login(data.user, data.token);
      navigate(getLandingPath(data.user?.role));
    } catch (err) {
      setError(err.message || 'Demo sign-in failed. Make sure backend and seed script ran.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-wrapper">
      <div className="page-header">
        <h1>{mode === 'login' ? 'Sign in to MediSlot' : 'Create Patient Account'}</h1>
        <p className="page-subtitle">
          Book clinic visits, track appointments, and manage consultations.
        </p>
      </div>

      <div className="card">
        <div className="mode-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            className="mode-tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            className="mode-tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        {token && (
          <div className="alert alert-success" role="status" style={{ marginBottom: '1rem' }}>
            Currently signed in as <strong>{role}</strong>. Use the navigation bar above.
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  className="form-control"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="auth-phone">Phone Number</label>
                <span id="auth-phone-hint" className="field-hint">
                  10-digit mobile number (e.g., 9876543210).
                </span>
                <input
                  id="auth-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  className="form-control"
                  autoComplete="tel"
                  pattern="\d{10}"
                  aria-describedby="auth-phone-hint"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email Address</label>
            <span id="auth-email-hint" className="field-hint">
              Format: name@example.com
            </span>
            <input
              id="auth-email"
              name="email"
              type="email"
              className="form-control"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="auth-email-hint"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <span id="auth-password-hint" className="field-hint">
              Minimum 6 characters.
            </span>
            <div className="password-row">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                aria-describedby="auth-password-hint"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? mode === 'register'
                ? 'Creating Account…'
                : 'Signing In…'
              : mode === 'register'
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <div className="demo-box">
          <span className="field-hint">Quick sign-in (default password: 123456):</span>
          <div className="demo-actions">
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => handleQuickDemoLogin('patient@medislot.in', '123456')}
            >
              Patient
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => handleQuickDemoLogin('admin@medislot.in', '123456')}
            >
              Admin
            </button>
          </div>
          <div className="demo-doctors-grid">
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => handleQuickDemoLogin('ananya@medislot.in', '123456')}
            >
              Dr. Ananya
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => handleQuickDemoLogin('rohan@medislot.in', '123456')}
            >
              Dr. Rohan
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => handleQuickDemoLogin('meera@medislot.in', '123456')}
            >
              Dr. Meera
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => handleQuickDemoLogin('vikram@medislot.in', '123456')}
            >
              Dr. Vikram
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
