import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

function formatMessageTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ConsultationChatModal({ appointment, onClose }) {
  const { token, role } = useAuth();
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const endRef = useRef(null);
  const titleId = useId();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [fetchedStatus, setFetchedStatus] = useState(null);

  const apptStatus = fetchedStatus || appointment?.status || 'in-consultation';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (appointment) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [appointment]);

  useEffect(() => {
    if (!appointment?._id || !token) return;
    let ignore = false;

    async function fetchMessages(isInitial = false) {
      if (isInitial) setLoading(true);
      try {
        const data = await apiRequest(`/api/v1/appointments/${appointment._id}/messages`, {
          token,
        });
        if (ignore) return;
        setMessages(data.messages || []);
        if (data.status) setFetchedStatus(data.status);
        setError('');
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load consultation messages.');
        }
      } finally {
        if (!ignore && isInitial) setLoading(false);
      }
    }

    fetchMessages(true);
    const intervalId = setInterval(() => fetchMessages(false), 2500);

    return () => {
      ignore = true;
      clearInterval(intervalId);
    };
  }, [appointment?._id, token]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !appointment?._id) return;

    setSending(true);
    setError('');
    try {
      const data = await apiRequest(`/api/v1/appointments/${appointment._id}/messages`, {
        method: 'POST',
        token,
        body: { text: trimmed },
      });
      setMessages(data.messages || []);
      setText('');
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const counterpartName =
    role === 'doctor'
      ? appointment?.patientId?.name || 'Patient'
      : appointment?.doctorId?.name || 'Doctor';

  return (
    <dialog
      ref={dialogRef}
      className="chat-dialog"
      aria-labelledby={titleId}
      onClose={() => {
        setText('');
        setError('');
        setFetchedStatus(null);
        onClose();
      }}
    >
      <div className="chat-header">
        <div>
          <h1 id={titleId} className="chat-title">
            Consultation Chat — {appointment?.appointmentNo || ''}
          </h1>
          <p className="chat-subtitle">
            With {counterpartName} · Status: {apptStatus}
          </p>
        </div>
        <div className="action-row">
          {appointment?._id && (
            <button
              type="button"
              className="btn btn-outline"
              style={{ minHeight: '34px', padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
              onClick={() => {
                const targetId = appointment._id;
                dialogRef.current?.close();
                navigate(`/consultations?appointmentId=${targetId}`);
              }}
            >
              Full Chat Page
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline"
            style={{ minHeight: '34px', padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
            onClick={() => dialogRef.current?.close()}
          >
            Close
          </button>
        </div>
      </div>

      <div className="chat-messages" aria-live="polite">
        {loading ? (
          <p className="chat-empty">Loading conversation…</p>
        ) : messages.length === 0 ? (
          <p className="chat-empty">
            No messages yet. Start the consultation conversation below.
          </p>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.senderRole === role;
            return (
              <div key={msg._id} className={isSelf ? 'chat-bubble self' : 'chat-bubble'}>
                <div className="chat-bubble-meta">
                  <span>{msg.senderName}</span>
                  <span>({msg.senderRole})</span>
                  <span>· {formatMessageTime(msg.createdAt)}</span>
                </div>
                <p className="chat-bubble-text">{msg.text}</p>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ margin: '0 1.25rem 0.75rem' }}>
          {error}
        </div>
      )}

      {apptStatus === 'in-consultation' ? (
        <form className="chat-form" onSubmit={handleSend}>
          <label htmlFor="chat-message-input" className="visually-hidden">
            Type your message
          </label>
          <input
            id="chat-message-input"
            type="text"
            className="form-control"
            placeholder="Type a message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
            disabled={sending}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()}>
            {sending ? 'Sending…' : 'Send'}
          </button>
        </form>
      ) : (
        <div className="chat-form">
          <span className="field-hint">
            This consultation is {apptStatus}. Messaging is closed.
          </span>
        </div>
      )}
    </dialog>
  );
}
