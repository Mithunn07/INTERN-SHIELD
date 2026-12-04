import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/Logo';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';
import { EmailField } from '@/components/EmailField';
import { validateEmailAddress } from '@/utils/emailValidation';

type AuthTab = 'login' | 'signup';

export function AuthPortalPage({ defaultTab = 'login' }: { defaultTab?: AuthTab }) {
  const { signIn, signUp, isConfigured, pendingResult } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AuthTab>(defaultTab);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);

  function switchTab(next: AuthTab) {
    setTab(next);
    setError(null);
    setConfirmationSent(false);
    setSubmitted(false);
  }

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

    if (tab === 'login' && !password) {
      setError('Please enter your password.');
      return;
    }

    if (tab === 'signup') {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (tab === 'login') {
        await signIn(emailCheck.normalized, password);
        navigate(pendingResult ? '/results' : '/dashboard', { replace: true });
      } else {
        const { needsConfirmation } = await signUp(emailCheck.normalized, password, fullName.trim());
        if (needsConfirmation) {
          setConfirmationSent(true);
        } else {
          navigate(pendingResult ? '/results' : '/dashboard', { replace: true });
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tab === 'login'
          ? 'Invalid email or password.'
          : 'Unable to create account.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-background bg-editorial-grid py-12 sm:py-16">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left editorial intro */}
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground">
            <Lock className="h-3.5 w-3.5 text-primary" />
            Account Required to Analyze Offers
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
            Before You Accept That Internship, Check It.
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            Sign in or create a free student account to scan suspicious internship emails, PDFs,
            and screenshots, uncover verified warning signs, and keep a private history of your
            assessments.
          </p>

          <ul className="mt-6 space-y-2.5 text-sm text-foreground">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>Evidence-backed indicator detection with transparent 0–100 scoring</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>Browser-local PDF &amp; screenshot OCR—raw files are never stored</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>Private assessment history protected by Supabase Row Level Security</span>
            </li>
          </ul>
        </div>

        {/* Right Login / Sign Up card */}
        <div className="lg:col-span-6">
          <div className="editorial-card-strong overflow-hidden bg-surface">
            {/* Tabs */}
            <div className="grid grid-cols-2 border-b border-border bg-background/60">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`relative py-3.5 text-sm font-semibold transition-colors ${
                  tab === 'login' ? 'bg-surface text-foreground' : 'text-muted hover:text-foreground'
                }`}
              >
                Login
                {tab === 'login' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                )}
              </button>
              <button
                type="button"
                onClick={() => switchTab('signup')}
                className={`relative py-3.5 text-sm font-semibold transition-colors ${
                  tab === 'signup' ? 'bg-surface text-foreground' : 'text-muted hover:text-foreground'
                }`}
              >
                Sign Up
                {tab === 'signup' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                )}
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <Logo to="/" />
              <h2 className="mt-5 font-heading text-2xl font-extrabold text-foreground">
                {tab === 'login' ? 'Sign in to InternShield AI' : 'Create your student account'}
              </h2>
              <p className="mt-1 text-xs text-muted sm:text-sm">
                {tab === 'login'
                  ? 'Access the internship analyzer, dashboard, and saved reports.'
                  : 'Create an account to analyze internship offers and save reports.'}
              </p>

              {confirmationSent ? (
                <div className="mt-6 rounded-lg border border-success/30 bg-success-soft p-4 text-sm text-foreground">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                    <div>
                      <p className="font-semibold text-success">Check your email to confirm</p>
                      <p className="mt-1 text-xs text-muted">
                        We sent a verification link to{' '}
                        <strong className="text-foreground">{email}</strong>. Confirm your address,
                        then switch to Login to continue.
                      </p>
                      <button
                        type="button"
                        onClick={() => switchTab('login')}
                        className="btn-coral mt-4 py-2 px-4 text-xs"
                      >
                        Go to Login
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {tab === 'signup' && (
                    <div>
                      <label
                        htmlFor="portal-full-name"
                        className="block text-xs font-semibold text-foreground"
                      >
                        Full Name (optional)
                      </label>
                      <input
                        id="portal-full-name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="input-field mt-1.5"
                      />
                    </div>
                  )}

                  <EmailField
                    id="portal-email"
                    value={email}
                    onChange={setEmail}
                    submitted={submitted}
                    inputRef={emailInputRef}
                  />

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="portal-password"
                        className="block text-xs font-semibold text-foreground"
                      >
                        Password
                      </label>
                      {tab === 'login' && (
                        <Link
                          to="/forgot-password"
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Forgot password?
                        </Link>
                      )}
                    </div>
                    <input
                      id="portal-password"
                      type="password"
                      required
                      minLength={tab === 'signup' ? 8 : undefined}
                      autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        tab === 'signup' ? 'Minimum 8 characters' : 'Enter your password'
                      }
                      className="input-field mt-1.5"
                    />
                  </div>

                  {tab === 'signup' && (
                    <div>
                      <label
                        htmlFor="portal-confirm-password"
                        className="block text-xs font-semibold text-foreground"
                      >
                        Confirm Password
                      </label>
                      <input
                        id="portal-confirm-password"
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
                  )}

                  <CoralSpecularButton
                    type="submit"
                    size="sm"
                    disabled={submitting}
                    className="w-full py-3"
                  >
                    {submitting
                      ? tab === 'login'
                        ? 'Signing in...'
                        : 'Creating account...'
                      : tab === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                    {!submitting && <ArrowRight className="h-4 w-4" />}
                  </CoralSpecularButton>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

