import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Eraser,
  Lightbulb,
  Loader2,
  Send,
  ShieldQuestion,
  Users,
} from 'lucide-react';
import { Card, PageHeader } from '../components/ui';
import { api, ApiError } from '../api/apiService';
import {
  type ClassifyPayload,
  type ClassifyResult,
} from '../types';
interface SubmitState {
  phase: 'idle' | 'loading' | 'success' | 'error';
  result: ClassifyResult | null;
  errorMessage: string | null;
}

const EMPTY_FORM: ClassifyPayload = {
  participantName: '',
  participantEmail: '',
  registrationId: '',
  eventName: '',
  description: '',
};

export function SubmitQuery({ onSubmitted }: { onSubmitted?: () => void }) {
  const [form, setForm] = useState<ClassifyPayload>(EMPTY_FORM);
  const [state, setState] = useState<SubmitState>({ phase: 'idle', result: null, errorMessage: null });

  const set = (key: keyof ClassifyPayload) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.participantName.trim() || !form.participantEmail.trim() || !form.eventName.trim() || !form.description.trim()) {
      setState({ phase: 'error', result: null, errorMessage: 'Please fill in all required fields before submitting.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.participantEmail.trim())) {
      setState({ phase: 'error', result: null, errorMessage: 'Enter a valid email address.' });
      return;
    }
    setState({ phase: 'loading', result: null, errorMessage: null });
    try {
      const result = await api.classify(form);
      setState({ phase: 'success', result, errorMessage: null });
      onSubmitted?.();
    } catch (err) {
      setState({
        phase: 'error',
        result: null,
        errorMessage:
          err instanceof ApiError
            ? err.message
            : 'Unable to reach the EventAssist AI backend. Please make sure the Java API server is running and try again.',
      });
    }
  };

  const handleClear = () => {
    setForm(EMPTY_FORM);
    setState({ phase: 'idle', result: null, errorMessage: null });
  };

  return (
    <>
      <PageHeader
        title="Submit Query"
        subtitle="Register a participant query and let the Naive Bayes classifier route it."
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="participant" className="mb-1.5 block text-sm font-medium text-slate-700">
                Participant Name *
              </label>
              <input
                id="participant"
                type="text"
                required
                maxLength={100}
                value={form.participantName}
                onChange={set('participantName')}
                placeholder="e.g. Aarav Menon"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors duration-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Registered Email Address *
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={form.participantEmail}
                onChange={set('participantEmail')}
                placeholder="participant@example.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors duration-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
              <p className="mt-1 text-xs text-slate-500">Used for organizer follow-up. Email ownership and registration are not verified.</p>
            </div>
            <div>
              <label htmlFor="event" className="mb-1.5 block text-sm font-medium text-slate-700">
                Event Name *
              </label>
              <input
                id="event"
                type="text"
                required
                maxLength={150}
                value={form.eventName}
                onChange={set('eventName')}
                placeholder="e.g. TechNova 2025"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors duration-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label htmlFor="registrationId" className="mb-1.5 block text-sm font-medium text-slate-700">
                Registration ID (Optional)
              </label>
              <input
                id="registrationId"
                type="text"
                maxLength={100}
                value={form.registrationId}
                onChange={set('registrationId')}
                placeholder="e.g. IEEE2026-1024"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors duration-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-slate-700">
                Query Description *
              </label>
              <textarea
                id="description"
                required
                maxLength={4000}
                value={form.description}
                onChange={set('description')}
                rows={5}
                placeholder="Describe the query in your own words, e.g. 'My certificate has a spelling mistake in my name…'"
                className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors duration-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                disabled={state.phase === 'loading'}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                {state.phase === 'loading' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Classifying…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Submit &amp; Classify
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={state.phase === 'loading'}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50"
              >
                <Eraser className="h-4 w-4" />
                Clear
              </button>
            </div>
            {state.phase === 'error' && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <p className="text-sm text-red-700">{state.errorMessage}</p>
              </div>
            )}
          </form>
        </Card>

        <AIResultPanel state={state} />
      </div>
    </>
  );
}

function AIResultPanel({ state }: { state: SubmitState }) {
  const { phase, result } = state;

  if (phase === 'idle') {
    return (
      <Card className="flex flex-col items-center justify-center gap-4 border-dashed p-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
          <Bot className="h-7 w-7 text-blue-600" />
        </div>
        <div>
          <p className="text-base font-semibold text-slate-800">AI Classification Result</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
            Submit a query to see the prediction from the Java-based Multinomial Naive Bayes
            classifier.
          </p>
        </div>
        <div className="w-full rounded-xl bg-slate-50 px-4 py-3 text-left text-xs leading-relaxed text-slate-500">
          Predictions with confidence below 50%, and queries the model cannot classify, are
          automatically referred to the Manual Review queue by the backend.
        </div>
      </Card>
    );
  }

  if (phase === 'loading') {
    return (
      <Card className="flex flex-col items-center justify-center gap-4 p-10 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
        <div>
          <p className="text-base font-semibold text-slate-800">Classifying query…</p>
          <p className="mt-1 text-sm text-slate-500">
            The backend is preprocessing the text and running the Naive Bayes model.
          </p>
        </div>
      </Card>
    );
  }

  if (phase === 'error') {
    return (
      <Card className="flex flex-col items-center justify-center gap-4 border-red-200 bg-red-50/50 p-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100">
          <AlertTriangle className="h-7 w-7 text-red-600" />
        </div>
        <div>
          <p className="text-base font-semibold text-red-900">Classification failed</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-red-700">{state.errorMessage}</p>
        </div>
      </Card>
    );
  }

  // success — result is non-null in this branch
  const r = result!;
  const needsReview = r.reviewStatus === 'Needs Review';
  const lowConfidence = r.confidence !== null && r.confidence < 50;

  return (
    <Card className="flex flex-col p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-base font-semibold text-slate-900">AI Classification Result</p>
            <p className="text-xs text-slate-500">Live prediction from the Java backend</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {needsReview ? 'Needs Review' : 'Classified'}
        </span>
      </div>

      <div className="mt-5 space-y-4">
        <ResultRow label="Query ID">{r.id}</ResultRow>
        <ResultRow label="Predicted Category">
          {r.predictedCategory ? (
            r.predictedCategory
          ) : (
            <span className="italic text-slate-400">Not classified by model</span>
          )}
        </ResultRow>

        <ResultRow label="Model Confidence">
          {r.confidence !== null ? (
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                <span
                  className={`block h-full rounded-full ${r.confidence >= 50 ? 'bg-blue-600' : 'bg-purple-500'}`}
                  style={{ width: `${Math.round(r.confidence)}%` }}
                />
              </span>
              <span className="font-semibold">{r.confidence.toFixed(1)}%</span>
            </span>
          ) : (
            <span className="italic text-slate-400">No confidence score</span>
          )}
        </ResultRow>

        <ResultRow label="Final Category">
          {r.finalCategory ?? <span className="italic text-slate-400">Pending review</span>}
        </ResultRow>

        <ResultRow label="Assigned Committee">
          {r.committee ?? (
            <span className="italic text-slate-400">Assigned after review</span>
          )}
        </ResultRow>

        <ResultRow label="Review Status">
          {needsReview ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700 ring-1 ring-inset ring-purple-600/20">
              <ShieldQuestion className="h-3.5 w-3.5" />
              Referred for Manual Review
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {r.reviewStatus}
            </span>
          )}
        </ResultRow>

        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Lightbulb className="h-3.5 w-3.5" />
            Suggested Response
          </p>
          <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
            {r.suggestedResponse ?? (
              <span className="italic text-amber-700/70">
                No FAQ suggestion available — this query will be answered by the committee during
                review.
              </span>
            )}
          </div>
        </div>

        {needsReview && (
          <div className="flex items-start gap-2.5 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3">
            <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
            <p className="text-sm text-purple-800">
              {lowConfidence
                ? 'The model confidence is below the 50% threshold, so this query has been referred for manual review.'
                : 'The model could not classify this query confidently, so it has been referred for manual review.'}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

function ResultRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <span className="text-sm font-medium text-slate-900">{children}</span>
    </div>
  );
}
