import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/Logo';
import { EmailField } from '@/components/EmailField';
import { validateEmailAddress } from '@/utils/emailValidation';

export function LoginPage() {
  const { signIn, isConfigured, pendingResult } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitted(true);

    if (!isConfigured) {
      setError('Supabase authentication is not configured in environment variables.');
      return;
    }

    const emailCheck = validateEmailAddress(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error);
      emailInputRef.current?.focus();
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(emailCheck.normalized, password);
      const destination = from || (pendingResult ? '/results' : '/dashboard');
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="editorial-card p-7 sm:p-8">
        <Logo />
        <h1 className="mt-6 font-heading text-2xl font-extrabold text-foreground">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Sign in to view your saved internship assessments and reports.
        </p>

        {pendingResult && (
          <div className="mt-4 rounded-lg border border-primary/25 bg-primary-soft px-3.5 py-2.5 text-xs text-foreground">
            Your recent assessment is ready—sign in to save it to your history.
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <EmailField
            id="login-email"
            value={email}
            onChange={setEmail}
            submitted={submitted}
            inputRef={emailInputRef}
          />

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-foreground"
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="input-field mt-1.5"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-coral w-full py-2.5">
            {submitting ? 'Signing in...' : 'Sign In'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          New to InternShield AI?{' '}
          <Link to="/signup" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

