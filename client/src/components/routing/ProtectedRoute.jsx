import { Navigate } from 'react-router-dom';
import Loader from '../ui/Loader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, loading } = useAuth();

  if (loading) return <Loader label="Checking session" />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles.length && !allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" replace />;

  // Frontend route guards provide UX only. Real authentication and RBAC must be enforced by the Express backend.
  return children;
}
