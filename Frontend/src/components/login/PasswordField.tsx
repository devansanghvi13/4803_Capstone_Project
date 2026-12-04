import { type ComponentProps, useId, useState } from 'react';
import { minPasswordLength } from '../../helpers/login/password';

type Props = Pick<ComponentProps<'input'>, 'autoComplete' | 'name' | 'onChange' | 'ref' | 'required'> & {
  label: string;
  error?: string;
};

export default function PasswordField({ label, error, ...inputProps }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <label htmlFor={id}>{label}</label>
      <div className="password-control">
        <input {...inputProps} id={id} type={visible ? 'text' : 'password'} minLength={minPasswordLength}
          aria-invalid={!!error} aria-describedby={error ? id + '-error' : undefined} />
        <button type="button" className="password-toggle" aria-controls={id}
          aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error && <span id={id + '-error'} className="auth-error" role="alert">{error}</span>}
    </div>
  );
}
