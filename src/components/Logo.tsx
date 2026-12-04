import { Link } from 'react-router-dom';

interface LogoProps {
  to?: string;
  compact?: boolean;
}

export function Logo({ to = '/', compact = false }: LogoProps) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
    >
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-foreground/20 bg-[#050A18]">
        <img
          src="/logo.jpg"
          alt="InternShield AI logo"
          className="h-full w-full object-cover object-center scale-[1.22]"
          draggable={false}
        />
      </span>
      {!compact && (
        <span className="font-heading text-lg font-extrabold tracking-tight text-foreground">
          InternShield <span className="text-primary">AI</span>
        </span>
      )}
    </Link>
  );
}
