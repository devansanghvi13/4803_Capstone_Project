import Spinner from '../shared/Spinner';
import PasswordField from './PasswordField';
import VerificationSteps from './VerificationSteps';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizePhone } from '../../helpers/login/normalizePhone';
import { passwordLengthError } from '../../helpers/login/password';

const resetSteps = {
  phone: { number: 1, label: 'Verified phone number', action: 'Text me a code', type: 'tel', autoComplete: 'tel' },
  code: { number: 2, label: 'Verification code', action: 'Verify code', type: 'text', autoComplete: 'one-time-code' },
  password: { number: 3, label: 'New password', action: 'Save new password', type: 'password', autoComplete: 'new-password' },
} as const;

export default function PasswordReset({ client, onClose }: { client: SupabaseClient; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<keyof typeof resetSteps>('phone');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => { field.current?.focus(); }, [step]);

  const current = resetSteps[step];

  async function send(number: string) {
    const { error } = await client.auth.signInWithOtp({ phone: number, options: { shouldCreateUser: false } });
    if (error) throw error;
  }

  async function submitResetStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');
    const value = field.current!.value;
    try {
      if (step === 'phone') {
        const number = normalizePhone(value);
        await send(number);
        setPhone(number);
        setStep('code');
      } else if (step === 'code') {
        if (!/^\d+$/.test(value.trim())) throw new Error('Enter the numeric code from your text message.');
        const { data, error } = await client.auth.verifyOtp({ phone, token: value.trim(), type: 'sms' });
        if (error) throw error;
        if (!data.session) throw new Error('Please request a fresh code.');
        setStep('password');
      } else {
        if (!value) throw new Error('Enter a new password.');
        const lengthError = passwordLengthError(value);
        if (lengthError) throw new Error(lengthError);
        const { error } = await client.auth.updateUser({ password: value });
        if (error) throw error;
        onClose();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please try again.');
    } finally { setBusy(false); }
  }

  return (
    <dialog ref={dialog} className="phone-dialog auth-content" aria-labelledby="reset-title"
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <VerificationSteps current={current.number} total={3} />
      <h2 id="reset-title">Reset your password</h2>
      <p>{step === 'phone' ? 'Use the phone number you verified at signup.' : step === 'code' ? `Enter the code we texted to ${phone}.` : 'Choose a new Stocksavvy password.'}</p>
      <form noValidate onSubmit={submitResetStep}>
        {step === 'password' ? (
          <PasswordField label={current.label} ref={field} required autoComplete={current.autoComplete}
            error={message} onChange={() => setMessage('')} />
        ) : <label>{current.label}
          <input key={step} ref={field} required type={current.type}
            autoComplete={current.autoComplete}
            aria-invalid={!!message} aria-describedby={message ? 'reset-field-error' : undefined}
            onChange={() => setMessage('')}
            inputMode={step === 'code' ? 'numeric' : undefined} />
          {message && <span className="auth-error" id="reset-field-error" role="alert">{message}</span>}
        </label>}
        <button className="btn btn--primary btn--block" disabled={busy}>{busy ? <Spinner label={current.action} /> : current.action}</button>
      </form>
      <div className="phone-actions">
        {step === 'code' && <button className="auth-link" disabled={busy} onClick={() => { setMessage(''); setStep('phone'); }}>Request another code</button>}
        <button className="auth-link" disabled={busy} onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}
