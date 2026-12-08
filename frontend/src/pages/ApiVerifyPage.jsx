import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API_V1 = rawBase.endsWith('/api/v1') ? rawBase : `${rawBase}/api/v1`;

async function callApi(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const t0 = performance.now();
  const res = await fetch(`${API_V1}${path}`, {
    method,
    headers,
    cache: 'no-store',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ms = Number((performance.now() - t0).toFixed(2));

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  return {
    status: res.status,
    ok: res.ok,
    ms,
    xCache: res.headers.get('X-Cache'),
    data,
  };
}

export default function ApiVerifyPage() {
  const { token: sessionToken, role: sessionRole, user: sessionUser } = useAuth();

  const [tokenMode, setTokenMode] = useState(sessionToken ? 'session' : 'patient');
  const [tokens, setTokens] = useState({ patient: '', riya: '', doctor: '' });
  const [doctors, setDoctors] = useState([]);
  const [myAppointments, setMyAppointments] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);

  const [customMethod, setCustomMethod] = useState('GET');
  const [customPath, setCustomPath] = useState('/doctors');
  const [customBody, setCustomBody] = useState('');
  const [singleResult, setSingleResult] = useState(null);

  const [suiteResults, setSuiteResults] = useState([]);
  const [runningSuite, setRunningSuite] = useState(false);
  const [loadingInit, setLoadingInit] = useState(true);

  const activeToken =
    tokenMode === 'session'
      ? sessionToken
      : tokenMode === 'none'
      ? ''
      : tokens[tokenMode] || '';

  const activeRoleLabel =
    tokenMode === 'session'
      ? `${sessionRole || 'none'} (${sessionUser?.email || 'not logged in'})`
      : tokenMode === 'none'
      ? 'unauthenticated (no token)'
      : tokenMode === 'doctor'
      ? 'doctor (doctor@medislot.com)'
      : tokenMode === 'riya'
      ? 'patient (riya@medislot.com)'
      : 'patient (patient@medislot.com)';

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      setLoadingInit(true);
      try {
        const [pRes, rRes, dRes, docListRes] = await Promise.all([
          callApi('/auth/login', {
            method: 'POST',
            body: { email: 'patient@medislot.com', password: 'Patient@123' },
          }),
          callApi('/auth/login', {
            method: 'POST',
            body: { email: 'riya@medislot.com', password: 'Patient@123' },
          }),
          callApi('/auth/login', {
            method: 'POST',
            body: { email: 'doctor@medislot.com', password: 'Doctor@123' },
          }),
          callApi('/doctors'),
        ]);

        if (!active) return;

        const pTok = pRes.data?.token || '';
        const dTok = dRes.data?.token || '';
        setTokens({
          patient: pTok,
          riya: rRes.data?.token || '',
          doctor: dTok,
        });
        setDoctors(docListRes.data?.doctors || []);

        if (pTok) {
          const myRes = await callApi('/appointments/my', { token: pTok });
          if (active) setMyAppointments(myRes.data?.appointments || []);
        }
        if (dTok) {
          const allRes = await callApi('/appointments', { token: dTok });
          if (active) setAllAppointments(allRes.data?.appointments || []);
        }
      } finally {
        if (active) setLoadingInit(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  async function executePreset({ label, method, path, body, overrideToken }) {
    const usedToken = overrideToken !== undefined ? overrideToken : activeToken;
    setCustomMethod(method);
    setCustomPath(path);
    setCustomBody(body ? JSON.stringify(body, null, 2) : '');

    const res = await callApi(path, { method, body, token: usedToken });
    setSingleResult({
      label,
      method,
      path,
      ...res,
    });
    return res;
  }

  async function handleCustomSend(e) {
    e.preventDefault();
    let parsedBody;
    if (customBody.trim() && customMethod !== 'GET') {
      try {
        parsedBody = JSON.parse(customBody);
      } catch (err) {
        setSingleResult({
          label: 'Invalid JSON Body',
          method: customMethod,
          path: customPath,
          status: 0,
          ok: false,
          ms: 0,
          data: { message: err.message },
        });
        return;
      }
    }
    const res = await callApi(customPath, {
      method: customMethod,
      body: parsedBody,
      token: activeToken,
    });
    setSingleResult({
      label: 'Custom Request',
      method: customMethod,
      path: customPath,
      ...res,
    });
  }

  async function runFullVerificationSuite() {
    setRunningSuite(true);
    const logs = [];
    const pushResult = (name, expected, res) => {
      const pass = Array.isArray(expected)
        ? expected.includes(res.status)
        : res.status === expected;
      logs.push({
        name,
        expected: Array.isArray(expected) ? expected.join(' or ') : expected,
        actual: res.status,
        ms: res.ms,
        xCache: res.xCache,
        pass,
        message: res.data?.message || (res.ok ? 'OK' : 'Failed'),
      });
    };

    try {
      const docAvailable = doctors.find((d) => d.isAvailable) || doctors[0];
      const docUnavailable = doctors.find((d) => !d.isAvailable);

      const rHealth = await callApi('/health');
      pushResult('GET /health', 200, rHealth);

      const rNoAuth = await callApi('/appointments/my');
      pushResult('GET /appointments/my (no token -> 401)', 401, rNoAuth);

      const rForbiddenBook = await callApi('/appointments', {
        method: 'POST',
        token: tokens.doctor,
        body: {
          doctorId: docAvailable?._id,
          date: '2026-12-28',
          timeSlot: '09:00',
          visitType: 'in-person',
        },
      });
      pushResult('POST /appointments as Doctor (RBAC -> 403)', 403, rForbiddenBook);

      const rForbiddenToggle = await callApi(`/doctors/${docAvailable?._id}`, {
        method: 'PATCH',
        token: tokens.patient,
      });
      pushResult('PATCH /doctors/:id as Patient (RBAC -> 403)', 403, rForbiddenToggle);

      // Cache invalidation -> MISS -> HIT
      const rToggle = await callApi(`/doctors/${docAvailable?._id}`, {
        method: 'PATCH',
        token: tokens.doctor,
        body: { isAvailable: true },
      });
      pushResult('PATCH /doctors/:id as Doctor (invalidate cache)', 200, rToggle);

      const rMiss = await callApi('/doctors');
      pushResult(`GET /doctors (X-Cache: ${rMiss.xCache})`, 200, rMiss);

      const rHit = await callApi('/doctors');
      pushResult(`GET /doctors (X-Cache: ${rHit.xCache})`, 200, rHit);

      if (docUnavailable) {
        const rUnavail = await callApi('/appointments', {
          method: 'POST',
          token: tokens.patient,
          body: {
            doctorId: docUnavailable._id,
            date: '2026-12-28',
            timeSlot: '10:00',
            visitType: 'in-person',
          },
        });
        pushResult('POST /appointments unavailable doctor (-> 400)', 400, rUnavail);
      }

      const rBadId = await callApi('/doctors/not-an-object-id', {
        method: 'PATCH',
        token: tokens.doctor,
      });
      pushResult('PATCH /doctors/invalid-id (CastError -> 400)', 400, rBadId);

      // Book a fresh unique slot for verification
      const futureDay = String(10 + (Date.now() % 18)).padStart(2, '0');
      const testDate = `2027-01-${futureDay}`;
      const rBook = await callApi('/appointments', {
        method: 'POST',
        token: tokens.patient,
        body: {
          doctorId: docAvailable?._id,
          date: testDate,
          timeSlot: '11:30',
          visitType: 'video',
        },
      });
      pushResult('POST /appointments (book video visit -> 201)', 201, rBook);

      const rClash = await callApi('/appointments', {
        method: 'POST',
        token: tokens.riya,
        body: {
          doctorId: docAvailable?._id,
          date: testDate,
          timeSlot: '11:30',
          visitType: 'in-person',
        },
      });
      pushResult('POST /appointments duplicate slot (clash -> 409)', 409, rClash);

      if (rBook.data?.appointment?._id) {
        const bookedId = rBook.data.appointment._id;
        const rOtherCancel = await callApi(`/appointments/${bookedId}/cancel`, {
          method: 'PATCH',
          token: tokens.riya,
        });
        pushResult('PATCH /appointments/:id/cancel non-owner (-> 403)', 403, rOtherCancel);

        const rBadTransition = await callApi(`/appointments/${bookedId}/status`, {
          method: 'PATCH',
          token: tokens.doctor,
          body: { status: 'completed' },
        });
        pushResult('PATCH /appointments/:id/status skipped move (-> 400)', 400, rBadTransition);

        const rOwnerCancel = await callApi(`/appointments/${bookedId}/cancel`, {
          method: 'PATCH',
          token: tokens.patient,
        });
        pushResult('PATCH /appointments/:id/cancel owner (-> 200)', 200, rOwnerCancel);
      }

      const r404 = await callApi('/does-not-exist');
      pushResult('GET /does-not-exist (404 handler)', 404, r404);

      setSuiteResults(logs);
    } finally {
      setRunningSuite(false);
    }
  }

  const firstDoctorId = doctors.find((d) => d.isAvailable)?._id || doctors[0]?._id || '';
  const firstBookedAppt =
    allAppointments.find((a) => a.status === 'booked') ||
    myAppointments.find((a) => a.status === 'booked') ||
    myAppointments[0];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">API Verification Console</h1>
          <p className="page-subtitle">
            Test MediSlot REST endpoints with role tokens (`patient` vs `doctor`), inspect{' '}
            <code>X-Cache</code> headers, and verify RBAC &amp; validation responses.
          </p>
        </div>
        <Link to="/" className="btn btn-outline">
          Back to Portal
        </Link>
      </div>

      <div className="alert alert-success" style={{ background: '#eff6ff', borderColor: '#bfdbfe', color: '#1e3a8a' }}>
        <strong>Why 403 Forbidden happens on booking/my-appointments:</strong> By Task 3 RBAC rules,{' '}
        <code>POST /api/v1/appointments</code> and <code>GET /api/v1/appointments/my</code> require role{' '}
        <code>patient</code>, whereas <code>PATCH /api/v1/doctors/:id</code> and{' '}
        <code>PATCH /api/v1/appointments/:id/status</code> require role <code>doctor</code>. Select the
        appropriate token below when testing each endpoint.
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="form-row" style={{ alignItems: 'center' }}>
          <div className="form-group">
            <label htmlFor="tokenMode">Active Authorization Token</label>
            <select
              id="tokenMode"
              className="form-control"
              value={tokenMode}
              onChange={(e) => setTokenMode(e.target.value)}
            >
              <option value="patient">Patient Token (patient@medislot.com)</option>
              <option value="riya">2nd Patient Token (riya@medislot.com)</option>
              <option value="doctor">Doctor Token (doctor@medislot.com)</option>
              <option value="session">Current Browser Login Session</option>
              <option value="none">No Token (Test 401)</option>
            </select>
          </div>

          <div>
            <span className="detail-label">Active Identity</span>
            <div className="detail-value">{activeRoleLabel}</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={runFullVerificationSuite}
              disabled={runningSuite || loadingInit}
            >
              {runningSuite ? 'Running All Checks...' : 'Run Full Verification Suite'}
            </button>
          </div>
        </div>
      </div>

      {suiteResults.length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
            Automated Endpoint Verification ({suiteResults.filter((r) => r.pass).length}/
            {suiteResults.length} passed)
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Expected</th>
                  <th>Actual</th>
                  <th>Time</th>
                  <th>Message / Cache</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {suiteResults.map((row, idx) => (
                  <tr key={idx}>
                    <td>{row.name}</td>
                    <td>{row.expected}</td>
                    <td>
                      <strong>{row.actual}</strong>
                    </td>
                    <td>{row.ms} ms</td>
                    <td>
                      {row.xCache ? `X-Cache: ${row.xCache} · ` : ''}
                      {row.message}
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={
                          row.pass
                            ? { background: '#dcfce7', color: '#15803d', borderColor: '#86efac' }
                            : { background: '#fee2e2', color: '#991b1b', borderColor: '#fecaca' }
                        }
                      >
                        {row.pass ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="panel-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <section className="card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Quick Endpoint Presets</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => executePreset({ label: 'Health Check', method: 'GET', path: '/health', overrideToken: '' })}
            >
              GET /api/v1/health (Public)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => executePreset({ label: 'Get Doctors (Cache Check)', method: 'GET', path: '/doctors', overrideToken: '' })}
            >
              GET /api/v1/doctors (Public · check X-Cache)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={!firstDoctorId}
              onClick={() =>
                executePreset({
                  label: 'Toggle Doctor Availability (Doctor Token Required)',
                  method: 'PATCH',
                  path: `/doctors/${firstDoctorId}`,
                })
              }
            >
              PATCH /api/v1/doctors/:id (Uses Active Token)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                executePreset({
                  label: 'My Appointments (Patient Token Required)',
                  method: 'GET',
                  path: '/appointments/my',
                })
              }
            >
              GET /api/v1/appointments/my (Uses Active Token)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={!firstDoctorId}
              onClick={() =>
                executePreset({
                  label: 'Book Appointment (Patient Token Required)',
                  method: 'POST',
                  path: '/appointments',
                  body: {
                    doctorId: firstDoctorId,
                    date: '2026-12-26',
                    timeSlot: '10:30',
                    visitType: 'video',
                  },
                })
              }
            >
              POST /api/v1/appointments (Uses Active Token)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={!firstBookedAppt}
              onClick={() =>
                executePreset({
                  label: 'Advance Appointment Status (Doctor Token Required)',
                  method: 'PATCH',
                  path: `/appointments/${firstBookedAppt?._id}/status`,
                  body: { status: 'checked-in' },
                })
              }
            >
              PATCH /api/v1/appointments/:id/status (Uses Active Token)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                executePreset({
                  label: 'Invalid ObjectId CastError Test',
                  method: 'PATCH',
                  path: '/doctors/invalid-object-id',
                })
              }
            >
              PATCH /api/v1/doctors/invalid-object-id (400 CastError)
            </button>
          </div>
        </section>

        <section className="card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Custom Request Runner</h2>
          <form className="form-grid" onSubmit={handleCustomSend}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="customMethod">Method</label>
                <select
                  id="customMethod"
                  className="form-control"
                  value={customMethod}
                  onChange={(e) => setCustomMethod(e.target.value)}
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PATCH">PATCH</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="customPath">Path (relative to /api/v1)</label>
                <input
                  id="customPath"
                  type="text"
                  className="form-control"
                  value={customPath}
                  onChange={(e) => setCustomPath(e.target.value)}
                />
              </div>
            </div>

            {customMethod !== 'GET' && (
              <div className="form-group">
                <label htmlFor="customBody">JSON Body</label>
                <textarea
                  id="customBody"
                  rows={5}
                  className="form-control"
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
                  value={customBody}
                  onChange={(e) => setCustomBody(e.target.value)}
                  placeholder='{"doctorId":"...","date":"2026-12-26","timeSlot":"10:00","visitType":"video"}'
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary">
              Send Request
            </button>
          </form>

          {singleResult && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label" style={{ marginBottom: '0.35rem' }}>
                {singleResult.method} {singleResult.path} → Status{' '}
                <strong>{singleResult.status}</strong> ({singleResult.ms} ms)
                {singleResult.xCache ? ` · X-Cache: ${singleResult.xCache}` : ''}
              </div>
              <pre
                style={{
                  background: '#0f172a',
                  color: '#e2e8f0',
                  padding: '0.85rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  overflowX: 'auto',
                  maxHeight: '280px',
                }}
              >
                {JSON.stringify(singleResult.data, null, 2)}
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
