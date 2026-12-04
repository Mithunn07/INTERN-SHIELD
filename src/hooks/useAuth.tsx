import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  supabase,
  supabaseConfig,
} from '@/lib/supabase';
import { syncUserProfileAndLogEvent } from '@/services/userActivityService';
import type { AnalysisResult } from '@/types/assessment';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  pendingResult: AnalysisResult | null;
  setPendingResult: (result: AnalysisResult | null) => void;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const PENDING_RESULT_SESSION_KEY = 'internshield_pending_result';

function readSessionPendingResult(): AnalysisResult | null {
  try {
    const raw = sessionStorage.getItem(PENDING_RESULT_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AnalysisResult) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [pendingResult, setPendingResultState] = useState<AnalysisResult | null>(() =>
    readSessionPendingResult()
  );

  function setPendingResult(result: AnalysisResult | null) {
    setPendingResultState(result);
    try {
      if (result) {
        sessionStorage.setItem(PENDING_RESULT_SESSION_KEY, JSON.stringify(result));
      } else {
        sessionStorage.removeItem(PENDING_RESULT_SESSION_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
      if (event === 'SIGNED_IN' && nextSession?.user) {
        void syncUserProfileAndLogEvent(
          nextSession.user,
          'login',
          nextSession.access_token
        );
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signUp(email: string, password: string, fullName?: string) {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: fullName ? { full_name: fullName } : undefined,
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) throw new Error(error.message);
    if (data.user && data.session) {
      await syncUserProfileAndLogEvent(data.user, 'signup', data.session.access_token);
    }
    return {
      needsConfirmation: Boolean(data.user && !data.session),
    };
  }

  async function signIn(email: string, password: string) {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    if (data.user && data.session) {
      await syncUserProfileAndLogEvent(data.user, 'login', data.session.access_token);
    }
  }

  async function signOut() {
    const client = getSupabaseClient();
    const { error } = await client.auth.signOut();
    if (error) throw new Error(error.message);
  }

  async function sendPasswordReset(email: string) {
    const client = getSupabaseClient();
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/settings`,
    });
    if (error) throw new Error(error.message);
  }

  async function updatePassword(newPassword: string) {
    const client = getSupabaseClient();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  }

  async function deleteAccount() {
    const client = getSupabaseClient();
    const {
      data: { session: activeSession },
    } = await client.auth.getSession();

    if (!activeSession) {
      throw new Error('You must be signed in to delete your account.');
    }

    const endpoint = `${supabaseConfig.url.replace(/\/$/, '')}/functions/v1/delete-account`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseConfig.anonKey,
        Authorization: `Bearer ${activeSession.access_token}`,
      },
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(
        (payload && typeof payload === 'object' && 'error' in payload
          ? String((payload as { error: unknown }).error)
          : null) || 'Could not delete account. Ensure the delete-account Edge Function is deployed.'
      );
    }

    await client.auth.signOut();
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isConfigured: isSupabaseConfigured,
        pendingResult,
        setPendingResult,
        signUp,
        signIn,
        signOut,
        sendPasswordReset,
        updatePassword,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

