const STATUS_COLORS = {
  booked: {
    backgroundColor: '#e0edff',
    color: '#1e40af',
    borderColor: '#93c5fd',
  },
  'checked-in': {
    backgroundColor: '#ccfbf1',
    color: '#115e59',
    borderColor: '#5eead4',
  },
  'in-consultation': {
    backgroundColor: '#ffedd5',
    color: '#9a3412',
    borderColor: '#fdba74',
  },
  completed: {
    backgroundColor: '#dcfce7',
    color: '#166534',
    borderColor: '#86efac',
  },
  cancelled: {
    backgroundColor: '#e2e8f0',
    color: '#334155',
    borderColor: '#94a3b8',
  },
};

const CARD_SURFACE_COLORS = {
  booked: {
    backgroundColor: '#f5f9ff',
    borderColor: '#bfdbfe',
  },
  'checked-in': {
    backgroundColor: '#f0fdfa',
    borderColor: '#99f6e4',
  },
  'in-consultation': {
    backgroundColor: '#fff8f1',
    borderColor: '#fed7aa',
  },
  completed: {
    backgroundColor: '#f2fcf5',
    borderColor: '#bbf7d0',
  },
  cancelled: {
    backgroundColor: '#f8fafc',
    borderColor: '#cbd5e1',
  },
};

function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '—';
  const datePart = String(rawDate).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  const dd = String(parsed.getUTCDate()).padStart(2, '0');
  const mm = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  onOpenChat,
}) {
  const badgeStyle = STATUS_COLORS[status] || STATUS_COLORS.booked;
  const cardSurfaceStyle = CARD_SURFACE_COLORS[status] || CARD_SURFACE_COLORS.booked;
  const formattedDate = formatDateDDMMYYYY(date);

  return (
    <article
      className="appointment-card"
      style={cardSurfaceStyle}
      aria-label={`Appointment ${appointmentNo}`}
    >
      <div className="appointment-card-top">
        <span className="appointment-no">{appointmentNo}</span>
        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className="status-pill" style={badgeStyle}>
            {status}
          </span>
        </div>
      </div>

      <h2 className="appointment-doctor">{doctorName}</h2>

      <dl className="appointment-meta">
        <div>
          <dt>Date</dt>
          <dd>{formattedDate}</dd>
        </div>
        <div>
          <dt>Time Slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit Type</dt>
          <dd>{visitType === 'video' ? 'Video' : 'In-Person'}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>₹{fee}</dd>
        </div>
      </dl>

      <div className="appointment-card-footer">
        <span className="fee-text">Total: ₹{fee}</span>
        <div className="action-row">
          {(status === 'in-consultation' || status === 'completed') &&
            typeof onOpenChat === 'function' && (
              <button
                type="button"
                className={status === 'in-consultation' ? 'btn btn-primary' : 'btn btn-outline'}
                style={{ minHeight: '38px', padding: '0.4rem 0.85rem', fontSize: '0.875rem' }}
                onClick={() => onOpenChat(appointmentNo)}
              >
                {status === 'in-consultation' ? 'Consultation Chat' : 'View Chat'}
              </button>
            )}

          {status === 'booked' && typeof onCancel === 'function' && (
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => onCancel(appointmentNo)}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
