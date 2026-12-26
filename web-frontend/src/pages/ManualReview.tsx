import { useMemo, useState } from 'react';
import { CheckCircle2, Loader2, Search, ShieldQuestion } from 'lucide-react';
import { Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';
import { CategoryCell, ConfidenceCell } from '../components/queryBadges';
import { SourceBadge } from './Dashboard';
import { useQueries } from '../api/useBackendData';
import { api, ApiError } from '../api/apiService';
import { CATEGORIES, COMMITTEE_BY_CATEGORY, type Category } from '../types';

export function ManualReview() {
  const { data, loading, error, source, reload } = useQueries();
  const [search, setSearch] = useState('');
  const [corrections, setCorrections] = useState<Record<string, Category>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [submittedIds, setSubmittedIds] = useState<Record<string, 'ok' | 'error'>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const reviewItems = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.filter((item) => {
      if (item.reviewStatus !== 'Needs Review' || item.resolutionStatus === 'Resolved') return false;
      if (!q) return true;
      return `${item.id} ${item.participantName} ${item.eventName} ${item.description} ${item.participantEmail ?? ''} ${item.registrationId ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [data, search]);

  const handleSubmit = async (id: string) => {
    const corrected = corrections[id];
    if (!corrected) return;
    setSubmittingId(id);
    setActionError(null);
    try {
      await api.submitReview(id, { correctedCategory: corrected });
      setSubmittedIds((s) => ({ ...s, [id]: 'ok' }));
      reload();
    } catch (err) {
      setSubmittedIds((s) => ({ ...s, [id]: 'error' }));
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Unable to submit the correction to the backend. Please try again.',
      );
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader title="Manual Review" subtitle="Loading review queue…" />
        <LoadingState label="Loading queries needing review…" />
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <PageHeader title="Manual Review" subtitle="Queries referred by the classifier." />
        <ErrorState message={error ?? 'No data available.'} onRetry={reload} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Manual Review"
        subtitle="Queries the model could not classify above the 50% confidence threshold. Confirm or correct the category — the original AI prediction is preserved."
        badge={<SourceBadge source={source} />}
      />
      {source === 'demo' && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">Demo data.</span> The Java backend is not reachable, so
          these are built-in demonstration records. Corrections cannot be saved until the backend is
          connected.
        </div>
      )}

      {actionError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      <div className="relative mb-5 max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search review queue…"
          className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      {reviewItems.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Review queue is clear"
          message="There are no queries waiting for manual review right now. New queries the model cannot classify confidently will appear here."
        />
      ) : (
        <div className="space-y-4">
          {reviewItems.map((q) => {
            const selected = corrections[q.id];
            const state = submittedIds[q.id];
            return (
              <Card key={q.id} className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 ring-1 ring-inset ring-purple-600/20">
                        {q.id}
                      </span>
                      <span className="text-sm font-medium text-slate-900">{q.participantName}</span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500">{q.eventName}</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{q.description}</p>
                    <p className="mt-1 break-all text-xs text-slate-500">
                      Email (unverified): {q.participantEmail ?? 'Not provided'} · Registration ID: {q.registrationId ?? 'Not provided'}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        Model prediction:
                        <CategoryCell category={q.predictedCategory} />
                      </span>
                      <span className="flex items-center gap-1.5 text-slate-500">
                        Confidence:
                        <ConfidenceCell confidence={q.confidence} />
                      </span>
                      <span className="text-slate-400">
                        Original AI prediction is preserved when a correction is submitted.
                      </span>
                    </div>
                  </div>

                  <div className="w-full shrink-0 space-y-3 lg:w-72">
                    <label
                      htmlFor={`category-${q.id}`}
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
                    >
                      Correct category
                    </label>
                    <select
                      id={`category-${q.id}`}
                      value={selected ?? ''}
                      onChange={(e) =>
                        setCorrections((c) => ({ ...c, [q.id]: e.target.value as Category }))
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors duration-200 focus:border-blue-500"
                    >
                      <option value="" disabled>
                        Select the correct category…
                      </option>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] leading-relaxed text-slate-400">
                      Assigns to{' '}
                      <span className="font-medium text-slate-600">
                        {selected ? committeeFor(selected) : 'the corresponding committee'}
                      </span>
                      .
                    </p>
                    <button
                      onClick={() => handleSubmit(q.id)}
                      disabled={source === 'demo' || !selected || submittingId === q.id || state === 'ok'}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submittingId === q.id ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Submitting…
                        </>
                      ) : (
                        <>
                          <ShieldQuestion className="h-4 w-4" />
                          {state === 'ok' ? 'Correction submitted' : 'Submit Correction'}
                        </>
                      )}
                    </button>
                    {state === 'ok' && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Sent to the backend successfully.
                      </p>
                    )}
                    {state === 'error' && (
                      <p className="text-xs font-medium text-red-600">
                        Submission failed — please check the backend connection and retry.
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

function committeeFor(category: Category): string {
  return COMMITTEE_BY_CATEGORY[category] ?? 'Unassigned';
}
