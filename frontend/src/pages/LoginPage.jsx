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

  const isSignup = mode === 'register';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSignup) {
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
      const endpoint = isSignup ? '/api/v1/auth/register' : '/api/v1/auth/login';
      const payload = isSignup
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
    <section className="auth-stage-wrap" aria-label="Authentication">
      <div className={isSignup ? 'auth-stage is-signup' : 'auth-stage'}>
        {/* Visual / Quote Panel — Left on Log in, slides Right on Sign up */}
        <div className="auth-visual-pane">
          <div className="auth-visual-brand">MediSlot</div>

          <div className="auth-visual-center">
            <svg
              className="auth-illustration"
              viewBox="0 0 180 160"
              fill="none"
              aria-hidden="true"
            >
              {/* Decorative sparkles */}
              <path
                d="M140 24L143 32L151 35L143 38L140 46L137 38L129 35L137 32L140 24Z"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M42 36L44 41L49 43L44 45L42 50L40 45L35 43L40 41L42 36Z"
                stroke="#ccfbf1"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="148" cy="84" r="3" fill="#ccfbf1" />

              {/* Heart */}
              <path
                d="M90 100C90 100 54 78 54 53C54 40 64 31 76 31C83 31 88 35 90 40C92 35 97 31 104 31C116 31 126 40 126 53C126 78 90 100 90 100Z"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Medical Cross inside Heart */}
              <rect x="85" y="48" width="10" height="28" rx="3" fill="#ccfbf1" />
              <rect x="76" y="57" width="28" height="10" rx="3" fill="#ccfbf1" />

              {/* Caring Hand */}
              <path
                d="M36 122H60L77 109C82 105 89 106 93 111C96 115 95 121 90 124L78 131"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M54 139H101C106 139 111 137 115 134L134 118C138 114 138 108 134 105C130 102 125 103 121 106L104 120"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x="24"
                y="115"
                width="14"
                height="28"
                rx="3"
                stroke="#ccfbf1"
                strokeWidth="2.2"
              />
            </svg>

            <div className="auth-quote-box">
              {isSignup ? (
                <>
                  <p className="auth-quote">
                    &ldquo;Every journey to better health begins with a single appointment &mdash; welcome to MediSlot.&rdquo;
                  </p>
                  <p className="auth-quote-sub">
                    Create your patient account to book verified specialists, avoid slot clashes, and message your doctor seamlessly.
                  </p>
                </>
              ) : (
                <>
                  <p className="auth-quote">
                    &ldquo;Timely care begins the moment you step in &mdash; manage your clinic visits effortlessly.&rdquo;
                  </p>
                  <p className="auth-quote-sub">
                    Discover personalized specialist scheduling, real-time status tracking, and direct consultations with MediSlot.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="auth-visual-footer">
            MediSlot Multi-Speciality Clinic · 09:00 AM – 12:30 PM
          </div>
        </div>

        {/* White Form Card — Right on Log in, slides Left on Sign up */}
        <div className="auth-form-pane">
          <div className="auth-inner-card">
            <h1 className="auth-card-title">{isSignup ? 'Sign up' : 'Log in'}</h1>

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

              {isSignup && (
                <>
                  <div className="form-group">
                    <label htmlFor="auth-name">Full Name</label>
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      className="form-control"
                      placeholder="Full name"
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
                      placeholder="10-digit mobile number"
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
                  placeholder="Email address"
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
                    placeholder="Password"
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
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
                  ? isSignup
                    ? 'Creating Account…'
                    : 'Logging in…'
                  : isSignup
                    ? 'Sign up'
                    : 'Log in'}
              </button>
            </form>

            <p className="auth-switch-row">
              {isSignup ? (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    className="auth-switch-link"
                    onClick={() => switchMode('login')}
                  >
                    Log in
                  </button>
                </>
              ) : (
                <>
                  Need an account?{' '}
                  <button
                    type="button"
                    className="auth-switch-link"
                    onClick={() => switchMode('register')}
                  >
                    Sign up
                  </button>
                </>
              )}
            </p>

            {!isSignup && (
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
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
