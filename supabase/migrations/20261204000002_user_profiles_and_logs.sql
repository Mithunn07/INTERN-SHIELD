-- InternShield AI User Profiles & Auth Activity Migration
-- Stores registered user profiles and login/signup activity in the public schema
-- with strict owner-only Row Level Security (RLS) and automatic signup triggers.

-- 1. Public user profiles table (mirrors auth.users safely for dashboard & admin inspection)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  last_sign_in_at TIMESTAMPTZ,
  sign_in_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Auth events table (records each signup & login event)
CREATE TABLE IF NOT EXISTS public.auth_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN ('signup', 'login')),
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_email
  ON public.profiles (email);

CREATE INDEX IF NOT EXISTS idx_auth_events_user_created
  ON public.auth_events (user_id, created_at DESC);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_events ENABLE ROW LEVEL SECURITY;

-- 5. Owner-only RLS policies for public.profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 6. Owner-only RLS policies for public.auth_events
DROP POLICY IF EXISTS "auth_events_select_own" ON public.auth_events;
CREATE POLICY "auth_events_select_own"
  ON public.auth_events
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "auth_events_insert_own" ON public.auth_events;
CREATE POLICY "auth_events_insert_own"
  ON public.auth_events
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 7. Trigger function to automatically create a profile & signup log on every new auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
BEGIN
  v_full_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '');

  INSERT INTO public.profiles (id, email, full_name, last_sign_in_at, sign_in_count, created_at, updated_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    v_full_name,
    NEW.last_sign_in_at,
    CASE WHEN NEW.last_sign_in_at IS NOT NULL THEN 1 ELSE 0 END,
    COALESCE(NEW.created_at, now()),
    now()
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    updated_at = now();

  INSERT INTO public.auth_events (user_id, email, full_name, event_type, created_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    v_full_name,
    'signup',
    COALESCE(NEW.created_at, now())
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 8. Backfill any existing users already in auth.users
INSERT INTO public.profiles (id, email, full_name, last_sign_in_at, sign_in_count, created_at, updated_at)
SELECT
  id,
  COALESCE(email, ''),
  NULLIF(TRIM(COALESCE(raw_user_meta_data ->> 'full_name', '')), ''),
  last_sign_in_at,
  CASE WHEN last_sign_in_at IS NOT NULL THEN 1 ELSE 0 END,
  created_at,
  now()
FROM auth.users
ON CONFLICT (id) DO NOTHING;

