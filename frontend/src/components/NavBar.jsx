import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProfileModal from './ProfileModal';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkClass = (path) =>
    location.pathname === path ? 'nav-link active' : 'nav-link';

  const brandTarget = !token
    ? '/'
    : role === 'doctor'
      ? '/doctor'
      : role === 'admin'
        ? '/admin'
        : '/my-appointments';

  return (
    <>
      <header className="site-header">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="nav-container">
          <Link to={brandTarget} className="brand">
            <span className="brand-mark" aria-hidden="true">
              M
            </span>
            <span>MediSlot</span>
          </Link>

          <nav aria-label="Primary">
            <ul className="nav-links">
              {!token && (
                <li>
                  <Link to="/" className={linkClass('/')}>
                    Login
                  </Link>
                </li>
              )}

              {token && role === 'patient' && (
                <>
                  <li>
                    <Link to="/book" className={linkClass('/book')}>
                      Book Appointment
                    </Link>
                  </li>
                  <li>
                    <Link to="/my-appointments" className={linkClass('/my-appointments')}>
                      My Appointments
                    </Link>
                  </li>
                  <li>
                    <Link to="/consultations" className={linkClass('/consultations')}>
                      Consultations
                    </Link>
                  </li>
                </>
              )}

              {token && role === 'doctor' && (
                <>
                  <li>
                    <Link to="/doctor" className={linkClass('/doctor')}>
                      Doctor Panel
                    </Link>
                  </li>
                  <li>
                    <Link to="/consultations" className={linkClass('/consultations')}>
                      Consultations
                    </Link>
                  </li>
                </>
              )}

              {token && role === 'admin' && (
                <>
                  <li>
                    <Link to="/admin" className={linkClass('/admin')}>
                      Doctor Availability
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/add-doctor" className={linkClass('/admin/add-doctor')}>
                      Add Doctor
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/appointments" className={linkClass('/admin/appointments')}>
                      Clinic Appointments
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>

          {token && (
            <div className="nav-user">
              <button
                type="button"
                className="profile-trigger-btn"
                aria-label={`Edit profile for ${user?.name || 'User'}`}
                onClick={() => setProfileOpen(true)}
                title="View & Edit Profile"
              >
                <span className="profile-icon-circle" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <span className="profile-trigger-text">
                  {user?.name || 'User'} <small>({role})</small>
                </span>
              </button>

              <button type="button" className="btn btn-outline" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {token && (
        <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      )}
    </>
  );
}
