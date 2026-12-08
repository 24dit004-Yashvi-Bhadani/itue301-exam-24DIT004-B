import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '—';
  const part = String(rawDate).slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(part);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : part;
}

function formatMessageTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getInitials(name) {
  if (!name) return '?';
  const cleaned = name.replace(/^Dr\.\s+/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function isAppropriatePhone(rawPhone) {
  if (!rawPhone) return false;
  const digits = String(rawPhone).replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(digits)) return false;
  // Reject obvious dummy/repeated sequences like 9999999999 or 1234567890
  if (/^(\d)\1{9}$/.test(digits)) return false;
  return true;
}

export default function ConsultationsPage() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const messagesEndRef = useRef(null);

  const [appointments, setAppointments] = useState([]);
  const [selectedId, setSelectedId] = useState(
    () => new URLSearchParams(window.location.search).get('appointmentId') || ''
  );
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [text, setText] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadThreads() {
      setLoadingList(true);
      setError('');
      try {
        const endpoint =
          role === 'doctor' ? '/api/v1/appointments' : '/api/v1/appointments/my';
        const data = await apiRequest(endpoint, { token });
        if (ignore) return;

        const list = (data.appointments || []).filter((a) => a.status !== 'cancelled');
        setAppointments(list);

        const paramId = new URLSearchParams(window.location.search).get('appointmentId');
        const initial =
          list.find((a) => a._id === paramId) ||
          list.find((a) => a.status === 'in-consultation') ||
          list[0];

        if (initial) {
          setSelectedId(initial._id);
        }
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Unable to load consultations.');
      } finally {
        if (!ignore) setLoadingList(false);
      }
    }

    loadThreads();
    return () => {
      ignore = true;
    };
  }, [token, role, logout, navigate]);

  const selectedAppointment = appointments.find((a) => a._id === selectedId) || null;

  useEffect(() => {
    if (!selectedId || !token) return;
    let ignore = false;

    async function fetchMessages(isInitial = false) {
      if (isInitial) setLoadingChat(true);
      try {
        const data = await apiRequest(`/api/v1/appointments/${selectedId}/messages`, {
          token,
        });
        if (ignore) return;
        setMessages(data.messages || []);
        if (data.status) {
          setAppointments((prev) =>
            prev.map((a) =>
              a._id === selectedId
                ? { ...a, status: data.status, messages: data.messages || a.messages }
                : a
            )
          );
        }
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Unable to load messages.');
      } finally {
        if (!ignore && isInitial) setLoadingChat(false);
      }
    }

    fetchMessages(true);
    const intervalId = setInterval(() => fetchMessages(false), 2500);

    return () => {
      ignore = true;
      clearInterval(intervalId);
    };
  }, [selectedId, token, logout, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedId]);

  const handleSelectThread = (apptId) => {
    setSelectedId(apptId);
    setSearchParams({ appointmentId: apptId }, { replace: true });
    setError('');
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !selectedAppointment) return;

    setSending(true);
    setError('');
    try {
      const data = await apiRequest(
        `/api/v1/appointments/${selectedAppointment._id}/messages`,
        {
          method: 'POST',
          token,
          body: { text: trimmed },
        }
      );
      setMessages(data.messages || []);
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === selectedAppointment._id ? { ...a, messages: data.messages || [] } : a
        )
      );
      setText('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleAdvanceStatus = async (apptId) => {
    setError('');
    try {
      const data = await apiRequest(`/api/v1/appointments/${apptId}/status`, {
        method: 'PATCH',
        token,
      });
      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );
    } catch (err) {
      setError(err.message || 'Unable to update consultation status.');
    }
  };

  const filteredThreads = appointments.filter((appt) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const peerName =
      role === 'doctor' ? appt.patientId?.name || '' : appt.doctorId?.name || '';
    const spec = appt.doctorId?.specialization || '';
    return (
      peerName.toLowerCase().includes(q) ||
      spec.toLowerCase().includes(q) ||
      appt.appointmentNo.toLowerCase().includes(q)
    );
  });

  const peerTitle = selectedAppointment
    ? role === 'doctor'
      ? selectedAppointment.patientId?.name || 'Patient'
      : selectedAppointment.doctorId?.name || 'Doctor'
    : '';

  const peerSubtitle = selectedAppointment
    ? role === 'doctor'
      ? `${selectedAppointment.appointmentNo} · ${formatDateDDMMYYYY(selectedAppointment.date)} ${selectedAppointment.timeSlot} (click for profile)`
      : `${selectedAppointment.doctorId?.specialization || 'Specialist'} · Click profile for doctor info`
    : '';

  const doctorInfo = selectedAppointment?.doctorId;
  const patientInfo = selectedAppointment?.patientId;
  const rawContact = role === 'doctor' ? patientInfo?.phone : doctorInfo?.phone;
  const validContact = isAppropriatePhone(rawContact);

  const shellClasses = [
    'wa-shell',
    !sidebarOpen ? 'sidebar-collapsed' : '',
    profileOpen && selectedAppointment ? 'with-profile' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className="wa-fullscreen-wrap" aria-label="Consultations">
      {error && (
        <div className="alert alert-error" role="alert" style={{ margin: '0.75rem 1rem 0' }}>
          {error}
        </div>
      )}

      {loadingList ? (
        <div className="loading-bar" role="status" style={{ margin: '1rem' }}>
          <progress aria-label="Loading consultations" />
          <span>Loading consultations…</span>
        </div>
      ) : (
        <div className={shellClasses}>
          {sidebarOpen && (
            <aside className="wa-sidebar" aria-label="Consultation list">
              <div className="wa-sidebar-head">
                <div className="wa-sidebar-title-row">
                  <h1 className="wa-sidebar-title">
                    {role === 'doctor' ? 'My Patients' : 'My Doctors'}
                  </h1>
                  <span className="wa-count-badge">{filteredThreads.length}</span>
                </div>

                <search>
                  <label htmlFor="wa-search" className="visually-hidden">
                    Search consultations
                  </label>
                  <input
                    id="wa-search"
                    type="search"
                    className="wa-search-input"
                    placeholder={
                      role === 'doctor'
                        ? 'Search patient or MS no…'
                        : 'Search doctor or MS no…'
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </search>
              </div>

              <div className="wa-thread-list">
                {filteredThreads.length === 0 ? (
                  <div className="wa-placeholder">
                    <p>No consultations found.</p>
                  </div>
                ) : (
                  filteredThreads.map((appt) => {
                    const name =
                      role === 'doctor'
                        ? appt.patientId?.name || 'Patient'
                        : appt.doctorId?.name || 'Doctor';
                    const lastMsg = appt.messages?.[appt.messages.length - 1];
                    const isActive = appt._id === selectedId;

                    return (
                      <button
                        key={appt._id}
                        type="button"
                        className={isActive ? 'wa-thread-item active' : 'wa-thread-item'}
                        onClick={() => handleSelectThread(appt._id)}
                      >
                        <span className="wa-avatar" aria-hidden="true">
                          {getInitials(name)}
                        </span>
                        <span className="wa-thread-body">
                          <span className="wa-thread-top">
                            <span className="wa-thread-name">{name}</span>
                            <span className="wa-thread-time">{appt.timeSlot}</span>
                          </span>
                          <span className="wa-thread-sub">
                            {appt.appointmentNo} · {formatDateDDMMYYYY(appt.date)}
                          </span>
                          <span className="wa-thread-preview">
                            {lastMsg
                              ? `${lastMsg.senderRole === role ? 'You' : lastMsg.senderName}: ${lastMsg.text}`
                              : 'Tap to view conversation'}
                          </span>
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>
          )}

          <div className="wa-main">
            <div className="wa-chat-header">
              <div className="wa-header-left">
                <button
                  type="button"
                  className="wa-sidebar-toggle"
                  aria-expanded={sidebarOpen}
                  onClick={() => setSidebarOpen((prev) => !prev)}
                  title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                >
                  {sidebarOpen ? 'Hide List' : 'Show List'}
                </button>

                {selectedAppointment && (
                  <button
                    type="button"
                    className="wa-peer-btn"
                    aria-expanded={profileOpen}
                    onClick={() => setProfileOpen((prev) => !prev)}
                  >
                    <span className="wa-avatar" aria-hidden="true">
                      {getInitials(peerTitle)}
                    </span>
                    <div>
                      <h2 className="wa-chat-peer-name">{peerTitle}</h2>
                      <p className="wa-chat-peer-meta">{peerSubtitle}</p>
                    </div>
                  </button>
                )}
              </div>

              {selectedAppointment && (
                <div className="action-row">
                  {selectedAppointment.visitType === 'video' && (
                    <span className="video-tag">VIDEO</span>
                  )}

                  {role === 'doctor' && selectedAppointment.status === 'booked' && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ minHeight: '34px', padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                      onClick={() => handleAdvanceStatus(selectedAppointment._id)}
                    >
                      Check In
                    </button>
                  )}

                  {role === 'doctor' && selectedAppointment.status === 'checked-in' && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ minHeight: '34px', padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                      onClick={() => handleAdvanceStatus(selectedAppointment._id)}
                    >
                      Start Consultation
                    </button>
                  )}

                  {role === 'doctor' && selectedAppointment.status === 'in-consultation' && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ minHeight: '34px', padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                      onClick={() => handleAdvanceStatus(selectedAppointment._id)}
                    >
                      Mark Completed
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ minHeight: '34px', padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                    onClick={() => setProfileOpen((prev) => !prev)}
                  >
                    {profileOpen ? 'Hide Info' : 'Profile Info'}
                  </button>
                </div>
              )}
            </div>

            {!selectedAppointment ? (
              <div className="wa-placeholder">
                <p>Select a consultation from the list to start messaging.</p>
              </div>
            ) : (
              <>
                <div className="wa-messages-area" aria-live="polite">
                  <span className="wa-day-divider">
                    {formatDateDDMMYYYY(selectedAppointment.date)} · {selectedAppointment.timeSlot}
                  </span>

                  {loadingChat ? (
                    <div className="wa-placeholder">
                      <p>Loading conversation…</p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="wa-placeholder">
                      <p>
                        {selectedAppointment.status === 'in-consultation'
                          ? 'Consultation is active. Send a message below to begin.'
                          : 'No messages in this consultation yet.'}
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isSelf = msg.senderRole === role;
                      return (
                        <div
                          key={msg._id}
                          className={isSelf ? 'wa-bubble self' : 'wa-bubble'}
                        >
                          {!isSelf && (
                            <div className="wa-bubble-sender">{msg.senderName}</div>
                          )}
                          <p className="wa-bubble-text">{msg.text}</p>
                          <div className="wa-bubble-time">
                            {formatMessageTime(msg.createdAt)}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {selectedAppointment.status === 'in-consultation' ? (
                  <form className="wa-composer" onSubmit={handleSend}>
                    <label htmlFor="wa-message-input" className="visually-hidden">
                      Type a message
                    </label>
                    <input
                      id="wa-message-input"
                      type="text"
                      className="form-control"
                      placeholder={`Message ${peerTitle}…`}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      disabled={sending}
                      required
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={sending || !text.trim()}
                    >
                      {sending ? 'Sending…' : 'Send'}
                    </button>
                  </form>
                ) : (
                  <div className="wa-composer">
                    <span className="field-hint">
                      {selectedAppointment.status === 'completed'
                        ? 'This consultation has been completed (read-only history).'
                        : 'Chat becomes active once the doctor starts the consultation.'}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {profileOpen && selectedAppointment && (
            <aside className="wa-profile-drawer" aria-label="Contact profile details">
              <div className="wa-profile-head">
                <h2>{role === 'doctor' ? 'Patient Details' : 'Doctor Profile'}</h2>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ minHeight: '32px', padding: '0.2rem 0.65rem', fontSize: '0.8rem' }}
                  onClick={() => setProfileOpen(false)}
                >
                  Close
                </button>
              </div>

              <div className="wa-profile-body">
                <div className="wa-profile-hero">
                  <span className="wa-avatar wa-avatar-lg" aria-hidden="true">
                    {getInitials(peerTitle)}
                  </span>
                  <h3>{peerTitle}</h3>
                  <p>
                    {role === 'doctor'
                      ? 'Registered Patient'
                      : doctorInfo?.specialization || 'Clinic Specialist'}
                  </p>
                </div>

                {validContact ? (
                  <div className="wa-profile-section">
                    <span className="wa-profile-label">Contact Number</span>
                    <p className="wa-profile-value">+91 {rawContact}</p>
                  </div>
                ) : (
                  <div className="wa-profile-section">
                    <span className="wa-profile-label">Clinic Contact</span>
                    <p className="wa-profile-value">
                      Direct number not shared — please message here or contact MediSlot reception.
                    </p>
                  </div>
                )}

                {role !== 'doctor' ? (
                  <>
                    <div className="wa-profile-section">
                      <span className="wa-profile-label">About the Doctor</span>
                      <p className="wa-profile-value">
                        {doctorInfo?.about ||
                          'Experienced specialist consultant at MediSlot Multi-Speciality Clinic.'}
                      </p>
                    </div>

                    <div className="wa-profile-section">
                      <span className="wa-profile-label">Experience &amp; Timings</span>
                      <p className="wa-profile-value">
                        {doctorInfo?.experience || '8+ years experience'} · 09:00 AM – 12:30 PM
                      </p>
                    </div>

                    <div className="wa-profile-section">
                      <span className="wa-profile-label">Consultation Fee</span>
                      <p className="wa-profile-value">
                        Standard: ₹{doctorInfo?.consultationFee || selectedAppointment.fee} (Paid for this visit: ₹{selectedAppointment.fee})
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="wa-profile-section">
                    <span className="wa-profile-label">Email</span>
                    <p className="wa-profile-value">{patientInfo?.email || '—'}</p>
                  </div>
                )}

                <div className="wa-profile-section">
                  <span className="wa-profile-label">Appointment Details</span>
                  <p className="wa-profile-value">
                    {selectedAppointment.appointmentNo} ·{' '}
                    {formatDateDDMMYYYY(selectedAppointment.date)} at{' '}
                    {selectedAppointment.timeSlot} ({selectedAppointment.visitType})
                  </p>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}
    </section>
  );
}
