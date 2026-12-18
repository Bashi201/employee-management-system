import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import useTheme from './hooks/useTheme.js';
import DashboardLayout from './components/DashboardLayout.jsx';
import EmployeePanel from './components/EmployeePanel.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './context/authContext.js';
import EmployeeDashboardPage from './pages/EmployeeDashboardPage.jsx';

// Loaded on demand: its form and animation libraries are not needed once signed in
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));

// Connects DashboardLayout's sign-out button to auth state and router
function AuthenticatedDashboard() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return <DashboardLayout userEmail={currentUser?.email || 'Authenticated User'} onSignOut={handleLogout} />;
}

// App router: /login is public, all directory routes require authentication
export default function App() {
  const [theme] = useTheme();
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* Single toast region, mounted above the routes so notifications survive navigation */}
        <Toaster position="top-right" richColors closeButton duration={5000} theme={theme} />
        <Routes>
          <Route
            path="/login"
            element={
              <Suspense fallback={null}>
                <LoginPage />
              </Suspense>
            }
          />
          <Route element={<ProtectedRoute />}>
            <Route element={<AuthenticatedDashboard />}>
              <Route path="/" element={<Navigate to="/employees" replace />} />
              {/* The directory stays mounted; view/add/edit open as a side panel over it */}
              <Route path="/employees" element={<EmployeeDashboardPage />}>
                <Route path="new" element={<EmployeePanel mode="create" />} />
                <Route path=":id" element={<EmployeePanel mode="view" />} />
                <Route path=":id/edit" element={<EmployeePanel mode="edit" />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
