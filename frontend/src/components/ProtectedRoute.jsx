import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { roleHome } from '../utils/format';

// roles: optional array of allowed roles. No roles -> any logged in user.
export default function ProtectedRoute({ roles, children }) {
  const { user, token } = useSelector((s) => s.auth);
  const location = useLocation();
  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={roleHome(user.role)} replace />;
  }
  return children || <Outlet />;
}
