import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, LogOut, ShieldAlert, Trash2, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import HoldButton from '@/components/HoldButton/HoldButton';
import {
  fetchUserProfileAndEvents,
  type AuthEventRecord,
  type UserProfileRecord,
} from '@/services/userActivityService';
import { formatShortDate } from '@/utils/riskFormatting';

export function SettingsPage() {
  const { user, signOut, updatePassword, sendPasswordReset, deleteAccount } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [authEvents, setAuthEvents] = useState<AuthEventRecord[]>([]);
  const [activityTablesMissing, setActivityTablesMissing] = useState(false);

  useEffect(() => {
    let active = true;
    fetchUserProfileAndEvents()
      .then((res) => {
        if (!active) return;
        setProfile(res.profile);
        setAuthEvents(res.events);
        setActivityTablesMissing(res.tablesMissing);
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);

  async function handlePasswordUpdate(e: FormEvent) {
    e.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < 8) {
      setPasswordStatus({
        type: 'error',
        message: 'New password must be at least 8 characters long.',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setUpdatingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        message: 'Your password has been updated.',
      });
    } catch (err) {
      setPasswordStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update password.',
      });
    } finally {
      setUpdatingPassword(false);
    }
  }

  async function handleSendResetEmail() {
    if (!user?.email) return;
    setPasswordStatus(null);
    try {
      await sendPasswordReset(user.email);
      setPasswordStatus({
        type: 'success',
        message: `Password reset email sent to ${user.email}.`,
      });
    } catch (err) {
      setPasswordStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send reset email.',
      });
    }
  }

  async function handleLogout() {
    await signOut();
    navigate('/');
  }

  async function executeDeleteAccount() {
    setDeleteError(null);

    if (deleteConfirmText.trim() !== 'DELETE') {
      setDeleteError('Type DELETE in all caps to confirm permanent account deletion.');
      return;
    }

    setDeletingAccount(true);
    try {
      await deleteAccount();
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Unable to delete account at this time.'
      );
    } finally {
      setDeletingAccount(false);
    }
  }

  function handleDeleteAccount(e: FormEvent) {
    e.preventDefault();
    if (deleteConfirmText.trim() !== 'DELETE') {
      setDeleteError('Type DELETE in all caps to confirm permanent account deletion.');
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Account Settings
      </p>
      <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground">
        Profile &amp; Security
      </h1>
      <p className="mt-1 text-sm text-muted">
        Manage your Supabase authentication credentials and private assessment records.
      </p>

      {/* Account Information */}
      <section className="mt-8 editorial-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background">
              <User className="h-5 w-5 text-foreground" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">
                Account Information
              </h2>
              <p className="text-xs text-muted">Authenticated via Supabase Auth</p>
            </div>
          </div>

          <button type="button" onClick={handleLogout} className="btn-outline px-4 py-2 text-xs">
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-muted">Full Name</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {profile?.full_name ||
                (user?.user_metadata?.full_name as string | undefined) ||
                '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted">Email Address</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">{user?.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted">Account Created</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {user?.created_at ? formatShortDate(user.created_at) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted">Recorded Sign-Ins</dt>
            <dd className="mt-1 font-score text-sm font-bold text-foreground tabular-nums">
              {profile ? profile.sign_in_count : '—'}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-muted">User ID</dt>
            <dd className="mt-1 font-mono text-xs text-muted">{user?.id || '—'}</dd>
          </div>
        </dl>
      </section>

      {/* Recent Sign-In & Sign-Up Activity */}
      <section className="mt-6 editorial-card p-6">
        <div className="flex items-center gap-2.5">
          <Clock className="h-4 w-4 text-primary" />
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">
              Sign-In &amp; Sign-Up Activity
            </h2>
            <p className="text-xs text-muted">
              Stored in your Supabase <code className="font-mono">profiles</code> and{' '}
              <code className="font-mono">auth_events</code> tables.
            </p>
          </div>
        </div>

        {activityTablesMissing ? (
          <div className="mt-4 rounded-lg border border-warning/30 bg-background p-3.5 text-xs text-muted">
            Run the SQL migration{' '}
            <code className="font-mono text-foreground">
              supabase/migrations/20261204000002_user_profiles_and_logs.sql
            </code>{' '}
            in your Supabase SQL Editor to enable <code className="font-mono">public.profiles</code>{' '}
            and <code className="font-mono">public.auth_events</code> logging.
          </div>
        ) : authEvents.length === 0 ? (
          <p className="mt-4 text-xs text-muted">No sign-in activity recorded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
            {authEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      ev.event_type === 'signup'
                        ? 'bg-primary-soft text-primary'
                        : 'bg-success-soft text-success'
                    }`}
                  >
                    {ev.event_type}
                  </span>
                  <span className="font-medium text-foreground">{ev.email}</span>
                </div>
                <span className="text-muted">
                  {new Date(ev.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Password Update / Reset */}
      <section className="mt-6 editorial-card p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">Password Management</h2>
            <p className="text-xs text-muted">
              Update your password directly or request a password reset email.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSendResetEmail}
            className="text-xs font-semibold text-primary hover:underline self-start sm:self-auto"
          >
            Email reset link instead
          </button>
        </div>

        <form onSubmit={handlePasswordUpdate} className="mt-5 space-y-4">
          {passwordStatus && (
            <div
              role="alert"
              className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-sm ${
                passwordStatus.type === 'success'
                  ? 'border-success/30 bg-success-soft text-success'
                  : 'border-danger/30 bg-danger-soft text-danger'
              }`}
            >
              {passwordStatus.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{passwordStatus.message}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-password" className="block text-xs font-semibold text-foreground">
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-xs font-semibold text-foreground"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-new-password"
                type="password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          <button type="submit" disabled={updatingPassword} className="btn-charcoal">
            {updatingPassword ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </section>

      {/* Account Deletion */}
      <section className="mt-6 rounded-xl border border-danger/40 bg-surface p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div className="flex-1">
            <h2 className="font-heading text-lg font-bold text-danger">Delete Account</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Permanently deletes your InternShield AI account along with all saved offers and
              analyses via cascading foreign-key deletion. This action cannot be undone.
            </p>

            <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3">
              {deleteError && (
                <div
                  role="alert"
                  className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-xs text-danger"
                >
                  {deleteError}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder='Type "DELETE" to confirm'
                  className="input-field sm:max-w-xs"
                  aria-label="Type DELETE to confirm account deletion"
                />
                <HoldButton
                  size="md"
                  radius={8}
                  backgroundColor="#18181B"
                  fillColor="#E11D48"
                  textColor="#FFFFFF"
                  fillTextColor="#FFFFFF"
                  holdTime={1800}
                  releaseTime={200}
                  wave
                  waveAmplitude={6}
                  glow
                  resetAfter={1200}
                  disabled={deletingAccount || deleteConfirmText.trim() !== 'DELETE'}
                  icon={<Trash2 className="h-4 w-4" />}
                  doneLabel={deletingAccount ? 'Deleting...' : 'Deleting Account'}
                  className="text-sm font-semibold"
                  onHold={() => void executeDeleteAccount()}
                >
                  Hold to Delete Account
                </HoldButton>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

