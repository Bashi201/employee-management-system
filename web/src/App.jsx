import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './context/authContext.js';
import EmployeeDashboardPage from './pages/EmployeeDashboardPage.jsx';
import EmployeeDetailsPage from './pages/EmployeeDetailsPage.jsx';
import EmployeeFormPage from './pages/EmployeeFormPage.jsx';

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
  return (
    <AuthProvider>
      <BrowserRouter>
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
              <Route path="/" element={<EmployeeDashboardPage />} />
              <Route path="/employees" element={<EmployeeDashboardPage />} />
              <Route path="/employees/new" element={<EmployeeFormPage />} />
              <Route path="/employees/:id" element={<EmployeeDetailsPage />} />
              <Route path="/employees/:id/edit" element={<EmployeeFormPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
