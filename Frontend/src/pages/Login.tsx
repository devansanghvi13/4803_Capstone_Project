import Spinner from '../components/shared/Spinner';
import { startEmailCooldown } from '../helpers/login/emailCooldown';
import PasswordField from '../components/login/PasswordField';
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { supabase, useAuthSession } from '../helpers/login/auth';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import ForgotPassword from '../components/login/ForgotPassword';
import EmailVerification from '../components/login/EmailVerification';
import { getEmailSession, postEmailAuth } from '../helpers/login/emailAuth';
import { passwordLengthError } from '../helpers/login/password';
import { useTabLoading } from '../helpers/shared/tabLoading';

export default function Login() {
  const { pathname, state, search } = useLocation();
  const navigate = useNavigate();
  const signup = pathname === '/signup';
  const { sessionReady, emailConfirmed, posConnected, setEmailAccount } = useAuthSession();
  const [pendingEmail, setPendingEmail] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  // Google draws its button in an iframe, so its width has to be passed in (400px is its maximum)
  const [googleWidth, setGoogleWidth] = useState(0);
  const googleBox = useCallback((el: HTMLDivElement | null) => {
    if (el) setGoogleWidth(Math.min(400, el.clientWidth));
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  useTabLoading(googlePending);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const [notice, setNotice] = useState(
  new URLSearchParams(search).get('reason') === 'session_expired' ? 'Your session has expired. Please log in again.' : '');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const heading = useRef<HTMLHeadingElement>(null);
  async function continueWithGoogle(token?: string) {
    setNotice('');
    if (!token) {
      setNotice('Google sign-in could not be completed. Please try again.');
      return;
    }
    setGooglePending(true);
    try {
      const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'google', token });
      if (error) throw error;
      if (!data.session) throw new Error('Google sign-in did not create a session.');

      await postEmailAuth('session', { access_token: data.session.access_token });
      const account = await getEmailSession();
      if (!account?.email_verified) throw new Error('Could not restore your session. Please log in again.');
      setEmailAccount(account);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Google sign-in could not be completed. Please try again.');
    } finally {
      setGooglePending(false);
    }
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [pathname]);

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    const next: { email?: string; password?: string } = {};
    if (!email) next.email = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a full email, like name@shop.com.';
    next.password = password ? passwordLengthError(password) : 'Enter your password.';
    setErrors(next);
    if (next.email || next.password) {
      setNotice('');
      const first = next.email ? 'email' : 'password';
      (event.currentTarget.elements.namedItem(first) as HTMLInputElement | null)?.focus();
      return;
    }
    setSubmitting(true);
    setNotice('');
    try {
      const result = await postEmailAuth(signup ? 'signup' : 'login', { email, password });
      if (typeof result?.email_verified !== 'boolean') throw new Error('Could not read your email verification status.');

      if (signup) {
        if (result.email_verified) {
          navigate('/login', { replace: true, state: { verifiedEmail: email } });
        } else {
          startEmailCooldown(email);
          setPendingEmail(email);
        }
        return;
      }

      const account = await getEmailSession();
      if (account?.email_verified === false || (!account && !result.email_verified)) {
        setPendingEmail(email);
        return;
      }
      if (!account) throw new Error('Could not restore your session. Please log in again.');
      setEmailAccount(account);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (sessionReady && emailConfirmed && !resetOpen) {
    return <Navigate to={posConnected ? '/home' : '/connectPOS'} replace />;
  }

  return (
    <>
      <h1 ref={heading} tabIndex={-1}>
        {signup ? 'Create account.' : 'Welcome back.'}
      </h1>
      {!sessionReady ? <div className="session-loading" aria-hidden="true" /> : googlePending ? <div className="session-loading"><Spinner label="Signing in with Google" /></div> : (
        <>
          <p>{signup ? 'Verify your email to get started.' : state?.verifiedEmail ? 'Your email is verified. Log in to continue.' : 'Log in to your Stocksavvy account.'}</p>
          {googleClientId ? (
            <GoogleOAuthProvider clientId={googleClientId} onScriptLoadError={() => setNotice('Could not load Google sign-in. Please reload and try again.')}>
              <div className="google-signin" ref={googleBox}>
                <GoogleLogin
                  text={signup ? 'signup_with' : 'signin_with'}
                  ux_mode="popup"
                  shape="pill"
                  width={googleWidth || undefined}
                  onSuccess={response => void continueWithGoogle(response.credential)}
                  onError={() => setNotice('Google sign-in could not be completed. Please try again.')}
                />
              </div>
            </GoogleOAuthProvider>
          ) : <button type="button" className="auth-choice auth-google" disabled>Google sign-in unavailable</button>}
          <div className="auth-divider">or use email</div>
          <form key={pathname} noValidate onChange={() => setNotice('')} onSubmit={submitEmail}>
            <label>Email address
              <input type="email" name="email" defaultValue={signup ? undefined : state?.verifiedEmail} autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined}
                onChange={() => errors.email && setErrors(e => ({ ...e, email: undefined }))} />
              {errors.email && <span className="auth-error" id="email-error" role="alert">{errors.email}</span>}
            </label>
            <PasswordField label="Password" name="password" autoComplete={signup ? 'new-password' : 'current-password'}
              error={errors.password} onChange={() => errors.password && setErrors(e => ({ ...e, password: undefined }))} />
            <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={submitting}>{submitting ? <Spinner label={signup ? "Creating account" : "Logging in"} /> : signup ? 'Sign up with email' : 'Log in'}</button>
          </form>
          {notice && <div className="auth-error auth-form-error" role="alert">{notice}</div>}
          {!signup && <button type="button" className="auth-link" onClick={() => setResetOpen(true)}>Forgot password?</button>}
          <p className="auth-switch">{signup ? 'Already have an account? ' : 'New to Stocksavvy? '}
            <Link className="auth-link" to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Sign up'}</Link>
          </p>
        </>
      )}
    {resetOpen && <ForgotPassword onClose={() => setResetOpen(false)} />}
    {pendingEmail && <EmailVerification email={pendingEmail} onClose={() => setPendingEmail('')}
      onVerified={async () => {
        const account = await getEmailSession().catch(() => null);
        setPendingEmail('');
        if (account?.email_verified) {
          setEmailAccount(account);
        } else {
          navigate('/login', { replace: true, state: { verifiedEmail: pendingEmail } });
        }
      }} />}
    </>
  );
}
