import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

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
              <li>
                <Link to="/admin" className={linkClass('/admin')}>
                  Admin Panel
                </Link>
              </li>
            )}
          </ul>
        </nav>

        {token && (
          <div className="nav-user">
            <span>
              {user?.name || 'User'} ({role})
            </span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
