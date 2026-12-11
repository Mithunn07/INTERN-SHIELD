import { useState, type AnchorHTMLAttributes, type CSSProperties } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  LogOut,
  User,
  LayoutDashboard,
  History,
  FileSearch,
  GitCompareArrows,
  ClipboardList,
  ShieldAlert,
  Settings,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';
import PillNav, { type PillNavItem } from '@/components/PillNav/PillNav';
import { useAuth } from '@/hooks/useAuth';

function RouterLinkAdapter({
  href,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href?: string }) {
  if (!href) {
    return <a {...rest}>{children}</a>;
  }
  if (href.startsWith('#') || href.startsWith('/#')) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} {...rest}>
      {children}
    </Link>
  );
}

export function Navbar() {
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isLanding = location.pathname === '/';

  async function handleSignOut() {
    try {
      await signOut();
      setMobileOpen(false);
      navigate('/');
    } catch {
      // handled silently if auth unconfigured
    }
  }

  const desktopNavItems: PillNavItem[] = !user
    ? [
        { label: 'Login', href: '/login' },
        { label: 'Sign Up', href: '/signup' },
        { label: 'Scam Centre', href: '/awareness' },
      ]
    : isLanding
    ? [
        { label: 'Home', href: '#home' },
        { label: 'How It Works', href: '#how-it-works' },
        { label: 'Features', href: '#features' },
        { label: 'Scam Centre', href: '/awareness' },
      ]
    : [
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Tracker', href: '/tracker' },
        { label: 'Compare', href: '/compare' },
        { label: 'History', href: '/history' },
        { label: 'Scam Centre', href: '/awareness' },
      ];

  const activeHref = !user
    ? location.pathname === '/'
      ? '/login'
      : location.pathname
    : isLanding
    ? undefined
    : location.pathname.startsWith('/results/')
    ? '/history'
    : location.pathname === '/results' || location.pathname === '/analyze'
    ? '/dashboard'
    : location.pathname;

  const pillNavStyle = {
    '--pn-shadow': '0 4px 16px -10px rgba(24, 24, 27, 0.16)',
    '--pn-edge': 'rgba(24, 24, 27, 0.12)',
    '--pn-pill-shadow': '0 4px 12px -4px rgba(255, 90, 54, 0.45)',
  } as CSSProperties;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        {/* Desktop PillNav */}
        <div className="hidden md:flex md:items-center md:justify-center">
          <PillNav
            items={desktopNavItems}
            activeHref={activeHref}
            defaultActiveIndex={0}
            linkComponent={RouterLinkAdapter}
            theme="light"
            layout="split"
            surface="solid"
            barColor="#FFFFFF"
            textColor="#18181B"
            highlightColor="#FF5A36"
            highlightTextColor="#FFFFFF"
            itemStyle="plain"
            hoverEffect="glide"
            indicator="pill"
            size="sm"
            bounce={0.5}
            stretch={0.55}
            collapse="never"
            intro={false}
            ariaLabel="Primary navigation"
            style={pillNavStyle}
          />
        </div>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {isLanding && (
                <Link to="/dashboard" className="btn-outline py-2 px-4">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              )}
              <CoralSpecularButton to="/analyze" size="sm">
                Analyze Offer
              </CoralSpecularButton>
              <Link
                to="/settings"
                className={`inline-flex items-center justify-center rounded-lg border p-2 transition-colors ${
                  location.pathname === '/settings'
                    ? 'border-foreground bg-foreground text-white'
                    : 'border-border bg-surface text-muted hover:border-foreground hover:text-foreground'
                }`}
                title="Account Settings"
                aria-label="Account Settings"
              >
                <Settings className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-muted transition-colors hover:border-foreground hover:text-foreground"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
                <span className="sr-only lg:not-sr-only">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
              >
                Login
              </Link>
              <Link to="/signup" className="btn-coral py-2 px-4">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-border bg-surface p-2 text-foreground md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {user && isLanding && (
              <>
                <a
                  href="#home"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  Home
                </a>
                <a
                  href="#how-it-works"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-background hover:text-foreground"
                >
                  How It Works
                </a>
                <a
                  href="#features"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-background hover:text-foreground"
                >
                  Features
                </a>
                <a
                  href="#about"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-background hover:text-foreground"
                >
                  About
                </a>
              </>
            )}

            {user ? (
              <>
                <Link
                  to="/analyze"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  <FileSearch className="h-4 w-4 text-primary" />
                  Analyze Offer
                </Link>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <Link
                  to="/tracker"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  <ClipboardList className="h-4 w-4" />
                  Application Tracker
                </Link>
                <Link
                  to="/compare"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  <GitCompareArrows className="h-4 w-4" />
                  Compare Offers
                </Link>
                <Link
                  to="/history"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  <History className="h-4 w-4" />
                  Assessment History
                </Link>
                <Link
                  to="/awareness"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  <ShieldAlert className="h-4 w-4 text-primary" />
                  Scam Awareness Centre
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  <User className="h-4 w-4" />
                  Account Settings
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-1 flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-foreground"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/awareness"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-background"
                >
                  <ShieldAlert className="h-4 w-4 text-primary" />
                  Scam Awareness Centre
                </Link>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-outline text-center"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="btn-coral text-center"
                  >
                    Get Started
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
