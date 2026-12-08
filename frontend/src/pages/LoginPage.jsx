import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function LoginPage() {
  const { token, role, user, login, logout } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, phone, password });

      login(data.user, data.token);
      const userRole = data.user?.role;
      navigate(
        userRole === 'doctor'
          ? '/doctor'
          : userRole === 'admin'
          ? '/api-verify'
          : '/my-appointments'
      );
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  }

  if (token) {
    return (
      <div className="page-container">
        <div className="auth-wrapper card">
          <h1 className="page-title">Welcome back, {user?.name}</h1>
          <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
            You are signed in as <strong>{role}</strong>.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link
              to={
                role === 'doctor'
                  ? '/doctor'
                  : role === 'admin'
                  ? '/api-verify'
                  : '/my-appointments'
              }
              className="btn btn-primary"
            >
              Go to{' '}
              {role === 'doctor'
                ? 'Doctor Panel'
                : role === 'admin'
                ? 'API Verify'
                : 'My Appointments'}
            </Link>
            {role === 'patient' && (
              <Link to="/book" className="btn btn-outline">
                Book Appointment
              </Link>
            )}
            <button type="button" className="btn btn-outline" onClick={logout}>
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="auth-wrapper card">
        <div style={{ marginBottom: '1.25rem' }}>
          <h1 className="page-title">MediSlot Clinic Portal</h1>
          <p className="page-subtitle">
            {mode === 'login'
              ? 'Sign in to book appointments or manage clinic visits.'
              : 'Create a patient account to start booking clinic appointments.'}
          </p>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Patient Register
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="form-grid" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Patel"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone Number (10 digits)</label>
                <input
                  id="phone"
                  type="tel"
                  className="form-control"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  pattern="\d{10}"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@medislot.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Patient Account'}
          </button>
        </form>

        <div className="demo-box">
          <div>
            <strong>Seeded Patient:</strong> patient@medislot.com / Patient@123
          </div>
          <div>
            <strong>Seeded Doctor:</strong> doctor@medislot.com / Doctor@123
          </div>
          <div>
            <strong>Seeded Admin:</strong> admin@medislot.com / Admin@123
          </div>
        </div>
      </div>
    </div>
  );
}
