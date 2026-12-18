import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContext.js';
import { AppShellSkeleton } from './Skeletons.jsx';

/**
 * Guards protected dashboard routes and redirects unauthenticated visitors to /login.
 */
export default function ProtectedRoute({ children = null }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();

  // Wait for Firebase session check before redirecting
  if (loading) {
    return <AppShellSkeleton />;
  }

  // Redirect unauthenticated users to /login while preserving intended route
  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children || <Outlet />;
}
