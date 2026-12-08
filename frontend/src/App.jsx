import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));
const ApiVerifyPage = lazy(() => import('./pages/ApiVerifyPage'));

export default function App() {
  return (
    <>
      <NavBar />
      <main>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/api-verify"
            element={
              <ProtectedRoute requiredRole="admin">
                <Suspense
                  fallback={
                    <div className="page-container">
                      <div className="loading-state">Loading API verification console…</div>
                    </div>
                  }
                >
                  <ApiVerifyPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/book"
            element={
              <ProtectedRoute>
                <BookAppointmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute>
                <MyAppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor"
            element={
              <ProtectedRoute requiredRole="doctor">
                <Suspense
                  fallback={
                    <div className="page-container">
                      <div className="loading-state">Loading doctor tools…</div>
                    </div>
                  }
                >
                  <DoctorPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </>
  );
}
