import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return undefined;
    let active = true;

    async function loadPanelData() {
      setLoading(true);
      setError('');
      try {
        const [docRes, apptRes] = await Promise.all([
          api.getDoctors(),
          api.getAllAppointments(token),
        ]);
        if (!active) return;
        setDoctors(docRes.doctors || []);
        setAppointments(apptRes.appointments || []);
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (active) setError(err.message || 'Failed to load doctor dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPanelData();
    return () => {
      active = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  async function handleToggleAvailability(docId) {
    setError('');
    setMessage('');
    try {
      const res = await api.toggleDoctorAvailability(docId, token);
      const updated = res.doctor;
      setDoctors((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
      setMessage(`Updated ${updated.name} availability (cache invalidated).`);
    } catch (err) {
      setError(err.message || 'Failed to toggle availability.');
    }
  }

  async function handleAdvanceStatus(appt) {
    const next = NEXT_STATUS[appt.status];
    if (!next) return;
    setError('');
    setMessage('');
    try {
      const res = await api.updateAppointmentStatus(appt._id, next, token);
      const updated = res.appointment;
      setAppointments((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
      setMessage(`Appointment ${updated.appointmentNo} moved to '${updated.status}'.`);
    } catch (err) {
      setError(err.message || 'Failed to update appointment status.');
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Panel — Appointment Status Updates</h1>
          <p className="page-subtitle">
            Lazy-loaded workspace for moving patients through visits and toggling doctor availability.
          </p>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading doctor tools...</div>
      ) : (
        <div className="panel-grid">
          <section className="card">
            <h2 style={{ marginBottom: '0.75rem', fontSize: '1.15rem' }}>
              Patient Visit Queue (Forward-Only Status Workflow)
            </h2>
            {appointments.length === 0 ? (
              <p className="page-subtitle">No appointments booked yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Appt No</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date / Slot</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => {
                      const next = NEXT_STATUS[appt.status];
                      return (
                        <tr key={appt._id}>
                          <td>
                            <code>{appt.appointmentNo}</code>
                          </td>
                          <td>{appt.patientId?.name || 'Patient'}</td>
                          <td>{appt.doctorId?.name || 'Doctor'}</td>
                          <td>
                            {new Date(appt.date).toISOString().split('T')[0]} · {appt.timeSlot}
                          </td>
                          <td>
                            <strong>{appt.status}</strong>
                          </td>
                          <td>
                            {next ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAdvanceStatus(appt)}
                              >
                                Move to {next}
                              </button>
                            ) : (
                              <span className="page-subtitle">No further transitions</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h2 style={{ marginBottom: '0.75rem', fontSize: '1.15rem' }}>
              Doctor Availability Controls
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialization</th>
                    <th>Fee</th>
                    <th>Status</th>
                    <th>Toggle</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => (
                    <tr key={doc._id}>
                      <td>{doc.name}</td>
                      <td>{doc.specialization}</td>
                      <td>₹{doc.consultationFee}</td>
                      <td>{doc.isAvailable ? 'Available' : 'Unavailable'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleAvailability(doc._id)}
                        >
                          Set {doc.isAvailable ? 'Unavailable' : 'Available'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
