import { useEffect, useId, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfileModal({ open, onClose }) {
  const { user, token, role, updateUser } = useAuth();
  const dialogRef = useRef(null);
  const titleId = useId();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [specialization, setSpecialization] = useState('');
  const [experience, setExperience] = useState('');
  const [about, setAbout] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open || !token) return;
    let ignore = false;

    async function fetchProfile() {
      setLoading(true);
      setError('');
      setSavedMsg('');
      try {
        const data = await apiRequest('/api/v1/auth/me', { token });
        if (ignore) return;
        setName(data.user?.name || '');
        setPhone(data.user?.phone || '');
        if (data.doctorProfile) {
          setSpecialization(data.doctorProfile.specialization || '');
          setExperience(data.doctorProfile.experience || '');
          setAbout(data.doctorProfile.about || '');
        }
      } catch (err) {
        if (!ignore) setError(err.message || 'Unable to load profile.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    fetchProfile();
    return () => {
      ignore = true;
    };
  }, [open, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');

    if (!name.trim()) {
      setError('Name cannot be empty.');
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
      };
      if (role === 'doctor') {
        payload.specialization = specialization.trim();
        payload.experience = experience.trim();
        payload.about = about.trim();
      }

      const data = await apiRequest('/api/v1/auth/profile', {
        method: 'PATCH',
        token,
        body: payload,
      });
      updateUser(data.user);
      setSavedMsg('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="chat-dialog"
      aria-labelledby={titleId}
      onClose={() => {
        setError('');
        setSavedMsg('');
        onClose();
      }}
    >
      <div className="chat-header">
        <div>
          <h1 id={titleId} className="chat-title">
            My Profile
          </h1>
          <p className="chat-subtitle">
            {user?.email} · Role: {role}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          style={{ minHeight: '34px', padding: '0.3rem 0.75rem', fontSize: '0.82rem' }}
          onClick={() => dialogRef.current?.close()}
        >
          Close
        </button>
      </div>

      <div style={{ padding: '1.25rem', overflowY: 'auto' }}>
        {loading ? (
          <p className="page-subtitle">Loading profile…</p>
        ) : (
          <form className="form-stack" onSubmit={handleSubmit}>
            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}
            {savedMsg && (
              <div className="alert alert-success" role="status">
                {savedMsg}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="profile-name">Full Name</label>
              <input
                id="profile-name"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="profile-phone">Phone Number</label>
              <span className="field-hint">10-digit mobile number.</span>
              <input
                id="profile-phone"
                type="tel"
                inputMode="numeric"
                pattern="\d{10}"
                className="form-control"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            {role === 'doctor' && (
              <>
                <div className="form-group">
                  <label htmlFor="profile-spec">Specialization</label>
                  <input
                    id="profile-spec"
                    type="text"
                    className="form-control"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="profile-exp">Experience</label>
                  <input
                    id="profile-exp"
                    type="text"
                    className="form-control"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="profile-about">About</label>
                  <textarea
                    id="profile-about"
                    rows={3}
                    className="form-control"
                    style={{ minHeight: '84px', resize: 'vertical' }}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                  />
                </div>
              </>
            )}

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving Changes…' : 'Save Changes'}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
