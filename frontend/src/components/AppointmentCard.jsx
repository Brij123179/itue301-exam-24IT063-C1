const STATUS_STYLE_MAP = {
  booked: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    borderColor: '#93c5fd',
  },
  'checked-in': {
    backgroundColor: '#ccfbf1',
    color: '#0f766e',
    borderColor: '#5eead4',
  },
  'in-consultation': {
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    borderColor: '#fdba74',
  },
  completed: {
    backgroundColor: '#dcfce7',
    color: '#15803d',
    borderColor: '#86efac',
  },
  cancelled: {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderColor: '#cbd5e1',
  },
};

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '—';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return String(dateInput);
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
}) {
  const pillStyle = STATUS_STYLE_MAP[status] || STATUS_STYLE_MAP.booked;

  return (
    <article className="appointment-card">
      <div className="appt-header">
        <div>
          <div className="appt-no">{appointmentNo}</div>
          <h3 className="appt-doctor">{doctorName}</h3>
        </div>
        <div className="badge-row">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className="status-pill" style={pillStyle}>
            {status}
          </span>
        </div>
      </div>

      <div className="appt-details">
        <div>
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div>
          <span className="detail-label">Visit Type</span>
          <span className="detail-value">{visitType}</span>
        </div>
        <div>
          <span className="detail-label">Payable Fee</span>
          <span className="detail-value">₹{fee}</span>
        </div>
      </div>

      <div className="appt-footer">
        <span className="appt-no">MediSlot Clinic</span>
        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
