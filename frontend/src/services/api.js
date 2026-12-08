const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API_V1 = rawBase.endsWith('/api/v1') ? rawBase : `${rawBase}/api/v1`;

/**
 * Performs an HTTP request against the MediSlot Express API and parses JSON errors cleanly.
 */
async function request(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_V1}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const error = new Error(data.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  getDoctors: () => request('/doctors'),
  toggleDoctorAvailability: (id, token) =>
    request(`/doctors/${id}`, { method: 'PATCH', token }),
  bookAppointment: (payload, token) =>
    request('/appointments', { method: 'POST', body: payload, token }),
  getMyAppointments: (token) => request('/appointments/my', { token }),
  getAllAppointments: (token) => request('/appointments', { token }),
  cancelAppointment: (id, token) =>
    request(`/appointments/${id}/cancel`, { method: 'PATCH', token }),
  updateAppointmentStatus: (id, status, token) =>
    request(`/appointments/${id}/status`, { method: 'PATCH', body: { status }, token }),
};
