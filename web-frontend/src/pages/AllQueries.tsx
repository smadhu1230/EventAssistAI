import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  MessageSquareReply,
  Search,
  ShieldQuestion,
  X,
} from 'lucide-react';
import { Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';
import { CategoryCell, ConfidenceCell, ResolutionBadge, ReviewStatusBadge } from '../components/queryBadges';
import { SourceBadge } from './Dashboard';
import { useQueries } from '../api/useBackendData';
import { api, ApiError } from '../api/apiService';
import { CATEGORIES, type QueryRecord, type EventFAQ, type ResponseHistoryEntry } from '../types';

type CategoryFilter = 'All' | 'Unclassified' | (typeof CATEGORIES)[number];
type ReviewFilter = 'All' | 'Auto-Classified' | 'Needs Review' | 'Reviewed';
type ResolutionFilter = 'All' | 'Pending' | 'Resolved';

const PAGE_SIZE = 8;

export function AllQueries() {
  const { data, loading, error, source, reload } = useQueries();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('All');
  const [resolutionFilter, setResolutionFilter] = useState<ResolutionFilter>('All');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<QueryRecord | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.filter((item) => {
      if (q) {
        const haystack = `${item.id} ${item.participantName} ${item.eventName} ${item.description} ${item.participantEmail ?? ''} ${item.registrationId ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (category !== 'All' && item.finalCategory !== category) return false;
      if (reviewFilter !== 'All' && item.reviewStatus !== reviewFilter) return false;
      if (resolutionFilter !== 'All' && item.resolutionStatus !== resolutionFilter) return false;
      return true;
    });
  }, [data, search, category, reviewFilter, resolutionFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const handleResolve = async (query: QueryRecord) => {
    if (source === 'demo' || query.reviewStatus === 'Needs Review') {
      setActionError('Connect the backend and complete any required manual review first.');
      return;
    }
    setResolvingId(query.id);
    setActionError(null);
    try {
      const updated = await api.resolveQuery(query.id);
      setSelected(updated);
      reload();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach the backend. The query was not marked as resolved.',
      );
    } finally {
      setResolvingId(null);
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader title="All Queries" subtitle="Loading query records…" />
        <LoadingState label="Loading queries…" />
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <PageHeader title="All Queries" subtitle="Search and manage submitted queries." />
        <ErrorState message={error ?? 'No data available.'} onRetry={reload} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="All Queries"
        subtitle="Search, filter and manage every submitted query."
        badge={<SourceBadge source={source} />}
      />
      {source === 'demo' && <DemoNote />}

      {actionError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search ID, name, email, registration ID…"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as CategoryFilter);
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors duration-200 focus:border-blue-500"
            >
              <option value="All">All categories</option>
              {[...CATEGORIES, 'Unclassified'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={reviewFilter}
              onChange={(e) => {
                setReviewFilter(e.target.value as ReviewFilter);
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors duration-200 focus:border-blue-500"
            >
              <option value="All">All review statuses</option>
              <option value="Auto-Classified">Auto-Classified</option>
              <option value="Needs Review">Needs Review</option>
              <option value="Reviewed">Reviewed</option>
            </select>
            <select
              value={resolutionFilter}
              onChange={(e) => {
                setResolutionFilter(e.target.value as ResolutionFilter);
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors duration-200 focus:border-blue-500"
            >
              <option value="All">All resolution statuses</option>
              <option value="Pending">Pending</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        {pageRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Inbox}
              title="No queries found"
              message="No queries match the current search and filter combination. Try clearing the filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-semibold">Query ID</th>
                  <th className="px-4 py-3 font-semibold">Participant</th>
                  <th className="px-4 py-3 font-semibold">Event</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold">AI Prediction</th>
                  <th className="px-4 py-3 font-semibold">Confidence</th>
                  <th className="px-4 py-3 font-semibold">Final Category</th>
                  <th className="px-4 py-3 font-semibold">Assigned Team</th>
                  <th className="px-4 py-3 font-semibold">Review</th>
                  <th className="px-4 py-3 font-semibold">Resolution</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((q) => (
                  <tr key={q.id} className="transition-colors duration-150 hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{q.id}</td>
                    <td className="px-4 py-3 text-slate-700">{q.participantName}</td>
                    <td className="px-4 py-3 text-slate-700">{q.eventName}</td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-slate-600" title={q.description}>
                      {q.description}
                    </td>
                    <td className="px-4 py-3">
                      <CategoryCell category={q.predictedCategory} />
                    </td>
                    <td className="px-4 py-3">
                      <ConfidenceCell confidence={q.confidence} />
                    </td>
                    <td className="px-4 py-3">
                      <CategoryCell category={q.finalCategory} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">{q.committee}</td>
                    <td className="px-4 py-3">
                      <ReviewStatusBadge status={q.reviewStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <ResolutionBadge status={q.resolutionStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          label="View details"
                          onClick={() => setSelected(q)}
                          icon={<Eye className="h-4 w-4" />}
                        />
                        {q.reviewStatus === 'Needs Review' && q.resolutionStatus === 'Pending' && (
                          <IconButton
                            label="Review category"
                            onClick={() => setSelected(q)}
                            icon={<ShieldQuestion className="h-4 w-4" />}
                          />
                        )}
                        {q.suggestedResponse && (
                          <IconButton
                            label="View suggested response"
                            onClick={() => setSelected(q)}
                            icon={<MessageSquareReply className="h-4 w-4" />}
                          />
                        )}
                        {source === 'backend' && q.resolutionStatus === 'Pending' && q.reviewStatus !== 'Needs Review' && (!q.hasOwner || !!q.organizerResponse) && (
                          <IconButton
                            label="Mark resolved"
                            onClick={() => handleResolve(q)}
                            icon={
                              resolvingId === q.id ? (
                                <Spinner />
                              ) : (
                                <CheckCircle2 className="h-4 w-4" />
                              )
                            }
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
            <p className="text-xs text-slate-500">
              Showing {safePage * PAGE_SIZE + 1}–{Math.min((safePage + 1) * PAGE_SIZE, filtered.length)}{' '}
              of {filtered.length} queries
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(Math.max(0, safePage - 1))}
                disabled={safePage === 0}
                className="rounded-lg p-1.5 text-slate-500 transition-colors duration-150 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs font-medium text-slate-600">
                Page {safePage + 1} of {pageCount}
              </span>
              <button
                onClick={() => setPage(Math.min(pageCount - 1, safePage + 1))}
                disabled={safePage >= pageCount - 1}
                className="rounded-lg p-1.5 text-slate-500 transition-colors duration-150 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </Card>

      {selected && (
        <QueryDetailDrawer
          key={selected.id}
          query={selected}
          onPublished={(row) => { setSelected(row); reload(); }}
          onClose={() => {
            setSelected(null);
            setActionError(null);
          }}
          onResolve={handleResolve}
          resolving={resolvingId === selected.id}
        />
      )}
    </>
  );
}

function DemoNote() {
  return (
    <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <span className="font-semibold">Demo data.</span> The Java backend is not reachable, so this
      table shows built-in demonstration records. Resolving a query is disabled in demo mode —
      connect the backend to make changes.
    </div>
  );
}

function IconButton({
  label,
  onClick,
  icon,
}: {
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className="rounded-lg p-1.5 text-slate-500 transition-colors duration-150 hover:bg-blue-50 hover:text-blue-600"
    >
      {icon}
    </button>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  );
}

function QueryDetailDrawer({
  query,
  onClose,
  onResolve,
  onPublished,
  resolving,
}: {
  query: QueryRecord;
  onClose: () => void;
  onResolve: (q: QueryRecord) => void;
  onPublished: (q: QueryRecord) => void;
  resolving: boolean;
}) {
  const [reply, setReply] = useState('');
  const [posting, setPosting] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [editingReply, setEditingReply] = useState(false);
  const [history, setHistory] = useState<ResponseHistoryEntry[]>([]);
  const [historyError, setHistoryError] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [retryingVersion, setRetryingVersion] = useState<number | null>(null);
  const [emailError, setEmailError] = useState('');
  const [historyRefresh, setHistoryRefresh] = useState(0);
  async function retryEmail(version: number) {
    setRetryingVersion(version); setEmailError('');
    try { setHistory((await api.retryEmail(query.id, version)).history); }
    catch (e) { setEmailError(e instanceof Error ? e.message : 'Unable to queue retry.'); }
    finally { setRetryingVersion(null); }
  }
  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    setHistoryError('');
    api.getResponseHistory(query.id).then(data => {
      if (active) setHistory(data.history);
    }).catch(e => {
      if (active) setHistoryError(e instanceof Error ? e.message : 'Unable to load response history.');
    }).finally(() => { if (active) setLoadingHistory(false); });
    return () => { active = false; };
  }, [query.id, query.responseVersion, historyRefresh]);
  const [approvedFAQs, setApprovedFAQs] = useState<EventFAQ[]>([]);
  const [faqError, setFaqError] = useState('');
  useEffect(() => {
    let active = true;
    setApprovedFAQs([]);
    setFaqError('');
    if (query.resolutionStatus !== 'Pending' || query.reviewStatus === 'Needs Review' || query.organizerResponse)
      return;
    api.getFAQs().then(({ faqs }) => {
      if (active) setApprovedFAQs(faqs.filter(f => f.approved &&
        f.eventName.trim().toLowerCase() === query.eventName.trim().toLowerCase() &&
        f.category === query.finalCategory));
    }).catch(() => { if (active) setFaqError('Unable to load event FAQs.'); });
    return () => { active = false; };
  }, [query.eventName, query.finalCategory, query.resolutionStatus, query.reviewStatus, query.organizerResponse]);
  async function publish() {
    setPosting(true);
    setReplyError('');
    try {
      const updated = editingReply
        ? await api.editReply(query.id, reply.trim(), query.responseVersion ?? 0)
        : await api.publishReply(query.id, reply.trim());
      setEditingReply(false);
      setReply('');
      onPublished(updated);
    }
    catch (error) { setReplyError(error instanceof Error ? error.message : 'Unable to publish reply.'); }
    finally { setPosting(false); }
  }
  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl animate-[slideIn_.25s_ease-out]">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">Query {query.id}</p>
            <p className="text-xs text-slate-500">
              {query.eventName} · {query.createdAt ? new Date(query.createdAt).toLocaleDateString() : 'Date unavailable'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition-colors duration-150 hover:bg-slate-100"
            aria-label="Close details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <section>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Participant
            </h3>
            <p className="text-sm text-slate-900">{query.participantName}</p>
            <div className="mt-3 grid gap-3">
              <DetailTile label="Registered Email (Not Verified)">
                <span className="break-all">{query.participantEmail ?? 'Not provided'}</span>
              </DetailTile>
              <DetailTile label="Registration ID">
                <span className="break-all">{query.registrationId ?? 'Not provided'}</span>
              </DetailTile>
            </div>
          </section>

          <section>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Description
            </h3>
            <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
              {query.description}
            </p>
          </section>

          <section className="grid grid-cols-2 gap-3">
            <DetailTile label="AI Prediction">
              {query.predictedCategory ? (
                query.predictedCategory
              ) : (
                <span className="italic text-slate-400">Not classified</span>
              )}
            </DetailTile>
            <DetailTile label="Confidence">
              {query.confidence !== null ? `${query.confidence.toFixed(1)}%` : '—'}
            </DetailTile>
            <DetailTile label="Final Category">{query.finalCategory}</DetailTile>
            <DetailTile label="Assigned Team">{query.committee}</DetailTile>
          </section>

          <section className="flex flex-wrap gap-2">
            <ReviewStatusBadge status={query.reviewStatus} />
            <ResolutionBadge status={query.resolutionStatus} />
          </section>

          <section>
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Suggested Response
            </h3>
            {query.suggestedResponse ? (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
                {query.suggestedResponse}
              </p>
            ) : (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm italic text-slate-500">
                No FAQ suggestion available for this query.
              </p>
            )}
          </section>

          <section className="space-y-2 rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold">Organizer reply</h3>
            {query.organizerResponse ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-blue-700">
                  {query.responseSource === 'Automatic FAQ' ? `Automatic FAQ response${query.responseFaqId ? ` · FAQ #${query.responseFaqId}` : ''}` : 'Manual organizer response'}
                </p>
                <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{query.organizerResponse}</p>
                <p className="text-xs text-slate-500">Version {query.responseVersion ?? 1}</p>
                {editingReply ? <div className="space-y-2">
                  <p className="text-xs text-slate-500">The original reply stays in history. The participant will see the corrected version. Query status stays unchanged.</p>
                  <textarea aria-label="Corrected reply" rows={5} maxLength={4000} value={reply}
                    onChange={e => setReply(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
                  {replyError && <p className="text-sm text-red-700" role="alert">{replyError}</p>}
                  <div className="flex gap-2">
                    <button type="button" disabled={posting || !reply.trim() || reply.trim() === query.organizerResponse}
                      onClick={() => void publish()} className="flex-1 rounded-lg bg-blue-600 p-2 text-sm font-semibold text-white disabled:opacity-50">
                      {posting ? 'Publishing…' : 'Publish correction'}
                    </button>
                    <button type="button" disabled={posting} onClick={() => { setEditingReply(false); setReplyError(''); setReply(''); }}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Cancel</button>
                  </div>
                </div> : <button type="button" onClick={() => {
                  setReply(query.organizerResponse ?? ''); setReplyError(''); setEditingReply(true);
                }} className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700">Edit published reply</button>}
              </div>
            ) : query.resolutionStatus === 'Pending' && query.reviewStatus !== 'Needs Review' ? (
              <>
                <p className="text-xs text-slate-500">Review and edit the reply before publishing. It is visible in the participant portal. Email notifications are queued for approved test recipients.</p>
                {!query.hasOwner && <p className="text-xs text-amber-700">Legacy query: no participant account is linked.</p>}
                <button type="button" onClick={() => setReply(query.suggestedResponse ?? '')} className="text-sm font-medium text-blue-600">Use generic suggestion</button>
                {faqError && <p className="text-xs text-amber-700">{faqError}</p>}
                {approvedFAQs.length > 0 && <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <p className="text-xs font-semibold text-blue-900">Approved FAQs for this event and category</p>
                  <p className="text-xs text-slate-600">Choose only an answer that addresses the participant's question.</p>
                  {approvedFAQs.map(f => <div key={f.id} className="space-y-1 border-t border-blue-200 pt-2">
                    <p className="break-words text-sm font-medium">{f.question}</p>
                    <p className="whitespace-pre-wrap break-words text-xs text-slate-700">{f.answer}</p>
                    <button type="button" onClick={() => setReply(f.answer)} className="text-xs font-semibold text-blue-700">Use this answer</button>
                  </div>)}
                </div>}
                <textarea aria-label="Organizer reply" rows={5} maxLength={4000} value={reply} onChange={(e) => setReply(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
                {replyError && <p className="text-sm text-red-700" role="alert">{replyError}</p>}
                <button type="button" disabled={posting || !reply.trim()} onClick={() => void publish()} className="w-full rounded-lg bg-blue-600 p-2 text-sm font-semibold text-white disabled:opacity-50">
                  {posting ? 'Publishing…' : 'Publish reply'}
                </button>
              </>
            ) : <p className="text-sm text-slate-500">No reply published. Complete review first if needed.</p>}
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Response history</h3>
              <button type="button" disabled={loadingHistory || retryingVersion !== null}
                onClick={() => { setEmailError(''); setHistoryRefresh(v => v + 1); }}
                className="text-xs font-semibold text-blue-700 disabled:opacity-50">Refresh email status</button>
            </div>
            {emailError && <p role="alert" className="text-xs text-red-700">{emailError}</p>}
            {loadingHistory ? <p className="text-xs text-slate-500">Loading versions…</p>
              : historyError ? <p role="alert" className="text-xs text-red-700">{historyError}</p>
              : history.length === 0 ? <p className="text-xs text-slate-500">No published responses yet.</p>
              : history.map(entry => <article key={entry.version} className="rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm">Version {entry.version}</span>
                  <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">{entry.action}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{entry.source}{entry.faqId != null ? ` · FAQ #${entry.faqId}` : ''}
                  {' · '}{entry.authorName ?? (entry.source === 'Automatic FAQ' ? 'System' : 'Previous author unavailable')}</p>
                <p className="text-xs text-slate-500">{entry.publishedAt ? new Date(entry.publishedAt).toLocaleString() : 'Time unavailable'}</p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{entry.response}</p>
                <div className="mt-3 space-y-1 border-t border-slate-200 pt-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">Email notification</span>
                    <span className={`rounded-full px-2 py-1 font-medium ${entry.emailStatus === 'Sent' ? 'bg-emerald-100 text-emerald-800' : entry.emailStatus === 'Failed' || entry.emailStatus === 'Unknown' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'}`}>
                      {entry.emailStatus === 'Sent' ? 'Sent · SMTP accepted' : entry.emailStatus ?? 'Not queued (older reply)'}
                    </span>
                  </div>
                  {entry.emailStatus && <p className="text-slate-500">Attempts: {entry.emailAttempts ?? 0}</p>}
                  {entry.emailSentAt && <p className="text-slate-500">{new Date(entry.emailSentAt).toLocaleString()}</p>}
                  {entry.emailError && <p className="text-slate-600">{entry.emailError}</p>}
                  {(entry.emailStatus === 'Failed' || entry.emailStatus === 'Skipped') && (entry.emailAttempts ?? 0) < 3 &&
                    <button type="button" disabled={retryingVersion !== null || loadingHistory}
                      onClick={() => void retryEmail(entry.version)}
                      className="rounded-lg border border-blue-200 px-2 py-1 font-semibold text-blue-700 disabled:opacity-50">
                      {retryingVersion === entry.version ? 'Queuing…' : 'Retry email'}
                    </button>}
                </div>
              </article>)}
          </section>

          {query.reviewStatus === 'Needs Review' && (
            <p className="flex items-start gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-xs leading-relaxed text-purple-800">
              <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0" />
              This query needs manual review. Open the Manual Review page to confirm or correct the
              category.
            </p>
          )}
        </div>

        <div className="border-t border-slate-100 px-5 py-4">
          {query.resolutionStatus === 'Pending' ? (
            <button
              onClick={() => onResolve(query)}
              disabled={resolving || query.reviewStatus === 'Needs Review' || (!!query.hasOwner && !query.organizerResponse)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-emerald-700 disabled:opacity-60"
            >
              {resolving ? <Spinner /> : <CheckCircle2 className="h-4 w-4" />}
              {resolving ? 'Marking resolved…' : 'Mark as Resolved'}
            </button>
          ) : (
            <p className="flex items-center justify-center gap-2 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              This query has been resolved
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{children}</p>
    </div>
  );
}
