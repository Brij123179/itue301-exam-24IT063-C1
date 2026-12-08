import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    const fallback =
      requiredRole === 'doctor'
        ? '/my-appointments'
        : role === 'doctor'
        ? '/doctor'
        : '/my-appointments';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
