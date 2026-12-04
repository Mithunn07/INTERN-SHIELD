import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/Logo';
import { EmailField } from '@/components/EmailField';
import { validateEmailAddress } from '@/utils/emailValidation';

export function ForgotPasswordPage() {
  const { sendPasswordReset, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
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

    setSubmitting(true);
    try {
      await sendPasswordReset(emailCheck.normalized);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="editorial-card p-7 sm:p-8">
        <Logo />
        <h1 className="mt-6 font-heading text-2xl font-extrabold text-foreground">
          Reset your password
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Enter your account email and we will send a password reset link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-lg border border-success/30 bg-success-soft p-4 text-sm">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <div>
                <p className="font-semibold text-success">Reset link sent</p>
                <p className="mt-1 text-muted">
                  Check <strong className="text-foreground">{email}</strong> for instructions to
                  choose a new password.
                </p>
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

            <EmailField
              id="reset-email"
              value={email}
              onChange={setEmail}
              submitted={submitted}
              inputRef={emailInputRef}
            />

            <button type="submit" disabled={submitting} className="btn-coral w-full py-2.5">
              {submitting ? 'Sending link...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}

