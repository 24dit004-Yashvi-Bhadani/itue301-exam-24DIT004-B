import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function getHomePathForRole(role) {
  if (role === 'doctor') return '/doctor';
  if (role === 'admin') return '/admin';
  return '/my-appointments';
}

export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole) {
    const allowed = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!allowed.includes(role)) {
      return <Navigate to={getHomePathForRole(role)} replace />;
    }
  }

  return children;
}
