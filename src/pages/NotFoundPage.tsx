import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <span className="font-score text-6xl font-extrabold text-primary tabular-nums">404</span>
      <h1 className="mt-3 font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-muted">
        The page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-outline">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <Link to="/analyze" className="btn-coral">
          Analyze an Offer
        </Link>
      </div>
    </div>
  );
}

