import Spinner from '../shared/Spinner';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getEmailCooldown, startEmailCooldown } from '../../helpers/login/emailCooldown';
import { IncorrectEmailCode, postEmailAuth } from '../../helpers/login/emailAuth';

type Props = { email: string; onVerified: () => Promise<void>; onClose: () => void };

export default function EmailVerification({ email, onVerified, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const [cursor, setCursor] = useState(0);
  const [code, setCode] = useState('');
  const [pending, setPending] = useState<'verify' | 'resend' | null>(null);
  const busy = pending !== null;
  const [invalidCode, setInvalidCode] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [resendAt, setResendAt] = useState(() => getEmailCooldown(email));
  const [now, setNow] = useState(Date.now);
  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));

  useEffect(() => {
    if (!resendAt) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= resendAt) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  async function verify(event: FormEvent) {
    event.preventDefault();
    if (busy || !/^[0-9]{6}$/.test(code)) return;
    setPending('verify');
    setError('');
    setInvalidCode(false);
    setMessage('');
    try {
      const account = await postEmailAuth('email/verify', { email, code });
      if (account?.email_verified !== true) throw new Error('Email verification did not complete.');
      await onVerified();
    } catch (cause) {
      if (cause instanceof IncorrectEmailCode) {
        setInvalidCode(true);
        codeInput.current?.focus();
        codeInput.current?.select();
      }
      setError(cause instanceof Error ? cause.message : 'Could not verify the code.');
    } finally {
      setPending(null);
    }
  }

  async function resend() {
    if (busy || Date.now() < resendAt) return;
    setPending('resend');
    setError('');
    setInvalidCode(false);
    setMessage('');
    try {
      await postEmailAuth('email/resend', { email });
      setNow(Date.now());
      setResendAt(startEmailCooldown(email));
      setCode('');
      setCursor(0);
      codeInput.current?.focus();
      setMessage('Check your inbox for the new code.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send a new code.');
    } finally {
      setPending(null);
    }
  }

  return (
    <dialog ref={dialog} className="phone-dialog email-dialog auth-content" aria-labelledby="email-heading"
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <h2 id="email-heading">Verify your email</h2>
      <p>Enter the code sent to <strong>{email}</strong>.</p>
      <form onSubmit={verify}>
        <label htmlFor="email-code">6-digit verification code</label>
        <div className="email-code">
          <input id="email-code" ref={codeInput} autoFocus required inputMode="numeric"
            autoComplete="one-time-code" pattern="[0-9]{6}" value={code}
            onChange={event => {
              const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
              setCode(digits);
              setInvalidCode(false);
              setError('');
            }}
            onSelect={event => setCursor(event.currentTarget.selectionStart ?? 0)}
            aria-invalid={invalidCode} aria-describedby={error ? 'email-code-error' : undefined} />
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} aria-hidden="true" data-active={index === Math.min(cursor, code.length, 5)}
              onClick={() => {
                const input = codeInput.current;
                input?.focus();
                input?.setSelectionRange(index, index + 1);
              }}>
              {code[index]}
            </span>
          ))}
        </div>
        {error && <div id="email-code-error" className="auth-error email-code-error" role="alert">{error}</div>}
        <button className="btn btn--primary btn--block" disabled={busy || code.length !== 6}>{pending === 'verify' ? <Spinner label="Verifying email" /> : 'Verify and continue'}</button>
      </form>
      <div role="status">{message}</div>
      <div className="phone-actions">
        <button type="button" className="auth-link" disabled={busy || secondsLeft > 0} onClick={resend}>
          {pending === 'resend' ? <Spinner label="Sending code" /> : secondsLeft > 0 ? `Resend in ${secondsLeft}s` : 'Resend code'}
        </button>
        <button type="button" className="auth-link" disabled={busy} onClick={onClose}>Back</button>
      </div>
    </dialog>
  );
}
