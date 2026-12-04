import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/Logo';
import { EmailField } from '@/components/EmailField';
import { validateEmailAddress } from '@/utils/emailValidation';

export function SignUpPage() {
  const { signUp, isConfigured, pendingResult } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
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

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { needsConfirmation } = await signUp(emailCheck.normalized, password, fullName.trim());
      if (needsConfirmation) {
        setConfirmationSent(true);
      } else {
        navigate(pendingResult ? '/results' : '/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="editorial-card p-7 sm:p-8">
        <Logo />
        <h1 className="mt-6 font-heading text-2xl font-extrabold text-foreground">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Save internship assessments privately and revisit reports anytime.
        </p>

        {confirmationSent ? (
          <div className="mt-6 rounded-lg border border-success/30 bg-success-soft p-4 text-sm text-foreground">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <div>
                <p className="font-semibold text-success">Check your email to confirm</p>
                <p className="mt-1 text-muted">
                  We sent a verification link to <strong className="text-foreground">{email}</strong>.
                  Confirm your address, then sign in to access your dashboard.
                </p>
                <Link to="/login" className="btn-coral mt-4 inline-flex py-2 px-4 text-xs">
                  Go to Login
                </Link>
              </div>
            </div>
          </div>
        ) : (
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

            <div>
              <label htmlFor="full-name" className="block text-xs font-semibold text-foreground">
                Full Name (optional)
              </label>
              <input
                id="full-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="input-field mt-1.5"
              />
            </div>

            <EmailField
              id="signup-email"
              value={email}
              onChange={setEmail}
              submitted={submitted}
              inputRef={emailInputRef}
            />

            <div>
              <label
                htmlFor="signup-password"
                className="block text-xs font-semibold text-foreground"
              >
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-semibold text-foreground"
              >
                Confirm Password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="input-field mt-1.5"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-coral w-full py-2.5">
              {submitting ? 'Creating account...' : 'Create Account'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

