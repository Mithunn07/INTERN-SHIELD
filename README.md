# InternShield AI

**Your shield against fraudulent internship offers.**

InternShield AI is a full-stack internship offer risk-assessment platform built with React, TypeScript, Tailwind CSS, Vite, Supabase (Auth, PostgreSQL, Row Level Security, Edge Functions), PDF.js, Tesseract.js, and the Google Gemini API.

> **Disclaimer:** InternShield AI is a risk-assessment and student-awareness tool. It identifies potential warning signs based on verified excerpts and deterministic scoring rules—it never guarantees that an internship offer or employer is genuine. Always verify independently.

---

## Architecture & Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons
- **Client-side Document Extraction:**
  - `pdfjs-dist` for browser-local PDF text extraction
  - `tesseract.js` for browser-local screenshot OCR
- **Backend & Database:**
  - **Supabase Auth:** Email/password registration, login, logout, password reset, session persistence
  - **Supabase PostgreSQL:** `public.offers` and `public.analyses` tables with foreign keys (`ON DELETE CASCADE`) and strict owner-only Row Level Security (RLS)
  - **Supabase Edge Functions:**
    - `analyze-offer`: Normalizes and redacts PII, defends against prompt injection, calls Google Gemini with a strict JSON response schema, validates indicator allowlist + verbatim evidence excerpts, deduplicates indicators, and computes deterministic backend risk scores (`0–100`)
    - `delete-account`: Authenticates the caller's JWT and deletes the user account + cascading records

---

## Design System Tokens

| Purpose | Colour | Hex |
|---|---|---|
| Main Background | Warm Ivory | `#FAF9F6` |
| Cards / Surfaces | Pure White | `#FFFFFF` |
| Primary Typography | Rich Charcoal | `#18181B` |
| Primary Accent | Signal Coral | `#FF5A36` |
| Positive Indicator | Verified Green | `#059669` |
| High Risk Indicator | High-Risk Crimson | `#E11D48` |

---

## Deterministic Risk Scoring

| Indicator ID | Indicator | Points |
|---|---|---:|
| `upfront_fee` | Upfront fee request | 25 |
| `otp_or_banking` | OTP or banking credential request | 25 |
| `implausible_stipend` | Implausible stipend | 15 |
| `no_assessment` | No assessment | 10 |
| `urgency_pressure` | Urgency or pressure | 10 |
| `personal_email` | Personal email | 10 |
| `vague_role` | Vague role | 5 |

- **Maximum score:** `100` (each indicator is counted at most once)
- **Risk categories:**
  - `0–29`: Low Observed Risk
  - `30–59`: Elevated Risk
  - `60–100`: High Risk
  - Insufficient input: Inconclusive

---

## Setup & Configuration

### 1. Install Frontend Dependencies

```bash
npm install
```

### 2. Local Zero-Key Testing vs. Production Credentials

InternShield AI runs cleanly locally without purchasing any API subscriptions:

| Capability | Local / Free-Tier Mode | Production Upgrade |
|---|---|---|
| PDF & Screenshot Extraction | Open-source `pdfjs-dist` & `tesseract.js` (100% browser-local) | Same |
| Offer Risk Analysis | Automatic **Local Heuristic Demo Mode** ([`demoAnalyzer.ts`](src/services/demoAnalyzer.ts)) + 3 sample offers when `analyze-offer` or `GEMINI_API_KEY` is unavailable | Live Google Gemini analysis via Supabase Edge Function (`GEMINI_API_KEY` secret) |
| Auth & Database | Supabase Free Tier (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`) | Same + RLS + Edge Functions |

#### Frontend Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Set your public Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
# Optional: force local demo mode even if Edge Functions exist
VITE_USE_DEMO_ANALYZER=false
```

> **Production API Keys Required Later (Server-Side Only):**
> - `GEMINI_API_KEY` (Google AI Studio / Gemini API) — stored **only** in Supabase Edge Function secrets for `analyze-offer`.
> - `SUPABASE_SERVICE_ROLE_KEY` — automatically injected by Supabase inside the `delete-account` Edge Function.
> - Never put `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in `.env` or frontend code.

### 3. Apply Database Migrations

Run the migration in `supabase/migrations/20261204000001_initial_schema.sql` using the Supabase CLI or Supabase Dashboard SQL Editor:

```bash
supabase link --project-ref your-project-ref
supabase db push
```

### 4. Configure Edge Function Secrets & Deploy Functions

Set `GEMINI_API_KEY` exclusively in Supabase Edge Function secrets:

```bash
supabase secrets set GEMINI_API_KEY=your_google_gemini_api_key
supabase functions deploy analyze-offer --no-verify-jwt
supabase functions deploy delete-account
```

> `analyze-offer` is deployed with `--no-verify-jwt` so unauthenticated guests can run one-off offer analyses while still validating user JWTs when signed in. Saving reports and viewing history always require authentication and pass RLS checks.

### 5. Run Locally & Verify

```bash
npm run dev
npm run test
npm run build
```

### 6. Deploy Frontend to Vercel

1. Push the repository to GitHub.
2. Import the project in Vercel (Framework Preset: **Vite**).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.
4. Deploy.

