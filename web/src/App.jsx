import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './context/authContext.js';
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
            Authentication and layout shell are ready. This view will be implemented in the upcoming UI phases.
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
            <Route path="/" element={<Navigate to="/employees" replace />} />
            <Route element={<AuthenticatedDashboard />}>
              <Route
                path="/employees"
                element={
                  <RoutePlaceholder
                    title="Employee Directory"
                    description="Search, filter, and browse employee records across departments."
                  />
                }
              />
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
          <Route path="*" element={<Navigate to="/employees" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
