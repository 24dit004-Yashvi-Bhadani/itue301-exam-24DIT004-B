import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ConsultationChatModal from '../components/ConsultationChatModal';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS_LABEL = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Mark Completed',
};

function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '—';
  const part = String(rawDate).slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(part);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : part;
}

export default function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chatAppointment, setChatAppointment] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function loadDoctorAppointments() {
      setLoading(true);
      setError('');
      try {
        const apptRes = await apiRequest('/api/v1/appointments', { token });
        if (ignore) return;
        setAppointments(apptRes.appointments || []);
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Unable to load your appointments.');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDoctorAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (appointmentId) => {
    try {
      const data = await apiRequest(`/api/v1/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        token,
      });
      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );

      // Pop up the patient-doctor conversation dialog when Start Consultation moves status to in-consultation
      if (updated.status === 'in-consultation') {
        setChatAppointment(updated);
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to advance appointment status.');
    }
  };

  const sortedAppointments = [...appointments].sort((a, b) => {
    const aDone = a.status === 'completed' ? 1 : 0;
    const bDone = b.status === 'completed' ? 1 : 0;
    return aDone - bDone;
  });

  return (
    <section className="panel-stack">
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="page-subtitle">
          Welcome, {user?.name || 'Doctor'}. View your assigned appointments and consult with patients.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-bar" role="status">
          <progress aria-label="Loading doctor tools" />
          <span>Loading your appointments…</span>
        </div>
      ) : (
        <div className="card">
          <h2 className="section-heading">My Patient Visit Queue</h2>
          {sortedAppointments.length === 0 ? (
            <p className="page-subtitle">No appointments assigned to you yet.</p>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Appt No</th>
                    <th scope="col">Patient</th>
                    <th scope="col">Date &amp; Slot</th>
                    <th scope="col">Visit</th>
                    <th scope="col">Fee</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedAppointments.map((appt) => {
                    const nextLabel = NEXT_STATUS_LABEL[appt.status];
                    return (
                      <tr key={appt._id}>
                        <td>{appt.appointmentNo}</td>
                        <td>{appt.patientId?.name || 'Patient'}</td>
                        <td>
                          {formatDateDDMMYYYY(appt.date)} · {appt.timeSlot}
                        </td>
                        <td>{appt.visitType}</td>
                        <td>₹{appt.fee}</td>
                        <td>{appt.status}</td>
                        <td>
                          <div className="action-row">
                            {nextLabel && (
                              <button
                                type="button"
                                className={
                                  appt.status === 'checked-in'
                                    ? 'btn btn-primary'
                                    : 'btn btn-outline'
                                }
                                style={{
                                  minHeight: '36px',
                                  padding: '0.35rem 0.75rem',
                                  fontSize: '0.85rem',
                                }}
                                onClick={() => handleAdvanceStatus(appt._id)}
                              >
                                {nextLabel}
                              </button>
                            )}

                            {(appt.status === 'in-consultation' ||
                              appt.status === 'completed') && (
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{
                                  minHeight: '36px',
                                  padding: '0.35rem 0.75rem',
                                  fontSize: '0.85rem',
                                }}
                                onClick={() => setChatAppointment(appt)}
                              >
                                {appt.status === 'in-consultation' ? 'Open Chat' : 'View Chat'}
                              </button>
                            )}

                            {!nextLabel && appt.status === 'cancelled' && (
                              <span className="field-hint">Cancelled</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ConsultationChatModal
        appointment={chatAppointment}
        onClose={() => setChatAppointment(null)}
      />
    </section>
  );
}
