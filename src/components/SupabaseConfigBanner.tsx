import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase';

export function SupabaseConfigBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div
      role="status"
      className="border-b border-warning/30 bg-surface px-4 py-3 text-xs text-foreground sm:px-6"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 sm:items-center">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning sm:mt-0" />
          <span>
            <strong>Supabase not configured:</strong> Set{' '}
            <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px] border border-border">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px] border border-border">
              VITE_SUPABASE_ANON_KEY
            </code>{' '}
            in <code className="font-mono text-[11px]">.env</code> and deploy Edge Functions to
            enable authentication, AI analysis, and saved history.
          </span>
        </div>
      </div>
    </div>
  );
}

