-- InternShield AI Database Migration
-- Tables: public.offers, public.analyses
-- Enforces strict Row Level Security (RLS), foreign keys, and cascading deletes.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Offers table
CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('text', 'pdf', 'screenshot')),
  company_name TEXT,
  role_title TEXT,
  redacted_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Analyses table
CREATE TABLE IF NOT EXISTS public.analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  assessment_status TEXT NOT NULL DEFAULT 'completed' CHECK (assessment_status IN ('completed', 'inconclusive')),
  risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('Low Observed Risk', 'Elevated Risk', 'High Risk', 'Inconclusive')),
  summary TEXT NOT NULL DEFAULT '',
  flags JSONB NOT NULL DEFAULT '[]'::jsonb,
  positive_observations JSONB NOT NULL DEFAULT '[]'::jsonb,
  critical_warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Indexes for fast user history, filtering, and joins
CREATE INDEX IF NOT EXISTS idx_offers_user_created_at
  ON public.offers (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analyses_offer_id
  ON public.analyses (offer_id);

CREATE INDEX IF NOT EXISTS idx_analyses_risk_level
  ON public.analyses (risk_level);

CREATE INDEX IF NOT EXISTS idx_analyses_created_at
  ON public.analyses (created_at DESC);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for public.offers (Owner-only)
DROP POLICY IF EXISTS "offers_select_own" ON public.offers;
CREATE POLICY "offers_select_own"
  ON public.offers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "offers_insert_own" ON public.offers;
CREATE POLICY "offers_insert_own"
  ON public.offers
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "offers_delete_own" ON public.offers;
CREATE POLICY "offers_delete_own"
  ON public.offers
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 6. RLS Policies for public.analyses (Owner-only via parent offer ownership)
DROP POLICY IF EXISTS "analyses_select_own" ON public.analyses;
CREATE POLICY "analyses_select_own"
  ON public.analyses
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.offers
      WHERE offers.id = analyses.offer_id
        AND offers.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "analyses_insert_own" ON public.analyses;
CREATE POLICY "analyses_insert_own"
  ON public.analyses
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.offers
      WHERE offers.id = analyses.offer_id
        AND offers.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "analyses_delete_own" ON public.analyses;
CREATE POLICY "analyses_delete_own"
  ON public.analyses
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.offers
      WHERE offers.id = analyses.offer_id
        AND offers.user_id = auth.uid()
    )
  );

