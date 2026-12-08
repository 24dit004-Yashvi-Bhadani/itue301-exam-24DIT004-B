import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import ConsultationChatModal from '../components/ConsultationChatModal';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');
  const [chatAppointment, setChatAppointment] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function fetchAppointments(showLoader = true) {
      if (showLoader) setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/api/v1/appointments/my', {
          token,
        });
        if (!ignore) {
          setAppointments(data.appointments || []);
        }
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (!ignore && showLoader) {
          setLoading(false);
        }
      }
    }

    fetchAppointments(true);
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const data = await apiRequest(`/api/v1/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        token,
      });

      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to cancel appointment.');
    }
  };

  const handleOpenChat = (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (target) {
      setChatAppointment(target);
    }
  };

  // Client-side filtering + always move completed appointments to the bottom
  const filteredAppointments = appointments
    .filter(
      (a) =>
        (statusFilter === 'All' || a.status === statusFilter) &&
        (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
    )
    .sort((a, b) => {
      const aCompleted = a.status === 'completed' ? 1 : 0;
      const bCompleted = b.status === 'completed' ? 1 : 0;
      return aCompleted - bCompleted;
    });

  const activeCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const videoCount = appointments.filter((a) => a.visitType === 'video').length;

  return (
    <section>
      <div className="page-header">
        <h1>My Appointments</h1>
        <p className="page-subtitle">
          Track your clinic bookings, filter by status or visit type, and chat during active consultations.
        </p>
      </div>

      {!loading && !error && (
        <div className="summary-strip" aria-label="Appointment summary">
          <div className="summary-card">
            <span className="summary-label">Total Bookings</span>
            <strong className="summary-value">{appointments.length}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Active / Upcoming</span>
            <strong className="summary-value">{activeCount}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Completed Visits</span>
            <strong className="summary-value">{completedCount}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Video Visits</span>
            <strong className="summary-value">{videoCount}</strong>
          </div>
        </div>
      )}

      <div className="filters-bar" role="region" aria-label="Appointment filters">
        <div className="filter-item">
          <label htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="checked-in">checked-in</option>
            <option value="in-consultation">in-consultation</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="filter-visit-type">Visit Type</label>
          <select
            id="filter-visit-type"
            className="form-control"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </div>
      </div>

      {loading && (
        <div className="loading-bar" role="status" style={{ marginTop: '1.25rem' }}>
          <progress aria-label="Loading appointments" />
          <span>Loading your appointments…</span>
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert" style={{ marginTop: '1.25rem' }}>
          {error}
        </div>
      )}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="card" style={{ marginTop: '1.25rem' }}>
          <p className="page-subtitle">No appointments match the selected filters.</p>
        </div>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || appt.doctorName || 'Assigned Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
              onOpenChat={handleOpenChat}
            />
          ))}
        </div>
      )}

      <ConsultationChatModal
        appointment={chatAppointment}
        onClose={() => setChatAppointment(null)}
      />
    </section>
  );
}
