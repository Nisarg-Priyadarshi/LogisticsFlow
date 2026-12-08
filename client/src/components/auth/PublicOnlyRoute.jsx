import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDefaultDashboardPath } from '../../utils/navigation';
import { AuthLoadingScreen } from './ProtectedRoute';

export function PublicOnlyRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
}
