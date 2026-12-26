import {
  CheckCircle2,
  Clock3,
  Database,
  FlaskConical,
  Inbox,
  ShieldQuestion,
  TrendingUp,
} from 'lucide-react';
import { Card, ErrorState, LoadingState, PageHeader } from '../components/ui';
import { HorizontalBarChart } from '../components/charts';
import { CategoryCell, ResolutionBadge, ReviewStatusBadge } from '../components/queryBadges';
import { useDashboardData, type DataSource } from '../api/useBackendData';
import { CATEGORY_COLORS } from '../components/charts';
import type { Page } from './pages';

export function DemoBanner() {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <p className="text-sm text-amber-800">
        <span className="font-semibold">Demo data.</span> The Java backend is not reachable right
        now, so the figures below come from built-in demonstration data and are not live results.
      </p>
    </div>
  );
}

export function SourceBadge({ source }: { source: DataSource | null }) {
  if (source === 'backend') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <Database className="h-3.5 w-3.5" />
        Live backend data
      </span>
    );
  }
  if (source === 'demo') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
        <FlaskConical className="h-3.5 w-3.5" />
        Demo data
      </span>
    );
  }
  return null;
}

export function Dashboard({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const { data, loading, error, source, reload } = useDashboardData();

  if (loading) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Loading operational overview…" />
        <LoadingState label="Loading dashboard statistics…" />
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Operational overview of event queries." />
        <ErrorState
          message={error ?? 'No data available.'}
          onRetry={reload}
        />
      </>
    );
  }

  const cards = [
    {
      label: 'Total Queries',
      value: data.totalQueries,
      icon: Inbox,
      iconBg: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Pending Queries',
      value: data.pendingQueries,
      icon: Clock3,
      iconBg: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Resolved Queries',
      value: data.resolvedQueries,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Needing Review',
      value: data.needsReview,
      icon: ShieldQuestion,
      iconBg: 'bg-purple-50 text-purple-600',
    },
  ];

  const maxCat = Math.max(...data.categoryDistribution.map((c) => c.count), 1);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Operational overview of event queries."
        badge={<SourceBadge source={source} />}
      />
      {source === 'demo' && <DemoBanner />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{c.label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{c.value}</p>
              </div>
              <div className={`rounded-xl p-2.5 ${c.iconBg}`}>
                <c.icon className="h-5 w-5" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Category Distribution</h2>
          <p className="mb-4 mt-0.5 text-xs text-slate-500">Queries by final category</p>
          <HorizontalBarChart
            data={data.categoryDistribution.map((c) => ({ label: c.category, count: c.count }))}
            colorMap={CATEGORY_COLORS}
          />
        </Card>

        <Card className="p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Queries</h2>
              <p className="mt-0.5 text-xs text-slate-500">Latest submissions</p>
            </div>
            <button
              onClick={() => onNavigate('queries')}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-blue-600 transition-colors duration-200 hover:bg-blue-50"
            >
              View all
            </button>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {data.recentQueries.map((q) => (
              <div key={q.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {q.participantName}
                    <span className="ml-2 font-normal text-slate-400">{q.id}</span>
                  </p>
                  <p className="truncate text-xs text-slate-500">{q.description}</p>
                </div>
                <div className="hidden shrink-0 sm:block">
                  <CategoryCell category={q.finalCategory} />
                </div>
                <div className="shrink-0">
                  <ResolutionBadge status={q.resolutionStatus} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Resolution Rate</p>
              <p className="text-2xl font-bold text-slate-900">
                {data.resolutionRate.toFixed(1)}%
              </p>
            </div>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-700"
              style={{ width: `${data.resolutionRate}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {data.resolvedQueries} of {data.totalQueries} queries resolved
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600">
              <ShieldQuestion className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Automatic Classification Rate</p>
              <p className="text-2xl font-bold text-slate-900">
                {data.autoClassificationRate.toFixed(1)}%
              </p>
            </div>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-700"
              style={{ width: `${data.autoClassificationRate}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Handled automatically by the Naive Bayes model above the 50% confidence threshold
          </p>
        </Card>
      </div>
    </>
  );
}
