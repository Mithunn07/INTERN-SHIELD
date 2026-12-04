import type { User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export interface UserProfileRecord {
  id: string;
  email: string;
  full_name: string | null;
  last_sign_in_at: string | null;
  sign_in_count: number;
  created_at: string;
  updated_at: string;
}

export interface AuthEventRecord {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  event_type: 'signup' | 'login';
  user_agent: string | null;
  created_at: string;
}

const LOGGED_EVENT_PREFIX = 'internshield_auth_logged_';

function getDisplayFullName(user: User): string | null {
  const raw = user.user_metadata?.full_name;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

/**
 * Syncs the signed-in user's details into public.profiles and records a login/signup
 * row in public.auth_events. Never blocks authentication if the optional migration
 * tables have not yet been created in Supabase.
 */
export async function syncUserProfileAndLogEvent(
  user: User,
  eventType: 'signup' | 'login',
  sessionMarker?: string
): Promise<void> {
  if (!isSupabaseConfigured || !user?.id || !user.email) return;

  const dedupeKey = sessionMarker
    ? `${LOGGED_EVENT_PREFIX}${user.id}_${eventType}_${sessionMarker.slice(-16)}`
    : null;

  if (dedupeKey) {
    try {
      if (sessionStorage.getItem(dedupeKey)) return;
    } catch {
      // ignore storage errors
    }
  }

  try {
    const client = getSupabaseClient();
    const fullName = getDisplayFullName(user);
    const nowIso = new Date().toISOString();

    const { data: existingProfile, error: selectErr } = await client
      .from('profiles')
      .select('sign_in_count')
      .eq('id', user.id)
      .maybeSingle();

    if (!selectErr) {
      const nextCount = (existingProfile?.sign_in_count ?? 0) + 1;
      await client.from('profiles').upsert(
        {
          id: user.id,
          email: user.email,
          full_name: fullName,
          last_sign_in_at: nowIso,
          sign_in_count: nextCount,
          updated_at: nowIso,
        },
        { onConflict: 'id' }
      );
    }

    const userAgent =
      typeof navigator !== 'undefined' && navigator.userAgent
        ? navigator.userAgent.slice(0, 240)
        : null;

    await client.from('auth_events').insert({
      user_id: user.id,
      email: user.email,
      full_name: fullName,
      event_type: eventType,
      user_agent: userAgent,
    });

    if (dedupeKey) {
      try {
        sessionStorage.setItem(dedupeKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  } catch {
    // Non-fatal so missing optional migration never blocks user login
  }
}

export async function fetchUserProfileAndEvents(): Promise<{
  profile: UserProfileRecord | null;
  events: AuthEventRecord[];
  tablesMissing: boolean;
}> {
  if (!isSupabaseConfigured) {
    return { profile: null, events: [], tablesMissing: false };
  }

  const client = getSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (!user) {
    return { profile: null, events: [], tablesMissing: false };
  }

  const [profileRes, eventsRes] = await Promise.all([
    client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    client
      .from('auth_events')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  const missingProfile =
    profileRes.error &&
    /404|PGRST205|does not exist|schema cache/i.test(profileRes.error.message);
  const missingEvents =
    eventsRes.error &&
    /404|PGRST205|does not exist|schema cache/i.test(eventsRes.error.message);

  if (missingProfile || missingEvents) {
    return { profile: null, events: [], tablesMissing: true };
  }

  return {
    profile: (profileRes.data as UserProfileRecord | null) ?? null,
    events: ((eventsRes.data ?? []) as AuthEventRecord[]) || [],
    tablesMissing: false,
  };
}

