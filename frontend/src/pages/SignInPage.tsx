import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/authApi';
import { useAuth } from '../auth/useAuth';
import { AuthLayout } from '../components/AuthLayout';
import { ErrorBanner } from '../components/ErrorBanner';
import { FormField } from '../components/FormField';
import { validateEmail, validateSigninPassword } from '../utils/validation';

interface SigninErrors {
  email?: string | null;
  password?: string | null;
}

export function SignInPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<SigninErrors>({});
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerErrors([]);

    const nextErrors: SigninErrors = {
      email: validateEmail(email),
      password: validateSigninPassword(password),
    };
    setFieldErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      return;
    }

    setIsSubmitting(true);
    try {
      await signIn({ email, password });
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
      title="Welcome back"
      subtitle="Sign in to open the app."
      footer={
        <>
          New here? <Link to="/signup">Create an account</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <ErrorBanner messages={serverErrors} />

        <FormField
          id="signin-email"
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
          id="signin-password"
          name="password"
          label="Password"
          placeholder="Your password"
          autoComplete="current-password"
          isPassword
          value={password}
          error={fieldErrors.password}
          onChange={(e) => {
            const value = e.target.value;
            setPassword(value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({
                ...prev,
                password: validateSigninPassword(value),
              }));
            }
          }}
        />

        <button
          type="submit"
          className="primary-btn"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}
