import { useState } from 'react';
import { History, Search, Users } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthFormSplitScreen } from '@/components/ui/login';
import SilkShaderBackground from '@/components/ui/silk-shader-background';
import { getFirebaseAuthErrorMessage, useAuth } from '../context/authContext.js';

const FEATURES = [
  { icon: Users, text: 'Keep every employee record in one place' },
  { icon: Search, text: 'Search by name and filter by department' },
  { icon: History, text: 'Changes to employee records are logged' },
];

const logo = (
  <div className="flex items-center gap-3">
    <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
      <Users className="size-5" />
    </span>
    <div>
      <p className="font-semibold">Employee Directory</p>
      <p className="text-xs text-muted-foreground">HR Management System</p>
    </div>
  </div>
);

const panel = (
  <div className="absolute inset-0 flex flex-col justify-end gap-6 bg-linear-to-t from-[#0f2942] via-[#0f2942]/75 to-[#0f2942]/10 p-10 text-white lg:p-14">
    {/* index.css sets an unlayered heading colour, hence the important modifier */}
    <h2 className="max-w-md text-3xl text-white! lg:text-4xl">Your whole team, organised.</h2>
    <ul className="flex list-none flex-col gap-3">
      {FEATURES.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-3 text-white/90">
          <Icon className="size-5 shrink-0" />
          {text}
        </li>
      ))}
    </ul>
  </div>
);

export default function LoginPage() {
  const { currentUser, loading, isFirebaseConfigured, firebaseConfigError, login, register, resetPassword } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login');
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');

  const isRegisterMode = mode === 'register';
  const redirectTarget = location.state?.from?.pathname || '/employees';

  // Redirect already-authenticated users to their intended page (or /employees)
  if (!loading && currentUser) {
    return <Navigate to={redirectTarget} replace />;
  }

  const clearMessages = () => {
    setErrorMessage('');
    setNotice('');
  };

  // Clear stale messages when switching between sign-in and registration
  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    clearMessages();
  };

  // Call Firebase login/register with validated values, and navigate on success
  const handleSubmit = async ({ email, password, rememberMe }) => {
    clearMessages();
    try {
      if (isRegisterMode) {
        await register(email, password);
      } else {
        await login(email, password, rememberMe);
      }
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      console.warn('[Auth] Sign-in/registration failed:', error?.code || error?.message);
      setErrorMessage(getFirebaseAuthErrorMessage(error));
    }
  };

  const handleForgotPassword = async (email) => {
    clearMessages();
    try {
      await resetPassword(email);
    } catch (error) {
      // An unknown address gets the same notice, so the form never reveals who has an account
      if (error?.code !== 'auth/user-not-found') {
        console.warn('[Auth] Password reset failed:', error?.code || error?.message);
        setErrorMessage(getFirebaseAuthErrorMessage(error));
        return;
      }
    }
    setNotice(`If an account exists for ${email}, a password reset link is on its way.`);
  };

  return (
    <div className="shadcn-scope">
      <AuthFormSplitScreen
        logo={logo}
        title={isRegisterMode ? 'Create your account' : 'Welcome back'}
        description={
          isRegisterMode
            ? 'Enter your details to get access to the directory.'
            : 'Sign in to manage your employee directory.'
        }
        imageSrc="/login-office.jpg"
        imageAlt=""
        panel={panel}
        background={<SilkShaderBackground />}
        mode={mode}
        onModeChange={handleModeChange}
        onSubmit={handleSubmit}
        onForgotPassword={handleForgotPassword}
        error={isFirebaseConfigured ? errorMessage : firebaseConfigError}
        notice={notice}
        disabled={!isFirebaseConfigured}
      />
    </div>
  );
}
