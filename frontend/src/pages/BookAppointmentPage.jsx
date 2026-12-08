import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALLOWED_TIME_SLOTS } from '../data/clinicConstants';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

function getTodayISO() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    async function loadDoctors() {
      setLoadingDoctors(true);
      try {
        const data = await apiRequest('/api/v1/doctors');
        if (ignore) return;
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load doctors list.');
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    }

    loadDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derived directly during render from selected doctor and visitType (never stored in state)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmation('');

    if (!doctorId) {
      setError('Please select a doctor.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/v1/appointments', {
        method: 'POST',
        token,
        body: {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
      });

      const booked = data.appointment;
      setConfirmation(
        `Booking confirmed! Appointment No: ${booked.appointmentNo} — Fee: ₹${booked.fee}`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p className="page-subtitle">
          Select a specialist, preferred date, and 30-minute clinic slot. Video visits carry a 20% discount.
        </p>
      </div>

      {loadingDoctors ? (
        <div className="loading-bar" role="status">
          <progress aria-label="Loading doctors" />
          <span>Loading doctors…</span>
        </div>
      ) : (
        <div className="booking-grid">
          <div className="card">
            <h2 className="section-heading">Appointment Details</h2>
            <form className="form-stack" onSubmit={handleSubmit}>
              {error && (
                <div className="alert alert-error" role="alert">
                  {error}
                </div>
              )}

              {confirmation && (
                <div className="alert alert-success" role="status">
                  {confirmation}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="book-doctor">Doctor</label>
                <select
                  id="book-doctor"
                  name="doctorId"
                  className="form-control"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                      {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="book-date">Appointment Date</label>
                <input
                  id="book-date"
                  name="date"
                  type="date"
                  className="form-control"
                  min={getTodayISO()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="book-slot">Time Slot</label>
                <select
                  id="book-slot"
                  name="timeSlot"
                  className="form-control"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {ALLOWED_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset className="fieldset-box">
                <legend className="fieldset-legend">Visit Type</legend>
                <div className="radio-group">
                  <label className="radio-option" htmlFor="visit-in-person">
                    <input
                      id="visit-in-person"
                      type="radio"
                      name="visitType"
                      value="in-person"
                      checked={visitType === 'in-person'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <span>In-Person (100%)</span>
                  </label>

                  <label className="radio-option" htmlFor="visit-video">
                    <input
                      id="visit-video"
                      type="radio"
                      name="visitType"
                      value="video"
                      checked={visitType === 'video'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <span>Video (80% fee)</span>
                  </label>
                </div>
              </fieldset>

              <div className="fee-summary" aria-live="polite">
                <span>Payable fee:</span>
                <strong className="fee-amount">₹{payableFee}</strong>
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting || !doctors.length}>
                {submitting ? 'Booking Appointment…' : 'Confirm Booking'}
              </button>
            </form>
          </div>

          <aside className="card" aria-label="Clinic specialists directory">
            <h2 className="section-heading">Clinic Specialists &amp; Fee Guide</h2>
            <p className="field-hint" style={{ marginTop: '-0.35rem', marginBottom: '1rem' }}>
              Click an available specialist below to select them in the booking form.
            </p>
            <div className="specialist-list">
              {doctors.map((doc) => {
                const isSelected = doc._id === doctorId;
                const videoFee = Math.round(doc.consultationFee * 0.8);
                return (
                  <button
                    key={doc._id}
                    type="button"
                    disabled={!doc.isAvailable}
                    className={isSelected ? 'specialist-card selected' : 'specialist-card'}
                    onClick={() => setDoctorId(doc._id)}
                  >
                    <div className="specialist-top">
                      <strong>{doc.name}</strong>
                      <span className={doc.isAvailable ? 'avail-pill on' : 'avail-pill off'}>
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                    <span className="specialist-spec">
                      {doc.specialization} · {doc.experience || '8+ years experience'}
                    </span>
                    <span className="specialist-fees">
                      In-Person: ₹{doc.consultationFee} · Video: ₹{videoFee}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
