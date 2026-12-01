import { useEffect, useRef } from 'react';

const supportEmail = 'support@trystocksavvy.com';

// Password resets go through a person for now. PasswordReset.tsx (the text-message flow)
// is kept in case we switch self-serve resets back on.
export default function ForgotPassword({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog ref={dialog} className="phone-dialog auth-content" aria-labelledby="forgot-title"
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <h2 id="forgot-title">Forgot your password?</h2>
      <p>Contact your account owner or Stocksavvy staff and we’ll help you get back in.</p>
      <a className="btn btn--primary btn--block" href={`mailto:${supportEmail}?subject=Password%20help`}>{supportEmail}</a>
      <div className="phone-actions">
        <button className="auth-link" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}
