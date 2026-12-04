import Spinner from '../components/shared/Spinner';
import { startEmailCooldown } from '../helpers/login/emailCooldown';
import PasswordField from '../components/login/PasswordField';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useAuthSession } from '../helpers/login/auth';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { startGoogleSignIn } from '../helpers/login/googleAuth';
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
  const [submitting, setSubmitting] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  useTabLoading(googlePending);
  const [notice, setNotice] = useState(() => {
    const reason = new URLSearchParams(search).get('reason');
    if (reason === 'session_expired') return 'Your session has expired. Please log in again.';
    if (reason === 'google_cancelled') return 'Google sign-in was cancelled. Try again or continue with email.';
    if (reason === 'google_failed') return 'Could not finish Google sign-in. Try again or continue with email.';
    return '';
  });
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const heading = useRef<HTMLHeadingElement>(null);
  function continueWithGoogle() {
    setNotice('');
    setGooglePending(true);
    try {
      startGoogleSignIn();
    } catch {
      setNotice('Could not start Google sign-in. Please try again.');
      setGooglePending(false);
    }
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [pathname]);

  useEffect(() => {
    function resetAfterBack(event: PageTransitionEvent) {
      if (event.persisted) setGooglePending(false);
    }
    window.addEventListener('pageshow', resetAfterBack);
    return () => window.removeEventListener('pageshow', resetAfterBack);
  }, []);

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || googlePending) return;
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
      {!sessionReady ? <div className="session-loading" aria-hidden="true" /> : (
        <>
          <p>{signup ? 'Verify your email to get started.' : state?.verifiedEmail ? 'Your email is verified. Log in to continue.' : 'Log in to your Stocksavvy account.'}</p>
          <button
            className="auth-choice auth-google"
            type="button"
            disabled={googlePending || submitting}
            onClick={continueWithGoogle}
          >
            {googlePending ? <Spinner label="Opening Google sign-in" /> : (
              <>
                <img src="/images/google-g.png" alt="" width="18" height="18" />
                Continue with Google
              </>
            )}
          </button>
          <div className="auth-divider">or use email</div>
          <form key={pathname} noValidate onChange={() => setNotice('')} onSubmit={submitEmail}>
            <label>Email address
              <input type="email" name="email" defaultValue={signup ? undefined : state?.verifiedEmail} autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined}
                onChange={() => errors.email && setErrors(e => ({ ...e, email: undefined }))} />
              {errors.email && <span className="auth-error" id="email-error" role="alert">{errors.email}</span>}
            </label>
            <PasswordField label="Password" name="password" autoComplete={signup ? 'new-password' : 'current-password'}
              error={errors.password} onChange={() => errors.password && setErrors(e => ({ ...e, password: undefined }))} />
            <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={submitting || googlePending}>{submitting ? <Spinner label={signup ? "Creating account" : "Logging in"} /> : signup ? 'Sign up with email' : 'Log in'}</button>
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
