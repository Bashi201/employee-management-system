import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContext.js';

/**
 * Guards protected dashboard routes and redirects unauthenticated visitors to /login.
 */
export default function ProtectedRoute({ children = null }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();

  // Wait for Firebase session check before redirecting
  if (loading) {
    return (
      <div className="auth-page">
        <div className="card auth-card">
          <div className="card-body" style={{ textAlign: 'center', padding: '2rem' }}>
            <p className="page-subtitle">Checking authentication session...</p>
          </div>
        </div>
      </div>
    );
  }

  // Redirect unauthenticated users to /login while preserving intended route
  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children || <Outlet />;
}
