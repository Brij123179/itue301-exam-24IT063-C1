import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayDateString() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function BookAppointmentPage() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedInfo, setBookedInfo] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadDoctors() {
      setDoctorsLoading(true);
      try {
        const res = await api.getDoctors();
        if (!active) return;
        const list = res.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load doctors list.');
      } finally {
        if (active) setDoctorsLoading(false);
      }
    }

    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derived directly during render from selected doctor and visitType (no separate state).
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBookedInfo(null);
    setSubmitting(true);

    try {
      const res = await api.bookAppointment(
        { doctorId, date, timeSlot, visitType },
        token
      );
      setBookedInfo(res.appointment);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Unable to book appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Book Clinic Appointment</h1>
          <p className="page-subtitle">
            Select a specialist, morning slot, and visit mode. Video visits include a 20% discount.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-outline">
          View My Appointments
        </Link>
      </div>

      <div className="card" style={{ maxWidth: '680px' }}>
        {role && role !== 'patient' && (
          <div className="alert alert-error">
            You are signed in as <strong>{role}</strong> ({user?.email}). Only{' '}
            <strong>patient</strong> accounts can book appointments.{' '}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginLeft: '0.5rem' }}
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              Switch to Patient Login
            </button>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        {bookedInfo && (
          <div className="alert alert-success">
            <strong>Appointment Confirmed!</strong> Reference Number:{' '}
            <code>{bookedInfo.appointmentNo}</code> (Fee: ₹{bookedInfo.fee}).{' '}
            <Link to="/my-appointments" style={{ textDecoration: 'underline', fontWeight: 700 }}>
              View in My Appointments
            </Link>
          </div>
        )}

        {doctorsLoading ? (
          <div className="loading-state">Loading available doctors...</div>
        ) : (
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="doctor">Doctor</label>
              <select
                id="doctor"
                className="form-control"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="" disabled>
                  Select a doctor
                </option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="date">Date</label>
                <input
                  id="date"
                  type="date"
                  className="form-control"
                  min={getTodayDateString()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="timeSlot">Time Slot</label>
                <select
                  id="timeSlot"
                  className="form-control"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                className="form-control"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                <option value="in-person">In-Person Consultation (100% fee)</option>
                <option value="video">Video Consultation (80% fee — 20% off)</option>
              </select>
            </div>

            <div className="fee-summary">
              <span>
                Payable fee: <span className="fee-amount">₹{payableFee}</span>
              </span>
              {selectedDoctor && (
                <span style={{ fontSize: '0.85rem' }}>
                  {visitType === 'video'
                    ? `20% video discount applied (Base ₹${selectedDoctor.consultationFee})`
                    : 'Standard in-person clinic fee'}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Booking Appointment...' : 'Confirm Appointment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
