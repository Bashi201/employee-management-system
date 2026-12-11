import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getFirebaseAuthErrorMessage, useAuth } from '../context/authContext.js';

export default function LoginPage() {
  const { currentUser, loading, isFirebaseConfigured, firebaseConfigError, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isRegisterMode = mode === 'register';
  const redirectTarget = location.state?.from?.pathname || '/employees';

  // Redirect already-authenticated users to their intended page (or /employees)
  if (!loading && currentUser) {
    return <Navigate to={redirectTarget} replace />;
  }

  // Clear stale errors and confirm-password when switching Sign In / Register tabs
  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setErrorMessage('');
    setConfirmPassword('');
  };

  // Validate inputs, call Firebase login/register, and navigate on success
  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    // Extra password confirmation checks only needed during registration
    if (isRegisterMode) {
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isRegisterMode) {
        await register(trimmedEmail, password);
      } else {
        await login(trimmedEmail, password);
      }
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      console.warn('[Auth] Sign-in/registration failed:', error?.code || error?.message);
      setErrorMessage(getFirebaseAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Employee Directory</h1>
          <p className="auth-subtitle">HR Management System</p>
        </div>

        <div className="card-body">
          <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegisterMode}
              className={`auth-tab${!isRegisterMode ? ' active' : ''}`}
              onClick={() => handleModeSwitch('login')}
              disabled={submitting}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegisterMode}
              className={`auth-tab${isRegisterMode ? ' active' : ''}`}
              onClick={() => handleModeSwitch('register')}
              disabled={submitting}
            >
              Create Account
            </button>
          </div>

          {!isFirebaseConfigured && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {firebaseConfigError}
            </div>
          )}

          {errorMessage && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="form-group">
              <label htmlFor="auth-email" className="form-label">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hr.admin@company.com"
                autoComplete="email"
                disabled={submitting}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="auth-password" className="form-label">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegisterMode ? 'Minimum 6 characters' : 'Enter your password'}
                autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                disabled={submitting}
                required
              />
            </div>

            {isRegisterMode && (
              <div className="form-group">
                <label htmlFor="auth-confirm-password" className="form-label">
                  Confirm Password
                </label>
                <input
                  id="auth-confirm-password"
                  type="password"
                  className="form-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  disabled={submitting}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={submitting || !isFirebaseConfigured}
            >
              {submitting
                ? isRegisterMode
                  ? 'Creating Account...'
                  : 'Signing In...'
                : isRegisterMode
                  ? 'Register'
                  : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
