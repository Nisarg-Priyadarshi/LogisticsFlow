import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PublicOnlyRoute } from './components/auth/PublicOnlyRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DriverDashboardPage from './pages/driver/DriverDashboardPage';
import DeliveriesPage from './pages/DeliveriesPage';
import DriversPage from './pages/DriversPage';
import AssignmentsPage from './pages/AssignmentsPage';
import DeliveryTrackingPage from './pages/DeliveryTrackingPage';
import AnalyticsPage from './pages/AnalyticsPage';
import FailedIntelligencePage from './pages/FailedIntelligencePage';
import UserManagementPage from './pages/UserManagementPage';
import SettingsPage from './pages/SettingsPage';
import { getDefaultDashboardPath, ROLES } from './utils/navigation';

function DefaultFallbackRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultDashboardPath(user?.role)} replace />;
}

function App() {
  return (
    <ErrorBoundary variant="fullscreen">
      <AuthProvider>
        <SettingsProvider>
          <BrowserRouter>
          <Routes>
          {/* Public route (redirects authenticated users to their dashboard) */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>

          {/* Authenticated application shell */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              {/* Admin & Manager operations dashboard */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER]} />
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/drivers" element={<DriversPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route
                  path="/failed-intelligence"
                  element={<FailedIntelligencePage />}
                />
              </Route>

              {/* Driver-only workspace */}
              <Route element={<ProtectedRoute allowedRoles={[ROLES.DRIVER]} />}>
                <Route path="/driver" element={<DriverDashboardPage />} />
              </Route>

              {/* Shared operational modules (role-scoped on backend) */}
              <Route
                element={
                  <ProtectedRoute
                    allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.DRIVER]}
                  />
                }
              >
                <Route path="/deliveries" element={<DeliveriesPage />} />
                <Route path="/assignments" element={<AssignmentsPage />} />
                <Route path="/tracking" element={<DeliveryTrackingPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              {/* Admin-only modules */}
              <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
                <Route path="/users" element={<UserManagementPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<DefaultFallbackRedirect />} />
          </Routes>
          </BrowserRouter>
        </SettingsProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
