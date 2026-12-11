import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  HelpCircle,
  Mail,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { CompanyIntelligence, DomainConsistencyStatus } from '@/types/assessment';

interface CompanyIntelligenceCardProps {
  intelligence: CompanyIntelligence;
}

const CONSISTENCY_META: Record<
  DomainConsistencyStatus,
  { label: string; badgeClass: string; icon: typeof CheckCircle2 }
> = {
  consistent: {
    label: 'Domain Consistent',
    badgeClass: 'border-success/30 bg-success-soft text-success',
    icon: CheckCircle2,
  },
  personal_webmail: {
    label: 'Personal Webmail Used',
    badgeClass: 'border-warning/30 bg-warning-soft text-warning',
    icon: AlertTriangle,
  },
  domain_mismatch: {
    label: 'Domain Mismatch Detected',
    badgeClass: 'border-danger/30 bg-danger-soft text-danger',
    icon: AlertTriangle,
  },
  insufficient_data: {
    label: 'Needs Independent Check',
    badgeClass: 'border-border bg-background text-muted',
    icon: HelpCircle,
  },
};

const EMAIL_TYPE_LABELS: Record<CompanyIntelligence['email_domain_type'], string> = {
  corporate: 'Corporate / Custom Domain',
  free_webmail: 'Free Personal Webmail',
  disposable: 'Disposable Email Domain',
  unknown: 'Not Detected',
};

export function CompanyIntelligenceCard({ intelligence }: CompanyIntelligenceCardProps) {
  const consistency = CONSISTENCY_META[intelligence.domain_consistency];
  const ConsistencyIcon = consistency.icon;

  const companySearchQuery = intelligence.company_name
    ? encodeURIComponent(`"${intelligence.company_name}" official website careers`)
    : null;
  const linkedinSearchQuery = intelligence.company_name
    ? encodeURIComponent(`site:linkedin.com/company "${intelligence.company_name}"`)
    : null;

  return (
    <section className="mt-8 editorial-card p-6 sm:p-8" aria-labelledby="company-intel-heading">
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Company Verification Intelligence
          </p>
          <h2 id="company-intel-heading" className="mt-1 font-heading text-xl font-bold text-foreground">
            Employer Identity &amp; Domain Consistency
          </h2>
          <p className="mt-1 text-xs text-muted">
            Separates deterministic domain &amp; text checks from unverified employer claims.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 self-start rounded-lg border px-3 py-1.5 text-xs font-semibold ${consistency.badgeClass}`}
        >
          <ConsistencyIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {consistency.label}
        </span>
      </div>

      {/* Extracted Identity Grid */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-background p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
            Extracted Company
          </div>
          <p className="mt-2 font-heading text-sm font-bold text-foreground">
            {intelligence.company_name || 'Not identified'}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-background p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
            Company Website
          </div>
          {intelligence.company_website ? (
            <div className="mt-2 flex items-center gap-1.5">
              <a
                href={intelligence.company_website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1 truncate font-mono text-xs font-semibold text-foreground underline decoration-border underline-offset-2 hover:text-primary"
              >
                <span className="truncate">{intelligence.website_domain || intelligence.company_website}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          ) : (
            <p className="mt-2 text-xs font-medium text-muted">No official URL stated in offer</p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-background p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
            Recruiter Email Domain
          </div>
          <p className="mt-2 font-mono text-xs font-bold text-foreground">
            {intelligence.recruiter_email_domain
              ? `@${intelligence.recruiter_email_domain}`
              : 'Not detected'}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {EMAIL_TYPE_LABELS[intelligence.email_domain_type]}
          </p>
        </div>
      </div>

      {/* Consistency Summary */}
      <div className="mt-4 rounded-lg border border-border bg-surface px-4 py-3 text-xs leading-relaxed text-foreground">
        <strong className="font-semibold">Consistency Assessment:</strong>{' '}
        <span className="text-muted">{intelligence.consistency_summary}</span>
      </div>

      {/* Verifiable Evidence vs Unverified Details */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-success/25 bg-success-soft/60 p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
            <h3 className="font-heading text-sm font-bold text-foreground">
              Independently Verifiable Evidence
            </h3>
          </div>
          <p className="mt-1 text-[11px] text-muted">
            Factual signals observed directly from domain rules, text structure, or public DNS checks.
          </p>

          {intelligence.verifiable_evidence.length === 0 ? (
            <p className="mt-3 text-xs text-muted">
              No verifiable domain or website identifiers were extracted from this submission.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {intelligence.verifiable_evidence.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-foreground">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-border bg-background p-5">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-warning" aria-hidden="true" />
            <h3 className="font-heading text-sm font-bold text-foreground">
              Unverified Details (Requires Action)
            </h3>
          </div>
          <p className="mt-1 text-[11px] text-muted">
            Claims that cannot be confirmed from the offer document alone.
          </p>

          <ul className="mt-3 space-y-2">
            {intelligence.unverified_details.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {companySearchQuery && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
              <a
                href={`https://www.google.com/search?q=${companySearchQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <Search className="h-3 w-3" aria-hidden="true" />
                Verify Official Site
              </a>
              {linkedinSearchQuery && (
                <a
                  href={`https://www.google.com/search?q=${linkedinSearchQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  Check LinkedIn Company
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
