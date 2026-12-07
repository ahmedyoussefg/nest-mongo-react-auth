import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/authApi';
import { useAuth } from '../auth/useAuth';
import { AuthLayout } from '../components/AuthLayout';
import { ErrorBanner } from '../components/ErrorBanner';
import { FormField } from '../components/FormField';
import {
  getPasswordChecks,
  validateEmail,
  validateName,
  validateSignupPassword,
} from '../utils/validation';

interface SignupErrors {
  name?: string | null;
  email?: string | null;
  password?: string | null;
}

export function SignUpPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<SignupErrors>({});
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const checks = getPasswordChecks(password);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerErrors([]);

    const nextErrors: SignupErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validateSignupPassword(password),
    };
    setFieldErrors(nextErrors);

    if (nextErrors.name || nextErrors.email || nextErrors.password) {
      return;
    }

    setIsSubmitting(true);
    try {
      await signUp({ name, email, password });
      navigate('/app', { replace: true });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setServerErrors(error.messages);
      } else {
        setServerErrors(['Something went wrong. Please try again.']);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create an account"
      subtitle="Just a few details to get started."
      footer={
        <>
          Already have an account? <Link to="/signin">Sign in</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <ErrorBanner messages={serverErrors} />

        <FormField
          id="signup-name"
          name="name"
          label="Name"
          placeholder="Jane Doe"
          autoComplete="name"
          value={name}
          error={fieldErrors.name}
          onChange={(e) => {
            const value = e.target.value;
            setName(value);
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: validateName(value) }));
            }
          }}
        />

        <FormField
          id="signup-email"
          name="email"
          type="email"
          label="Email"
          placeholder="jane@example.com"
          autoComplete="email"
          value={email}
          error={fieldErrors.email}
          onChange={(e) => {
            const value = e.target.value;
            setEmail(value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({
                ...prev,
                email: validateEmail(value),
              }));
            }
          }}
        />

        <FormField
          id="signup-password"
          name="password"
          label="Password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          isPassword
          value={password}
          error={fieldErrors.password}
          onChange={(e) => {
            const value = e.target.value;
            setPassword(value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({
                ...prev,
                password: validateSignupPassword(value),
              }));
            }
          }}
        />

        <ul className="password-rules" aria-label="Password requirements">
          <li className={checks.minLength ? 'rule-met' : ''}>
            8+ characters
          </li>
          <li className={checks.hasLetter ? 'rule-met' : ''}>
            At least 1 letter
          </li>
          <li className={checks.hasNumber ? 'rule-met' : ''}>
            At least 1 number
          </li>
          <li className={checks.hasSpecial ? 'rule-met' : ''}>
            At least 1 special character
          </li>
        </ul>

        <button
          type="submit"
          className="primary-btn"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
