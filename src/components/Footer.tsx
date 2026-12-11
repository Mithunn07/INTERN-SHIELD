import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
              Your shield against fraudulent internship offers. InternShield AI helps students
              evaluate suspicious outreach using evidence-backed risk indicators and transparent
              scoring before sharing sensitive details or paying fees.
            </p>
          </div>

          <div>
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-foreground">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-muted">
              <li>
                <Link to="/analyze" className="hover:text-foreground">
                  Analyze an Offer
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-foreground">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link to="/tracker" className="hover:text-foreground">
                  Application Tracker
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-foreground">
                  Compare Offers
                </Link>
              </li>
              <li>
                <Link to="/awareness" className="hover:text-foreground">
                  Scam Awareness Centre
                </Link>
              </li>
              <li>
                <Link to="/history" className="hover:text-foreground">
                  Assessment History
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-foreground">
              Principles
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-muted">
              <li>
                <a href="/#how-it-works" className="hover:text-foreground">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#features" className="hover:text-foreground">
                  Capabilities
                </a>
              </li>
              <li>
                <a href="/#about" className="hover:text-foreground">
                  Trust &amp; Transparency
                </a>
              </li>
              <li>
                <Link to="/settings" className="hover:text-foreground">
                  Privacy &amp; Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted max-w-3xl">
            <strong>Disclaimer:</strong> InternShield AI is a risk-assessment and student-awareness
            tool. Assessments identify potential warning signs and do not confirm whether an
            employer or internship offer is genuine. Always verify independently.
          </p>
          <p className="text-xs text-muted shrink-0">
            &copy; {new Date().getFullYear()} InternShield AI
          </p>
        </div>
      </div>
    </footer>
  );
}

