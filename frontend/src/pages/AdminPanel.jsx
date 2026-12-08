import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [feeInputs, setFeeInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadDoctors() {
      setLoading(true);
      setError('');
      try {
        const docRes = await apiRequest('/api/v1/doctors');
        if (ignore) return;
        const list = docRes.doctors || [];
        setDoctors(list);
        const initialFees = {};
        for (const d of list) {
          initialFees[d._id] = String(d.consultationFee);
        }
        setFeeInputs(initialFees);
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Unable to load doctors.');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDoctors();
    return () => {
      ignore = true;
    };
  }, [logout, navigate]);

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    setNotice('');
    setSavingId(doctorId);
    try {
      const data = await apiRequest(`/api/v1/doctors/${doctorId}`, {
        method: 'PATCH',
        token,
      });
      setDoctors((prev) =>
        prev.map((d) => (d._id === data.doctor._id ? data.doctor : d))
      );
      setNotice(
        `Updated availability for ${data.doctor.name} (${data.doctor.isAvailable ? 'Available' : 'Unavailable'}) and invalidated cache.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update doctor availability.');
    } finally {
      setSavingId('');
    }
  };

  const handleUpdateFee = async (e, doctor) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const nextFee = Number(feeInputs[doctor._id]);
    if (Number.isNaN(nextFee) || nextFee < 100 || nextFee > 5000) {
      setError('Consultation fee must be between ₹100 and ₹5000.');
      return;
    }

    setSavingId(doctor._id);
    try {
      const data = await apiRequest(`/api/v1/doctors/${doctor._id}`, {
        method: 'PATCH',
        token,
        body: { consultationFee: nextFee },
      });
      setDoctors((prev) =>
        prev.map((d) => (d._id === data.doctor._id ? data.doctor : d))
      );
      setFeeInputs((prev) => ({
        ...prev,
        [doctor._id]: String(data.doctor.consultationFee),
      }));
      setNotice(
        `Updated consultation fee for ${data.doctor.name} to ₹${data.doctor.consultationFee} (Video: ₹${Math.round(data.doctor.consultationFee * 0.8)}) and invalidated cache.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update consultation fee.');
    } finally {
      setSavingId('');
    }
  };

  return (
    <section className="panel-stack">
      <div className="page-header">
        <h1>Doctor Availability &amp; Fees</h1>
        <p className="page-subtitle">
          Welcome, {user?.name || 'Admin'}. Toggle specialist availability and update consultation fees (automatically invalidates cache).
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
          <progress aria-label="Loading doctors" />
          <span>Loading doctors…</span>
        </div>
      ) : (
        <div className="card">
          <h2 className="section-heading">Doctor Availability &amp; Fee Management</h2>
          <div className="availability-list">
            {doctors.map((doc) => {
              const videoFee = Math.round(doc.consultationFee * 0.8);
              const isSaving = savingId === doc._id;
              return (
                <div key={doc._id} className="doctor-avail-item">
                  <div className="doctor-avail-header">
                    <div>
                      <p className="doctor-avail-name">{doc.name}</p>
                      <p className="doctor-avail-spec">{doc.specialization}</p>
                    </div>
                    <span className={doc.isAvailable ? 'avail-pill on' : 'avail-pill off'}>
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>

                  <div className="doctor-fee-strip">
                    <span>
                      In-Person Fee: <strong>₹{doc.consultationFee}</strong>
                    </span>
                    <span>
                      Video (80%): <strong>₹{videoFee}</strong>
                    </span>
                  </div>

                  <div className="doctor-avail-controls">
                    <button
                      type="button"
                      disabled={isSaving}
                      className={doc.isAvailable ? 'btn btn-outline' : 'btn btn-primary'}
                      onClick={() => handleToggleAvailability(doc._id)}
                    >
                      {doc.isAvailable ? 'Set Unavailable' : 'Set Available'}
                    </button>

                    <form
                      className="admin-fee-row"
                      onSubmit={(e) => handleUpdateFee(e, doc)}
                    >
                      <label htmlFor={`fee-${doc._id}`} className="visually-hidden">
                        Consultation fee for {doc.name}
                      </label>
                      <input
                        id={`fee-${doc._id}`}
                        type="number"
                        min={100}
                        max={5000}
                        className="form-control"
                        value={feeInputs[doc._id] ?? ''}
                        onChange={(e) =>
                          setFeeInputs((prev) => ({
                            ...prev,
                            [doc._id]: e.target.value,
                          }))
                        }
                        required
                      />
                      <button
                        type="submit"
                        className="btn btn-outline"
                        disabled={isSaving}
                      >
                        Save Fee
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
