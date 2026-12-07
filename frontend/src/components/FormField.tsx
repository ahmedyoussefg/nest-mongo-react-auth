import { useState } from 'react';
import type { InputHTMLAttributes } from 'react';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string | null;
  isPassword?: boolean;
}

export function FormField({
  id,
  label,
  error,
  isPassword = false,
  type = 'text',
  ...inputProps
}: FormFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const errorId = `${id}-error`;
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>

      <div className="input-wrap">
        <input
          id={id}
          type={resolvedType}
          className={`field-input ${error ? 'field-input--error' : ''} ${
            isPassword ? 'field-input--password' : ''
          }`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />

        {isPassword && (
          <button
            type="button"
            className="toggle-password-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
