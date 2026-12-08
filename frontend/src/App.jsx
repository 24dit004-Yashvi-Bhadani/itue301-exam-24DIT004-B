import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const AdminAddDoctorPage = lazy(() => import('./pages/AdminAddDoctorPage'));
const AdminAppointmentsPage = lazy(() => import('./pages/AdminAppointmentsPage'));
const ConsultationsPage = lazy(() => import('./pages/ConsultationsPage'));

function AppLayout() {
  const location = useLocation();
  const isFullScreen = location.pathname === '/consultations';

  return (
    <div className="app-shell">
      <NavBar />
      <main
        id="main-content"
        className={isFullScreen ? 'page-main page-main-full' : 'page-main'}
      >
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute requiredRole="patient">
                <BookAppointmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute requiredRole="patient">
                <MyAppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/consultations"
            element={
              <ProtectedRoute requiredRole={['patient', 'doctor']}>
                <Suspense
                  fallback={
                    <div className="loading-bar" role="status">
                      <progress aria-label="Loading consultations" />
                      <span>Loading consultations…</span>
                    </div>
                  }
                >
                  <ConsultationsPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor"
            element={
              <ProtectedRoute requiredRole="doctor">
                <Suspense
                  fallback={
                    <div className="loading-bar" role="status">
                      <progress aria-label="Loading doctor tools" />
                      <span>Loading doctor tools…</span>
                    </div>
                  }
                >
                  <DoctorPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <Suspense
                  fallback={
                    <div className="loading-bar" role="status">
                      <progress aria-label="Loading admin tools" />
                      <span>Loading admin tools…</span>
                    </div>
                  }
                >
                  <AdminPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/add-doctor"
            element={
              <ProtectedRoute requiredRole="admin">
                <Suspense
                  fallback={
                    <div className="loading-bar" role="status">
                      <progress aria-label="Loading add doctor form" />
                      <span>Loading add doctor page…</span>
                    </div>
                  }
                >
                  <AdminAddDoctorPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/appointments"
            element={
              <ProtectedRoute requiredRole="admin">
                <Suspense
                  fallback={
                    <div className="loading-bar" role="status">
                      <progress aria-label="Loading clinic appointments" />
                      <span>Loading clinic appointments…</span>
                    </div>
                  }
                >
                  <AdminAppointmentsPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AuthProvider>
  );
}
