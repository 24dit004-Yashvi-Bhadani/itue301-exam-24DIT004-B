import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '—';
  const part = String(rawDate).slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(part);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : part;
}

export default function AdminAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');
  const [doctorFilter, setDoctorFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadAllAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest('/api/v1/appointments', { token });
        if (!ignore) {
          setAppointments(res.appointments || []);
        }
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Unable to load clinic appointments.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadAllAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const doctorNames = Array.from(
    new Set(appointments.map((a) => a.doctorId?.name).filter(Boolean))
  ).sort();

  const filtered = appointments
    .filter(
      (a) =>
        (statusFilter === 'All' || a.status === statusFilter) &&
        (visitTypeFilter === 'All' || a.visitType === visitTypeFilter) &&
        (doctorFilter === 'All' || a.doctorId?.name === doctorFilter)
    )
    .sort((a, b) => {
      const aDone = a.status === 'completed' ? 1 : 0;
      const bDone = b.status === 'completed' ? 1 : 0;
      return aDone - bDone;
    });

  const activeCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;

  return (
    <section className="panel-stack">
      <div className="page-header">
        <h1>All Clinic Appointments</h1>
        <p className="page-subtitle">
          Monitor every booking across all specialists and patients. Completed appointments appear at the bottom.
        </p>
      </div>

      {!loading && !error && (
        <div className="summary-strip" aria-label="Clinic appointment summary">
          <div className="summary-card">
            <span className="summary-label">Total Appointments</span>
            <strong className="summary-value">{appointments.length}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Active / Upcoming</span>
            <strong className="summary-value">{activeCount}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Completed</span>
            <strong className="summary-value">{completedCount}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Cancelled</span>
            <strong className="summary-value">{cancelledCount}</strong>
          </div>
        </div>
      )}

      <div className="filters-bar" role="region" aria-label="Clinic appointment filters">
        <div className="filter-item">
          <label htmlFor="admin-filter-doctor">Doctor</label>
          <select
            id="admin-filter-doctor"
            className="form-control"
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
          >
            <option value="All">All Doctors</option>
            {doctorNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="admin-filter-status">Status</label>
          <select
            id="admin-filter-status"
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
          <label htmlFor="admin-filter-visit">Visit Type</label>
          <select
            id="admin-filter-visit"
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

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-bar" role="status">
          <progress aria-label="Loading appointments" />
          <span>Loading clinic appointments…</span>
        </div>
      ) : (
        <div className="card">
          <h2 className="section-heading">Appointments ({filtered.length})</h2>
          {filtered.length === 0 ? (
            <p className="page-subtitle">No appointments match the selected filters.</p>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Appt No</th>
                    <th scope="col">Patient</th>
                    <th scope="col">Doctor</th>
                    <th scope="col">Date &amp; Slot</th>
                    <th scope="col">Visit</th>
                    <th scope="col">Fee</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((appt) => (
                    <tr key={appt._id}>
                      <td>{appt.appointmentNo}</td>
                      <td>{appt.patientId?.name || 'Patient'}</td>
                      <td>{appt.doctorId?.name || 'Doctor'}</td>
                      <td>
                        {formatDateDDMMYYYY(appt.date)} · {appt.timeSlot}
                      </td>
                      <td>{appt.visitType}</td>
                      <td>₹{appt.fee}</td>
                      <td>{appt.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
