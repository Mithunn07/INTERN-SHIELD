-- InternShield AI Comprehensive Verification Platform Migration
-- Extends public.offers and public.analyses for:
--   1. Company Verification Intelligence
--   2. Offer Comparison Metadata
--   3. Explainable AI Sentence Highlights
--   4. Internship Application Tracker (stages, dates, notes, owner UPDATE RLS)
--   5. Scam Awareness Centre quiz progress

-- 1. Extend public.offers with company verification & application tracking fields
ALTER TABLE public.offers
  ADD COLUMN IF NOT EXISTS company_website TEXT,
  ADD COLUMN IF NOT EXISTS recruiter_email_domain TEXT,
  ADD COLUMN IF NOT EXISTS application_stage TEXT NOT NULL DEFAULT 'Saved',
  ADD COLUMN IF NOT EXISTS application_date DATE,
  ADD COLUMN IF NOT EXISTS application_notes TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'offers_application_stage_check'
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT offers_application_stage_check
      CHECK (application_stage IN ('Saved', 'Applied', 'Interview', 'Selected', 'Rejected'));
  END IF;
END $$;

-- Allow authenticated owners to update their own offer tracking metadata
DROP POLICY IF EXISTS "offers_update_own" ON public.offers;
CREATE POLICY "offers_update_own"
  ON public.offers
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_offers_user_stage
  ON public.offers (user_id, application_stage);

-- 2. Extend public.analyses with structured verification intelligence & explainability
ALTER TABLE public.analyses
  ADD COLUMN IF NOT EXISTS company_intelligence JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS offer_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS explainable_highlights JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 3. Scam Awareness quiz progress table (owner-only RLS)
CREATE TABLE IF NOT EXISTS public.scam_quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_id TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0),
  total_questions INTEGER NOT NULL CHECK (total_questions > 0),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scam_quiz_attempts_user
  ON public.scam_quiz_attempts (user_id, completed_at DESC);

ALTER TABLE public.scam_quiz_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "scam_quiz_attempts_select_own" ON public.scam_quiz_attempts;
CREATE POLICY "scam_quiz_attempts_select_own"
  ON public.scam_quiz_attempts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "scam_quiz_attempts_insert_own" ON public.scam_quiz_attempts;
CREATE POLICY "scam_quiz_attempts_insert_own"
  ON public.scam_quiz_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
