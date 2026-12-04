import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FileText,
  Lock,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AssessmentHoloPass } from '@/components/AssessmentHoloPass';
import { HoloSurface } from '@/components/HoloCard/HoloSurface';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Submit your offer',
    description:
      'Paste an email, WhatsApp, or Telegram message, upload a PDF offer letter, or upload a screenshot for OCR.',
  },
  {
    step: '02',
    title: 'Review extracted text',
    description:
      'Inspect and edit extracted text before sending it. Sensitive phone numbers and financial IDs are redacted automatically.',
  },
  {
    step: '03',
    title: 'Analyse suspicious indicators',
    description:
      'Our secure backend evaluates seven specific fraud-risk indicators and verifies every supporting excerpt against your text.',
  },
  {
    step: '04',
    title: 'Understand your risk report',
    description:
      'Receive a deterministic score out of 100, evidence highlights, critical warnings, and practical independent verification steps.',
  },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: 'AI-powered analysis',
    description:
      'Contextual language inspection powered by Gemini inside secure server-side Edge Functions, isolated from untrusted offer instructions.',
  },
  {
    icon: ScanLine,
    title: 'PDF and screenshot scanning',
    description:
      'Extract text directly from PDF offer letters with PDF.js or run browser-based OCR on screenshots with Tesseract.js.',
  },
  {
    icon: FileSearch,
    title: 'Evidence-based warnings',
    description:
      'Every flagged warning sign must cite an exact excerpt verified against your submitted offer—never fabricated claims.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent risk scoring',
    description:
      'Deterministic backend weights evaluate upfront fees, OTP/banking requests, implausible stipends, urgency tactics, and more.',
  },
  {
    icon: CheckCircle2,
    title: 'Independent verification guidance',
    description:
      'Actionable checklists showing how to cross-check corporate domains, hiring managers, and official career portals.',
  },
  {
    icon: Lock,
    title: 'Private assessment history',
    description:
      'Optionally save redacted assessments to your personal account protected by PostgreSQL Row Level Security.',
  },
];

export function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden border-b border-border bg-background bg-editorial-grid"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left column: Editorial copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                Internship Offer Risk Assessment
              </div>

              <h1 className="mt-6 font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]">
                Before You Accept That Internship, Check It.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Not every internship offer is what it seems. Analyse suspicious offers, uncover
                warning signs and make informed decisions with InternShield AI.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <CoralSpecularButton to="/analyze" size="md">
                  Analyze an Offer
                  <ArrowRight className="h-4 w-4" />
                </CoralSpecularButton>
                <a href="#how-it-works" className="btn-outline px-6 py-3.5 text-base">
                  How It Works
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-6 text-xs text-muted">
                <span>No account required to run a check</span>
                <span aria-hidden="true">•</span>
                <span>Evidence-verified indicators</span>
                <span aria-hidden="true">•</span>
                <span>PDF, screenshot &amp; text support</span>
              </div>
            </div>

            {/* Right column: Realistic sample product preview with HoloSurface effect */}
            <div className="lg:col-span-6">
              <HoloSurface
                preset="shards"
                intensity={0.65}
                edgeSparkle={0.65}
                frame={2}
                glare={0.45}
                tiltMax={9}
                hoverScale={1.02}
                radius={12}
                idle
              >
                <div className="editorial-card-strong p-5 sm:p-6">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Sample Risk Report Preview
                    </p>
                    <p className="mt-0.5 font-heading text-base font-bold text-foreground">
                      Remote Software Intern — WhatsApp Outreach
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-danger/25 bg-danger-soft px-2.5 py-1 text-xs font-semibold text-danger">
                    <span className="h-1.5 w-1.5 rounded-full bg-danger" />
                    High Risk
                  </span>
                </div>

                {/* Score summary bar */}
                <div className="mt-4 grid grid-cols-12 items-center gap-4 rounded-lg border border-border bg-background p-4">
                  <div className="col-span-4 border-r border-border pr-3">
                    <span className="block text-[11px] font-medium text-muted">Heuristic Score</span>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="font-score text-3xl font-extrabold text-foreground tabular-nums">
                        60
                      </span>
                      <span className="text-xs font-medium text-muted">/ 100</span>
                    </div>
                  </div>
                  <div className="col-span-8 text-xs leading-relaxed text-muted">
                    Detected <strong className="text-foreground">4 validated indicators</strong>{' '}
                    including a critical upfront fee request. Verify independently before taking
                    action.
                  </div>
                </div>

                {/* Critical Banner Preview */}
                <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-xs">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                  <div>
                    <p className="font-semibold text-danger">
                      Critical Warning: Upfront Payment Detected (+25 pts)
                    </p>
                    <p className="mt-0.5 text-foreground/85">
                      Legitimate internships rarely ask candidates to pay onboarding or registration
                      deposits.
                    </p>
                  </div>
                </div>

                {/* Sample Indicator Rows & Evidence Excerpt */}
                <div className="mt-4 space-y-2.5">
                  <div className="rounded-lg border border-border bg-surface p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        Upfront fee request
                      </span>
                      <span className="font-score text-xs font-bold text-danger tabular-nums">
                        +25 pts
                      </span>
                    </div>
                    <blockquote className="mt-2 rounded border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                      &ldquo;...pay a refundable INR 1,499 training &amp; portal activation fee
                      today...&rdquo;
                    </blockquote>
                  </div>

                  <div className="rounded-lg border border-border bg-surface p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        Implausible stipend &amp; No assessment
                      </span>
                      <span className="font-score text-xs font-bold text-warning tabular-nums">
                        +25 pts
                      </span>
                    </div>
                    <blockquote className="mt-2 rounded border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                      &ldquo;...selected directly without interview for Rs 65,000/month
                      stipend...&rdquo;
                    </blockquote>
                  </div>

                  <div className="rounded-lg border border-border bg-surface p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        Personal webmail domain
                      </span>
                      <span className="font-score text-xs font-bold text-foreground tabular-nums">
                        +10 pts
                      </span>
                    </div>
                    <blockquote className="mt-2 rounded border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                      &ldquo;Reply to [redacted-email]@gmail.com within 3 hours&rdquo;
                    </blockquote>
                  </div>
                </div>
              </div>
              </HoloSurface>
            </div>
          </div>
        </div>
      </section>

      {/* Section A: How It Works */}
      <section id="how-it-works" className="border-b border-border bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              How It Works
            </p>
            <h2 className="mt-2 font-heading text-3xl font-extrabold text-foreground sm:text-4xl">
              From suspicious message to clear risk report in four steps.
            </h2>
            <p className="mt-3 text-base text-muted">
              Review every word before analysis and see exact text evidence behind every score.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-xl border border-border bg-background p-6"
              >
                <div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-foreground bg-surface font-score text-xs font-bold text-foreground">
                    {item.step}
                  </span>
                  <h3 className="mt-5 font-heading text-lg font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section B: Features */}
      <section id="features" className="border-b border-border bg-background py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Core Capabilities
            </p>
            <h2 className="mt-2 font-heading text-3xl font-extrabold text-foreground sm:text-4xl">
              Built for transparency, privacy, and practical verification.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="editorial-card p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-bold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section C & D: Why InternShield AI & Trust and Transparency */}
      <section id="about" className="border-b border-border bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-xl border border-border bg-background p-8">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  <FileText className="h-4 w-4" />
                  Why InternShield AI?
                </div>
                <h2 className="mt-3 font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
                  Stop registration-fee and credential scams before damage happens.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
                  Students regularly receive unsolicited internship offers on WhatsApp, Telegram,
                  email, and job boards. Fraudulent recruiters exploit excitement around
                  early-career opportunities by demanding training deposits, asking for OTPs or
                  banking credentials, or impersonating respected technology companies.
                </p>
              </div>

              <div className="rounded-xl border border-foreground bg-surface p-8">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground">
                  <ShieldCheck className="h-4 w-4 text-success" />
                  Trust &amp; Transparency
                </div>
                <h2 className="mt-3 font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
                  A heuristic risk indicator—never a guarantee of legitimacy.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
                  AI and rule-based text analysis have inherent limitations. A low observed risk
                  score only means fewer predefined warning signs appeared in the text you
                  submitted—it never verifies an employer’s legal existence or authenticity.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-foreground">
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>Deterministic scoring weights are computed strictly on our backend.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>Every flagged indicator requires verified excerpt evidence.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>Raw PDF and screenshot files are never stored on our servers.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Interactive HoloCard Assessment Pass */}
            <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-background p-8 lg:col-span-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-primary">
                Interactive Security Pass
              </p>
              <AssessmentHoloPass
                title="Remote Software Intern — WhatsApp Offer"
                subtitle="Sample Risk Inspection Summary"
                score={60}
                riskLevel="High Risk"
                flagCount={4}
                highlights={[
                  'Upfront registration & portal activation fee (+25 pts)',
                  'Implausible stipend & no interview (+25 pts)',
                  'Personal webmail outreach domain (+10 pts)',
                ]}
                sourceLabel="Sample Pass"
                width={310}
                preset="glitter"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section E: Final CTA */}
      <section className="bg-background py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-extrabold text-foreground sm:text-4xl">
            Received an internship offer today? Run a quick check first.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted">
            Paste the message or upload the offer letter to inspect warning signs and get
            independent verification steps in seconds.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <CoralSpecularButton to="/analyze" size="md">
              Analyze an Offer
              <ArrowRight className="h-4 w-4" />
            </CoralSpecularButton>
            <Link to="/signup" className="btn-outline px-7 py-3.5 text-base">
              Create Free Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

