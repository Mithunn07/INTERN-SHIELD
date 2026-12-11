import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Check,
  ClipboardList,
  Eye,
  FilePlus2,
  LayoutGrid,
  List,
  Plus,
  Search,
  StickyNote,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { RiskBadge } from '@/components/RiskBadge';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';
import {
  createManualTrackedOffer,
  fetchUserAssessments,
  updateOfferApplicationTracking,
} from '@/services/analysisService';
import type { ApplicationStage, SavedAssessmentRecord } from '@/types/assessment';
import { formatShortDate } from '@/utils/riskFormatting';

const STAGES: ApplicationStage[] = ['Saved', 'Applied', 'Interview', 'Selected', 'Rejected'];

const STAGE_STYLE: Record<ApplicationStage, { dot: string; badge: string }> = {
  Saved: { dot: 'bg-zinc-500', badge: 'border-border bg-background text-foreground' },
  Applied: { dot: 'bg-primary', badge: 'border-primary/30 bg-primary-soft text-primary' },
  Interview: { dot: 'bg-warning', badge: 'border-warning/30 bg-warning-soft text-warning' },
  Selected: { dot: 'bg-success', badge: 'border-success/30 bg-success-soft text-success' },
  Rejected: { dot: 'bg-danger', badge: 'border-danger/30 bg-danger-soft text-danger' },
};

export function TrackerPage() {
  const { user, isConfigured } = useAuth();
  const [records, setRecords] = useState<SavedAssessmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [stageFilter, setStageFilter] = useState<'All' | ApplicationStage>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Edit modal state using native <dialog>
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const [editingItem, setEditingItem] = useState<SavedAssessmentRecord | null>(null);
  const [editStage, setEditStage] = useState<ApplicationStage>('Saved');
  const [editDate, setEditDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Add manual application modal using native <dialog>
  const addDialogRef = useRef<HTMLDialogElement>(null);
  const [newCompany, setNewCompany] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newWebsite, setNewWebsite] = useState('');
  const [newStage, setNewStage] = useState<ApplicationStage>('Applied');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newNotes, setNewNotes] = useState('');
  const [addingOffer, setAddingOffer] = useState(false);

  const loadOffers = useCallback(async () => {
    if (!isConfigured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUserAssessments();
      setRecords(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load tracked internships.');
    } finally {
      setLoading(false);
    }
  }, [isConfigured, user]);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);

  const stageCounts = useMemo(() => {
    const counts: Record<ApplicationStage, number> = {
      Saved: 0,
      Applied: 0,
      Interview: 0,
      Selected: 0,
      Rejected: 0,
    };
    for (const r of records) {
      counts[r.application_stage] = (counts[r.application_stage] ?? 0) + 1;
    }
    return counts;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      if (stageFilter !== 'All' && item.application_stage !== stageFilter) return false;
      if (!q) return true;
      return (
        (item.company_name ?? '').toLowerCase().includes(q) ||
        (item.role_title ?? '').toLowerCase().includes(q) ||
        (item.application_notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [records, stageFilter, searchQuery]);

  async function handleQuickStageChange(item: SavedAssessmentRecord, nextStage: ApplicationStage) {
    setError(null);
    setRecords((prev) =>
      prev.map((r) => (r.offer_id === item.offer_id ? { ...r, application_stage: nextStage } : r))
    );
    try {
      const res = await updateOfferApplicationTracking(item.offer_id, {
        application_stage: nextStage,
        application_date: item.application_date,
        application_notes: item.application_notes,
      });
      setNotice(
        res.persistedToCloud
          ? `Moved to ${nextStage}.`
          : `Moved to ${nextStage} (saved locally).`
      );
      window.setTimeout(() => setNotice(null), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update stage.');
      void loadOffers();
    }
  }

  function openEditModal(item: SavedAssessmentRecord) {
    setEditingItem(item);
    setEditStage(item.application_stage);
    setEditDate(item.application_date ?? '');
    setEditNotes(item.application_notes ?? '');
    editDialogRef.current?.showModal();
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    setError(null);
    try {
      const res = await updateOfferApplicationTracking(editingItem.offer_id, {
        application_stage: editStage,
        application_date: editDate || null,
        application_notes: editNotes,
      });
      setRecords((prev) =>
        prev.map((r) =>
          r.offer_id === editingItem.offer_id
            ? {
                ...r,
                application_stage: editStage,
                application_date: editDate || null,
                application_notes: editNotes,
              }
            : r
        )
      );
      editDialogRef.current?.close();
      setNotice(
        res.persistedToCloud
          ? 'Application details updated.'
          : 'Application details saved locally.'
      );
      window.setTimeout(() => setNotice(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleCreateManualOffer(e: FormEvent) {
    e.preventDefault();
    if (!user || !newCompany.trim() || !newRole.trim()) return;
    setAddingOffer(true);
    setError(null);
    try {
      const created = await createManualTrackedOffer({
        userId: user.id,
        company_name: newCompany.trim(),
        role_title: newRole.trim(),
        company_website: newWebsite.trim() || undefined,
        application_stage: newStage,
        application_date: newDate || null,
        application_notes: newNotes.trim(),
      });
      setRecords((prev) => [created, ...prev]);
      setNewCompany('');
      setNewRole('');
      setNewWebsite('');
      setNewNotes('');
      addDialogRef.current?.close();
      setNotice('Internship application added to tracker.');
      window.setTimeout(() => setNotice(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add application.');
    } finally {
      setAddingOffer(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Application Pipeline
          </p>
          <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground">
            Internship Application Tracker
          </h1>
          <p className="mt-1 text-sm text-muted">
            Track offers from Saved to Selected, log application dates and verification notes, and
            keep risk ratings visible at every step.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isConfigured && user && (
            <button
              type="button"
              onClick={() => addDialogRef.current?.showModal()}
              className="btn-outline px-4 py-2 text-xs"
            >
              <Plus className="h-4 w-4 text-primary" />
              Add Application
            </button>
          )}
          <CoralSpecularButton to="/analyze" size="sm">
            <FilePlus2 className="h-4 w-4" />
            Analyze Offer
          </CoralSpecularButton>
        </div>
      </div>

      {/* Stage Summary Counters */}
      <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5" aria-label="Stage counts">
        {STAGES.map((st) => {
          const active = stageFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(active ? 'All' : st)}
              className={`editorial-card p-4 text-left transition-colors ${
                active ? 'border-foreground ring-1 ring-foreground' : 'hover:border-foreground'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">{st}</span>
                <span className={`h-2 w-2 rounded-full ${STAGE_STYLE[st].dot}`} aria-hidden="true" />
              </div>
              <p className="mt-2 font-score text-2xl font-extrabold text-foreground tabular-nums">
                {stageCounts[st]}
              </p>
            </button>
          );
        })}
      </section>

      {/* Toolbar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, role, or notes..."
              className="input-field pl-9 sm:w-64"
              aria-label="Search tracked applications"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'All' | ApplicationStage)}
            className="input-field sm:w-40"
            aria-label="Filter by stage"
          >
            <option value="All">All Stages</option>
            {STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-surface p-1">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'board' ? 'bg-foreground text-white' : 'text-muted hover:text-foreground'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'list' ? 'bg-foreground text-white' : 'text-muted hover:text-foreground'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center gap-2 rounded-lg border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success"
        >
          <Check className="h-4 w-4" />
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="mt-8 editorial-card p-12 text-center text-sm text-muted">
          Loading your application pipeline...
        </div>
      ) : records.length === 0 ? (
        <div className="mt-8 editorial-card p-12 text-center">
          <ClipboardList className="mx-auto h-9 w-9 text-muted" />
          <h2 className="mt-3 font-heading text-lg font-bold text-foreground">
            No tracked internships yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Save an offer risk report or add an application directly to start tracking stages,
            dates, and verification notes.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link to="/analyze" className="btn-coral py-2.5 px-5 text-xs">
              Analyze an Offer
            </Link>
            {isConfigured && user && (
              <button
                type="button"
                onClick={() => addDialogRef.current?.showModal()}
                className="btn-outline py-2.5 px-5 text-xs"
              >
                Add Manual Application
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'board' ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {STAGES.filter((st) => stageFilter === 'All' || stageFilter === st).map((stage) => {
            const stageItems = filteredRecords.filter((r) => r.application_stage === stage);
            return (
              <section
                key={stage}
                aria-label={`${stage} applications`}
                className="flex flex-col rounded-xl border border-border bg-background/60 p-3.5"
              >
                <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${STAGE_STYLE[stage].dot}`} />
                    <h2 className="font-heading text-sm font-bold text-foreground">{stage}</h2>
                  </div>
                  <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-score text-xs font-bold text-muted tabular-nums">
                    {stageItems.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {stageItems.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted">No offers in {stage}</p>
                  ) : (
                    stageItems.map((item) => (
                      <article key={item.offer_id} className="editorial-card p-3.5">
                        <p className="font-heading text-sm font-bold text-foreground line-clamp-1">
                          {item.company_name || 'Untitled Company'}
                        </p>
                        <p className="mt-0.5 text-xs text-muted line-clamp-1">
                          {item.role_title || 'Internship Offer'}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <RiskBadge level={item.risk_level} />
                          {item.risk_level !== 'Inconclusive' && (
                            <span className="font-score text-[11px] font-bold text-foreground tabular-nums">
                              {item.risk_score}/100
                            </span>
                          )}
                        </div>

                        {item.application_date && (
                          <p className="mt-2 flex items-center gap-1 text-[11px] text-muted">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {formatShortDate(item.application_date)}
                          </p>
                        )}

                        {item.application_notes && (
                          <p className="mt-2 line-clamp-2 rounded border border-border bg-background px-2 py-1.5 text-[11px] text-muted">
                            {item.application_notes}
                          </p>
                        )}

                        <div className="mt-3 space-y-2 border-t border-border pt-2.5">
                          <label className="sr-only" htmlFor={`stage-${item.offer_id}`}>
                            Stage for {item.company_name || 'offer'}
                          </label>
                          <select
                            id={`stage-${item.offer_id}`}
                            value={item.application_stage}
                            onChange={(e) =>
                              void handleQuickStageChange(item, e.target.value as ApplicationStage)
                            }
                            className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[11px] font-semibold text-foreground focus:border-foreground focus:outline-none"
                          >
                            {STAGES.map((st) => (
                              <option key={st} value={st}>
                                Stage: {st}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                            >
                              <StickyNote className="h-3 w-3" />
                              Notes &amp; Date
                            </button>
                            <Link
                              to={`/results/${item.id}`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground hover:text-primary"
                            >
                              <Eye className="h-3 w-3" />
                              Report
                            </Link>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="mt-6 editorial-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Company &amp; Role</th>
                  <th className="px-5 py-3.5">Risk</th>
                  <th className="px-5 py-3.5">Stage</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Notes</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRecords.map((item) => (
                  <tr key={item.offer_id} className="hover:bg-background/50">
                    <td className="px-5 py-4">
                      <p className="font-heading font-bold text-foreground">
                        {item.company_name || 'Untitled Company'}
                      </p>
                      <p className="text-xs text-muted">{item.role_title || 'Internship Offer'}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <RiskBadge level={item.risk_level} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <select
                        value={item.application_stage}
                        onChange={(e) =>
                          void handleQuickStageChange(item, e.target.value as ApplicationStage)
                        }
                        aria-label={`Stage for ${item.company_name || 'offer'}`}
                        className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground"
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">
                      {item.application_date ? formatShortDate(item.application_date) : '—'}
                    </td>
                    <td className="max-w-xs px-5 py-4 text-xs text-muted">
                      <p className="line-clamp-2">{item.application_notes || 'No notes yet'}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="btn-outline px-2.5 py-1.5 text-xs"
                        >
                          Edit
                        </button>
                        <Link to={`/results/${item.id}`} className="btn-outline px-2.5 py-1.5 text-xs">
                          Report
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Native Accessible <dialog> for Editing Stage, Date, and Notes */}
      <dialog
        ref={editDialogRef}
        aria-labelledby="edit-tracker-title"
        className="w-full max-w-lg rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/40"
      >
        <form onSubmit={(e) => void handleSaveEdit(e)} className="p-6">
          <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <h2 id="edit-tracker-title" className="font-heading text-lg font-bold text-foreground">
                Update Application Details
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {editingItem?.company_name || 'Internship Offer'} —{' '}
                {editingItem?.role_title || 'Role'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => editDialogRef.current?.close()}
              aria-label="Close dialog"
              className="rounded-lg p-1.5 text-muted hover:bg-background hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="modal-stage" className="block text-xs font-semibold text-foreground">
                  Application Stage
                </label>
                <select
                  id="modal-stage"
                  value={editStage}
                  onChange={(e) => setEditStage(e.target.value as ApplicationStage)}
                  className="input-field mt-1.5"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="modal-date" className="block text-xs font-semibold text-foreground">
                  Application / Event Date
                </label>
                <input
                  id="modal-date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="input-field mt-1.5"
                />
              </div>
            </div>

            <div>
              <label htmlFor="modal-notes" className="block text-xs font-semibold text-foreground">
                Personal Notes &amp; Verification Log
              </label>
              <textarea
                id="modal-notes"
                rows={4}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Add interview dates, recruiter contact checks, or follow-up reminders..."
                className="input-field mt-1.5 resize-y"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => editDialogRef.current?.close()}
              className="btn-outline py-2 px-4 text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={savingEdit} className="btn-coral py-2 px-5 text-xs">
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </dialog>

      {/* Native Accessible <dialog> for Adding a Manual Application */}
      <dialog
        ref={addDialogRef}
        aria-labelledby="add-tracker-title"
        className="w-full max-w-lg rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/40"
      >
        <form onSubmit={(e) => void handleCreateManualOffer(e)} className="p-6">
          <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <h2 id="add-tracker-title" className="font-heading text-lg font-bold text-foreground">
                Add Tracked Application
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Log an internship you applied to alongside your analyzed offers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => addDialogRef.current?.close()}
              aria-label="Close dialog"
              className="rounded-lg p-1.5 text-muted hover:bg-background hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-company" className="block text-xs font-semibold text-foreground">
                  Company Name
                </label>
                <input
                  id="add-company"
                  type="text"
                  required
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Northstar Systems"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="add-role" className="block text-xs font-semibold text-foreground">
                  Role Title
                </label>
                <input
                  id="add-role"
                  type="text"
                  required
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  placeholder="Software Engineering Intern"
                  className="input-field mt-1.5"
                />
              </div>
            </div>

            <div>
              <label htmlFor="add-website" className="block text-xs font-semibold text-foreground">
                Company Website (optional)
              </label>
              <input
                id="add-website"
                type="url"
                value={newWebsite}
                onChange={(e) => setNewWebsite(e.target.value)}
                placeholder="https://northstarsystems.com"
                className="input-field mt-1.5"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-stage" className="block text-xs font-semibold text-foreground">
                  Stage
                </label>
                <select
                  id="add-stage"
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value as ApplicationStage)}
                  className="input-field mt-1.5"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="add-date" className="block text-xs font-semibold text-foreground">
                  Application Date
                </label>
                <input
                  id="add-date"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="input-field mt-1.5"
                />
              </div>
            </div>

            <div>
              <label htmlFor="add-notes" className="block text-xs font-semibold text-foreground">
                Notes
              </label>
              <textarea
                id="add-notes"
                rows={3}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Applied via official careers portal, waiting for OA link..."
                className="input-field mt-1.5 resize-y"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => addDialogRef.current?.close()}
              className="btn-outline py-2 px-4 text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={addingOffer} className="btn-coral py-2 px-5 text-xs">
              {addingOffer ? 'Adding...' : 'Add to Tracker'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
