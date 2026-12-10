import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './context/authContext.js';
import EmployeeDashboardPage from './pages/EmployeeDashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';

function RoutePlaceholder({ title, description }) {
  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{description}</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="alert alert-info">
            This view will be implemented in the upcoming UI phases.
          </div>
        </div>
      </div>
    </section>
  );
}

function AuthenticatedDashboard() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return <DashboardLayout userEmail={currentUser?.email || 'Authenticated User'} onSignOut={handleLogout} />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AuthenticatedDashboard />}>
              <Route path="/" element={<EmployeeDashboardPage />} />
              <Route path="/employees" element={<EmployeeDashboardPage />} />
              <Route
                path="/employees/new"
                element={
                  <RoutePlaceholder
                    title="Add Employee"
                    description="Create a new employee profile and assign a department."
                  />
                }
              />
              <Route
                path="/employees/:id"
                element={
                  <RoutePlaceholder
                    title="Employee Profile"
                    description="View employee details and employment status."
                  />
                }
              />
              <Route
                path="/employees/:id/edit"
                element={
                  <RoutePlaceholder
                    title="Edit Employee"
                    description="Update employee information, department, or job title."
                  />
                }
              />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
