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

export default function AdminPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Add Doctor form state
  const [docName, setDocName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('500');
  const [docEmail, setDocEmail] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [addingDoctor, setAddingDoctor] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadAdminData() {
      setLoading(true);
      setError('');
      try {
        const [docRes, apptRes] = await Promise.all([
          apiRequest('/api/v1/doctors'),
          apiRequest('/api/v1/appointments', { token }),
        ]);
        if (ignore) return;
        setDoctors(docRes.doctors || []);
        setAppointments(apptRes.appointments || []);
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Unable to load admin panel data.');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadAdminData();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    setNotice('');
    try {
      const data = await apiRequest(`/api/v1/doctors/${doctorId}`, {
        method: 'PATCH',
        token,
      });
      setDoctors((prev) =>
        prev.map((d) => (d._id === data.doctor._id ? data.doctor : d))
      );
      setNotice(`Updated availability for ${data.doctor.name} and invalidated doctors cache.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update doctor availability.');
    }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setAddingDoctor(true);

    try {
      const data = await apiRequest('/api/v1/doctors', {
        method: 'POST',
        token,
        body: {
          name: docName.trim(),
          specialization: specialization.trim(),
          consultationFee: Number(consultationFee),
          email: docEmail.trim() || undefined,
          phone: docPhone.trim() || undefined,
        },
      });

      setDoctors((prev) => [...prev, data.doctor].sort((a, b) => a.name.localeCompare(b.name)));
      setNotice(
        `Added ${data.doctor.name}` +
          (docEmail.trim() ? ` (login: ${docEmail.trim()}, default password: 123456)` : '') +
          '.'
      );
      setDocName('');
      setSpecialization('');
      setConsultationFee('500');
      setDocEmail('');
      setDocPhone('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to add doctor.');
    } finally {
      setAddingDoctor(false);
    }
  };

  return (
    <section className="panel-stack">
      <div className="page-header">
        <h1>Admin Panel</h1>
        <p className="page-subtitle">
          Welcome, {user?.name || 'Admin'}. Manage doctor availability, onboard doctors, and monitor clinic bookings.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="loading-bar" role="status">
          <progress aria-label="Loading admin tools" />
          <span>Loading clinic overview…</span>
        </div>
      ) : (
        <>
          <div className="card">
            <h2 className="section-heading">Doctor Availability (Invalidates Cache)</h2>
            <div className="availability-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-avail-item">
                  <p className="doctor-avail-name">{doc.name}</p>
                  <p className="doctor-avail-spec">
                    {doc.specialization} · ₹{doc.consultationFee}
                  </p>
                  <button
                    type="button"
                    className={doc.isAvailable ? 'btn btn-outline' : 'btn btn-primary'}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Available (Set Off)' : 'Unavailable (Set On)'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="section-heading">Add Doctor</h2>
            <form className="form-stack" onSubmit={handleAddDoctor}>
              <div className="admin-form-grid">
                <div className="form-group">
                  <label htmlFor="admin-doc-name">Doctor Name</label>
                  <input
                    id="admin-doc-name"
                    type="text"
                    className="form-control"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="admin-doc-spec">Specialization</label>
                  <input
                    id="admin-doc-spec"
                    type="text"
                    className="form-control"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="admin-doc-fee">Consultation Fee (₹100–₹5000)</label>
                  <input
                    id="admin-doc-fee"
                    type="number"
                    min={100}
                    max={5000}
                    className="form-control"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="admin-doc-email">Doctor Login Email (Optional)</label>
                  <input
                    id="admin-doc-email"
                    type="email"
                    className="form-control"
                    value={docEmail}
                    onChange={(e) => setDocEmail(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="admin-doc-phone">10-Digit Phone (Optional)</label>
                  <input
                    id="admin-doc-phone"
                    type="tel"
                    pattern="\d{10}"
                    className="form-control"
                    value={docPhone}
                    onChange={(e) => setDocPhone(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <button type="submit" className="btn btn-primary" disabled={addingDoctor}>
                  {addingDoctor ? 'Adding Doctor…' : 'Add Doctor'}
                </button>
              </div>
            </form>
          </div>

          <div className="card">
            <h2 className="section-heading">All Clinic Appointments ({appointments.length})</h2>
            {appointments.length === 0 ? (
              <p className="page-subtitle">No appointments booked yet.</p>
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
                    {appointments.map((appt) => (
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
        </>
      )}
    </section>
  );
}
