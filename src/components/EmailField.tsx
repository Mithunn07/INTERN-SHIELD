import { useEffect, useId, useState, type RefObject } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { validateEmailAddress } from '@/utils/emailValidation';

interface EmailFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  submitted?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  placeholder?: string;
  disabled?: boolean;
}

export function EmailField({
  id,
  value,
  onChange,
  submitted = false,
  inputRef,
  placeholder = 'you@university.edu',
  disabled = false,
}: EmailFieldProps) {
  const [touched, setTouched] = useState(false);
  const hintId = useId();
  const errorId = useId();
  const warningId = useId();

  const validation = validateEmailAddress(value);
  const hasInteracted = touched || submitted;
  const showError = hasInteracted && !validation.valid;
  const showSuggestion = hasInteracted && validation.valid && Boolean(validation.suggestion);
  const showSuccess = hasInteracted && validation.valid && !validation.suggestion;

  useEffect(() => {
    const el = inputRef?.current;
    if (!el) return;
    el.setCustomValidity(validation.valid ? '' : validation.error || 'Invalid email address.');
  }, [inputRef, validation.valid, validation.error]);

  const describedBy = [
    hintId,
    showError ? errorId : null,
    showSuggestion ? warningId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-semibold text-foreground">
          Email Address
        </label>
        <span id={hintId} className="text-[11px] text-muted">
          Format: you@university.edu
        </span>
      </div>

      <div className="relative mt-1.5">
        <input
          ref={inputRef}
          id={id}
          name="email"
          type="email"
          required
          disabled={disabled}
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="email"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setTouched(true)}
          aria-invalid={showError ? 'true' : 'false'}
          aria-describedby={describedBy || undefined}
          placeholder={placeholder}
          className={`input-field pr-9 ${
            showError
              ? 'border-danger bg-danger-soft focus:border-danger focus:ring-danger'
              : showSuggestion
              ? 'border-warning bg-warning-soft focus:border-warning focus:ring-warning'
              : showSuccess
              ? 'border-success focus:border-success focus:ring-success'
              : ''
          }`}
        />

        {showError && (
          <AlertTriangle
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-danger"
          />
        )}
        {showSuccess && (
          <CheckCircle2
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-success"
          />
        )}
      </div>

      {showError && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 rounded-md border border-danger/25 bg-danger-soft px-2.5 py-1.5 text-xs font-medium text-danger"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Warning: {validation.error}</span>
        </p>
      )}

      {showSuggestion && validation.suggestion && (
        <div
          id={warningId}
          role="status"
          className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-warning/30 bg-warning-soft px-2.5 py-1.5 text-xs text-warning"
        >
          <span className="flex items-center gap-1.5 font-medium">
            <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>
              Possible typo — did you mean <strong>{validation.suggestion}</strong>?
            </span>
          </span>
          <button
            type="button"
            onClick={() => onChange(validation.suggestion!)}
            className="rounded border border-warning/40 bg-surface px-2 py-0.5 text-[11px] font-semibold text-warning transition-colors hover:bg-warning/10"
          >
            Use suggestion
          </button>
        </div>
      )}
    </div>
  );
}
