import { Badge } from './ui';
import type { QueryCategory, ReviewStatus, ResolutionStatus } from '../types';

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  if (status === 'Needs Review') {
    return (
      <Badge color="purple">
        <ShieldIcon /> Needs Review
      </Badge>
    );
  }
  if (status === 'Reviewed') {
    return (
      <Badge color="blue">
        <CheckIcon /> Reviewed
      </Badge>
    );
  }
  return (
    <Badge color="gray">
      <BotIcon /> Auto-Classified
    </Badge>
  );
}

export function ResolutionBadge({ status }: { status: ResolutionStatus }) {
  return status === 'Resolved' ? (
    <Badge color="green">
      <CheckIcon /> Resolved
    </Badge>
  ) : (
    <Badge color="orange">
      <ClockIcon /> Pending
    </Badge>
  );
}

export function ConfidenceCell({ confidence }: { confidence: number | null }) {
  if (confidence === null) {
    return <span className="text-xs italic text-slate-400">Not classified</span>;
  }
  const pct = Math.round(confidence);
  const color =
    pct >= 50 ? 'bg-blue-600' : 'bg-purple-500';
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium text-slate-600">{pct}%</span>
    </div>
  );
}

export function CategoryCell({ category }: { category: QueryCategory | null }) {
  if (!category) {
    return <span className="text-xs italic text-slate-400">Not classified</span>;
  }
  const style =
    category === 'Unclassified'
      ? 'bg-slate-100 text-slate-600 ring-slate-300'
      : category === 'Technical Support'
      ? 'bg-purple-50 text-purple-700 ring-purple-600/20'
      : category === 'Payment'
        ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
        : category === 'Certificate'
          ? 'bg-blue-50 text-blue-700 ring-blue-600/20'
          : category === 'Venue'
            ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
            : category === 'Schedule'
              ? 'bg-red-50 text-red-700 ring-red-600/20'
              : 'bg-cyan-50 text-cyan-700 ring-cyan-600/20';
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}>
      {category}
    </span>
  );
}

function ShieldIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function BotIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}
