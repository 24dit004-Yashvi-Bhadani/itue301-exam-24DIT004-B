import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminAddDoctorPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [docName, setDocName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('500');
  const [docEmail, setDocEmail] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const feeNum = Number(consultationFee) || 0;
  const videoPreview = feeNum > 0 ? Math.round(feeNum * 0.8) : 0;

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (docEmail.trim() && !/^\d{10}$/.test(docPhone.trim())) {
      setError('Please enter a valid 10-digit phone number to create a doctor login account.');
      return;
    }

    setSubmitting(true);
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
          isAvailable,
        },
      });

      setSuccess(
        `Added ${data.doctor.name} (${data.doctor.specialization}, ₹${data.doctor.consultationFee})` +
          (docEmail.trim() ? ` with login ${docEmail.trim()} (password: 123456)` : '') +
          '.'
      );
      setDocName('');
      setSpecialization('');
      setConsultationFee('500');
      setDocEmail('');
      setDocPhone('');
      setIsAvailable(true);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to add doctor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <h1>Add Doctor</h1>
        <p className="page-subtitle">
          Onboard a new specialist to MediSlot and optionally provision their doctor login account.
        </p>
      </div>

      <div className="booking-grid">
        <div className="card">
          <h2 className="section-heading">Doctor Onboarding Form</h2>
          <form className="form-stack" onSubmit={handleAddDoctor}>
            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}
            {success && (
              <div className="alert alert-success" role="status">
                {success}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="admin-doc-name">Doctor Name</label>
              <input
                id="admin-doc-name"
                type="text"
                className="form-control"
                placeholder="e.g., Dr. Kavita Joshi"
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
                placeholder="e.g., Pediatrics"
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
                placeholder="doctor@medislot.in"
                value={docEmail}
                onChange={(e) => setDocEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="admin-doc-phone">10-Digit Phone (Optional)</label>
              <input
                id="admin-doc-phone"
                type="tel"
                inputMode="numeric"
                pattern="\d{10}"
                className="form-control"
                placeholder="10-digit mobile number (e.g., 9876543210)"
                value={docPhone}
                onChange={(e) => setDocPhone(e.target.value)}
              />
            </div>

            <fieldset className="fieldset-box">
              <legend className="fieldset-legend">Initial Availability</legend>
              <div className="radio-group">
                <label className="radio-option" htmlFor="avail-yes">
                  <input
                    id="avail-yes"
                    type="radio"
                    name="isAvailable"
                    checked={isAvailable === true}
                    onChange={() => setIsAvailable(true)}
                  />
                  <span>Available</span>
                </label>
                <label className="radio-option" htmlFor="avail-no">
                  <input
                    id="avail-no"
                    type="radio"
                    name="isAvailable"
                    checked={isAvailable === false}
                    onChange={() => setIsAvailable(false)}
                  />
                  <span>Unavailable</span>
                </label>
              </div>
            </fieldset>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Adding Doctor…' : 'Add Doctor'}
            </button>
          </form>
        </div>

        <aside className="card">
          <h2 className="section-heading">Onboarding Notes</h2>
          <div className="form-stack">
            <div className="fee-summary">
              <span>Standard In-Person Fee:</span>
              <strong className="fee-amount">₹{feeNum}</strong>
            </div>
            <div className="fee-summary">
              <span>Auto Video Consultation Fee (80%):</span>
              <strong className="fee-amount">₹{videoPreview}</strong>
            </div>
            <p className="page-subtitle">
              When an email and 10-digit phone number are provided, MediSlot automatically creates a linked Doctor user account with the default password <strong>123456</strong> and invalidates the cached doctor list.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
