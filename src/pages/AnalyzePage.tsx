import { useState, type ChangeEvent, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  FileText,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';
import { analyzeOffer, saveAssessmentToDatabase } from '@/services/analysisService';
import { DEMO_SAMPLE_OFFERS } from '@/services/demoAnalyzer';
import { extractTextFromPdf } from '@/utils/pdfExtractor';
import { extractTextFromScreenshot } from '@/utils/ocrExtractor';
import type { SourceType } from '@/types/assessment';

const MAX_TEXT_LENGTH = 20000;

const ANALYSIS_STAGES = [
  'Extracting information',
  'Identifying warning signs',
  'Validating supporting evidence',
  'Calculating risk score',
  'Preparing report',
];

const EXAMPLE_PLACEHOLDER = `Paste the complete internship offer email, WhatsApp/Telegram message, or letter here...

Example:
"Congratulations! You have been selected for a Remote Software Engineering Internship at..."`;

export function AnalyzePage() {
  const { user, setPendingResult, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<SourceType>('text');
  const [textContent, setTextContent] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const [extracting, setExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [extractionError, setExtractionError] = useState<string | null>(null);

  const [consentAccepted, setConsentAccepted] = useState(true);
  const [saveToDashboard, setSaveToDashboard] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  function switchTab(tab: SourceType) {
    if (analyzing || extracting) return;
    setActiveTab(tab);
    setExtractionError(null);
    setAnalysisError(null);
  }

  function handleClear() {
    setTextContent('');
    setSelectedFileName(null);
    setExtractionError(null);
    setAnalysisError(null);
    setExtractProgress(0);
  }

  async function processFile(file: File, mode: 'pdf' | 'screenshot') {
    setExtractionError(null);
    setAnalysisError(null);
    setSelectedFileName(file.name);
    setExtracting(true);
    setExtractProgress(0);

    try {
      const extracted =
        mode === 'pdf'
          ? await extractTextFromPdf(file, setExtractProgress)
          : await extractTextFromScreenshot(file, setExtractProgress);
      setTextContent(extracted.slice(0, MAX_TEXT_LENGTH));
    } catch (err) {
      setTextContent('');
      setExtractionError(
        err instanceof Error ? err.message : 'Failed to extract text from the uploaded file.'
      );
    } finally {
      setExtracting(false);
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>, mode: 'pdf' | 'screenshot') {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file, mode);
    }
    e.target.value = '';
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>, mode: 'pdf' | 'screenshot') {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file, mode);
    }
  }

  async function handleAnalyze() {
    setAnalysisError(null);
    if (!user) {
      navigate('/login', { replace: true, state: { from: '/analyze' } });
      return;
    }
    const trimmed = textContent.trim();

    if (!trimmed) {
      setAnalysisError('Please paste an internship offer or extract text from a file first.');
      return;
    }

    if (trimmed.length > MAX_TEXT_LENGTH) {
      setAnalysisError(`Text must be ${MAX_TEXT_LENGTH.toLocaleString()} characters or fewer.`);
      return;
    }

    if (!consentAccepted) {
      setAnalysisError('Please review and acknowledge the data consent notice before analyzing.');
      return;
    }

    setAnalyzing(true);
    setStageIndex(0);

    const stageTimer = window.setInterval(() => {
      setStageIndex((prev) => (prev < ANALYSIS_STAGES.length - 1 ? prev + 1 : prev));
    }, 850);

    try {
      const result = await analyzeOffer(trimmed, activeTab);
      window.clearInterval(stageTimer);
      setStageIndex(ANALYSIS_STAGES.length - 1);

      if (user && isConfigured && saveToDashboard) {
        try {
          const { offerId, analysisId } = await saveAssessmentToDatabase(result, user.id);
          setPendingResult({
            ...result,
            saved_offer_id: offerId,
            saved_analysis_id: analysisId,
          });
          navigate(`/results/${analysisId}`);
          return;
        } catch (saveErr) {
          setPendingResult(result);
          navigate('/results', {
            state: {
              saveError:
                saveErr instanceof Error
                  ? `Analysis completed, but saving to your Dashboard failed: ${saveErr.message}`
                  : 'Analysis completed, but saving to your Dashboard failed.',
            },
          });
          return;
        }
      }

      setPendingResult(result);
      navigate('/results');
    } catch (err) {
      window.clearInterval(stageTimer);
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Unable to complete analysis. Please verify backend configuration and try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  }

  const tabs: { id: SourceType; label: string; icon: typeof Type }[] = [
    { id: 'text', label: 'Paste Text', icon: Type },
    { id: 'pdf', label: 'Upload PDF', icon: FileText },
    { id: 'screenshot', label: 'Upload Screenshot', icon: ImageIcon },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Offer Analysis Workspace
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground sm:text-4xl">
          Analyze an Internship Offer
        </h1>
        <p className="mt-2 text-sm text-muted sm:text-base">
          Paste the offer text or extract text from a PDF or screenshot. Review the content before
          running the risk indicator check.
        </p>
      </div>

      {!isConfigured && (
        <div className="mb-6 rounded-xl border border-border bg-surface p-4 text-sm text-foreground">
          <p className="font-semibold text-foreground">Local Heuristic Demo Mode Active</p>
          <p className="mt-1 text-xs text-muted">
            PDF/OCR extraction and deterministic risk analysis work locally without paid API keys.
            Connect Supabase (<code className="font-mono">VITE_SUPABASE_URL</code>,{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>) and deploy{' '}
            <code className="font-mono">analyze-offer</code> with{' '}
            <code className="font-mono">GEMINI_API_KEY</code> for live AI analysis and saved
            history.
          </p>
        </div>
      )}

      {/* Main White Workspace Card */}
      <div className="editorial-card overflow-hidden">
        {/* Input Method Tabs */}
        <div className="grid grid-cols-3 border-b border-border bg-background/50">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                disabled={analyzing || extracting}
                className={`relative flex items-center justify-center gap-2 px-3 py-4 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? 'bg-surface text-foreground'
                    : 'text-muted hover:bg-surface/60 hover:text-foreground'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-primary' : 'text-muted'}`} />
                <span>{tab.label}</span>
                {active && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6 sm:p-8">
          {/* PDF or Screenshot Upload Panel */}
          {(activeTab === 'pdf' || activeTab === 'screenshot') && (
            <div className="mb-6">
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, activeTab)}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border-strong/30 bg-background px-6 py-8 text-center transition-colors hover:border-primary"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface">
                  <Upload className="h-5 w-5 text-primary" />
                </div>
                <p className="mt-3 text-sm font-semibold text-foreground">
                  {activeTab === 'pdf'
                    ? 'Upload an internship offer PDF'
                    : 'Upload an internship offer screenshot'}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {activeTab === 'pdf'
                    ? 'PDF files up to 10 MB. Extracted locally in your browser via PDF.js.'
                    : 'PNG, JPG, JPEG, or WEBP up to 10 MB. Text extracted locally via Tesseract.js OCR.'}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white">
                  Choose {activeTab === 'pdf' ? 'PDF File' : 'Image'}
                </span>
                <input
                  type="file"
                  accept={
                    activeTab === 'pdf'
                      ? 'application/pdf,.pdf'
                      : 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'
                  }
                  onChange={(e) => handleFileInputChange(e, activeTab)}
                  className="sr-only"
                  disabled={extracting || analyzing}
                />
              </label>

              {selectedFileName && (
                <p className="mt-2.5 text-xs text-muted">
                  Selected file: <strong className="text-foreground">{selectedFileName}</strong>
                </p>
              )}

              {extracting && (
                <div className="mt-4 rounded-lg border border-border bg-background p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-foreground">
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                      {activeTab === 'pdf'
                        ? 'Extracting text from PDF...'
                        : 'Running OCR on screenshot...'}
                    </span>
                    <span className="font-score font-bold tabular-nums">{extractProgress}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full bg-primary transition-all duration-200"
                      style={{ width: `${extractProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {extractionError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{extractionError}</span>
                </div>
              )}
            </div>
          )}

          {/* Editable Text Review Area */}
          <div>
            {activeTab === 'text' && (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-muted">Try a demo sample:</span>
                {DEMO_SAMPLE_OFFERS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={analyzing}
                    onClick={() => {
                      setTextContent(sample.text);
                      setAnalysisError(null);
                    }}
                    className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            )}

            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="offer-text" className="text-xs font-semibold text-foreground">
                {activeTab === 'text'
                  ? 'Internship Offer Text'
                  : 'Extracted Text (Review & Edit Before Analysis)'}
              </label>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-muted tabular-nums">
                  {textContent.length.toLocaleString()} / {MAX_TEXT_LENGTH.toLocaleString()} chars
                </span>
                {textContent.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={analyzing || extracting}
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-danger disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Scanning animation overlay container */}
            <div className="relative overflow-hidden rounded-lg">
              <textarea
                id="offer-text"
                rows={10}
                value={textContent}
                onChange={(e) => setTextContent(e.target.value.slice(0, MAX_TEXT_LENGTH))}
                placeholder={EXAMPLE_PLACEHOLDER}
                disabled={analyzing}
                className="input-field min-h-[240px] resize-y font-sans leading-relaxed"
              />
              {analyzing && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-surface/65 backdrop-blur-[1px]"
                >
                  <div className="h-0.5 w-full bg-primary shadow-[0_0_12px_rgba(255,90,54,0.6)] animate-scan-line" />
                </div>
              )}
            </div>
          </div>

          {/* Consent Notice */}
          <div className="mt-5 space-y-3 rounded-lg border border-border bg-background p-4">
            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-muted">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                disabled={analyzing}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span>
                <strong className="text-foreground">Privacy &amp; AI Processing Notice:</strong>{' '}
                Reviewed text will be processed for indicator detection. Phone numbers, account
                references, and email local parts are redacted automatically, and raw files are
                never stored.
              </span>
            </label>

            {user && isConfigured && (
              <label className="flex cursor-pointer items-start gap-3 border-t border-border pt-3 text-xs leading-relaxed text-muted">
                <input
                  type="checkbox"
                  checked={saveToDashboard}
                  onChange={(e) => setSaveToDashboard(e.target.checked)}
                  disabled={analyzing}
                  className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
                <span>
                  <strong className="text-foreground">
                    Save redacted report to my Dashboard &amp; History:
                  </strong>{' '}
                  Automatically store this assessment in your private Supabase records so you can
                  revisit it from the Dashboard.
                </span>
              </label>
            )}
          </div>

          {/* Analysis Progress Stages */}
          {analyzing && (
            <div
              aria-live="polite"
              className="mt-6 rounded-xl border border-border-strong/20 bg-background p-5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analyzing Offer
              </div>
              <ol className="mt-4 space-y-2.5">
                {ANALYSIS_STAGES.map((stage, idx) => {
                  const completed = idx < stageIndex;
                  const current = idx === stageIndex;
                  return (
                    <li key={stage} className="flex items-center gap-3 text-sm">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                          completed
                            ? 'border-success bg-success text-white'
                            : current
                            ? 'border-primary bg-primary text-white'
                            : 'border-border bg-surface text-muted'
                        }`}
                      >
                        {completed ? <Check className="h-3 w-3" /> : idx + 1}
                      </span>
                      <span
                        className={
                          current
                            ? 'font-semibold text-foreground'
                            : completed
                            ? 'text-muted'
                            : 'text-muted/60'
                        }
                      >
                        {stage}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Backend Error Banner */}
          {analysisError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Analysis could not be completed</p>
                <p className="mt-0.5 text-xs text-foreground/85">{analysisError}</p>
              </div>
            </div>
          )}

          {/* Primary Action Bar */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-muted">
              <ShieldCheck className="h-4 w-4 text-success shrink-0" />
              <span>Deterministic backend scoring • Never guesses without evidence</span>
            </div>

            <CoralSpecularButton
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing || extracting || !textContent.trim()}
              size="sm"
              className="px-6 py-3"
            >
              {analyzing ? 'Analyzing Internship Offer...' : 'Analyze Internship Offer'}
            </CoralSpecularButton>
          </div>
        </div>
      </div>
    </div>
  );
}

