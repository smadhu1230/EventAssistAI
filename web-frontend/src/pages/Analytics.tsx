import { BarChart3, ClipboardCheck, Cpu, GitBranch, Layers, Target } from 'lucide-react';
import { Card, ErrorState, LoadingState, PageHeader } from '../components/ui';
import { CATEGORY_COLORS, DonutChart, HorizontalBarChart } from '../components/charts';
import { SourceBadge, DemoBanner } from './Dashboard';
import { useAnalyticsData } from '../api/useBackendData';
import { HISTORICAL_MODEL_EVALUATION } from '../types';

export function Analytics() {
  const { data, loading, error, source, reload } = useAnalyticsData();
  const evalData = HISTORICAL_MODEL_EVALUATION;

  if (loading) {
    return (
      <>
        <PageHeader title="Analytics" subtitle="Loading operational statistics…" />
        <LoadingState label="Loading analytics…" />
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <PageHeader title="Analytics" subtitle="Live statistics and historical model evaluation." />
        <ErrorState message={error ?? 'No data available.'} onRetry={reload} />
      </>
    );
  }

  const total = data.pendingVsResolved.pending + data.pendingVsResolved.resolved;
  const autoTotal = data.autoVsManual.automatic + data.autoVsManual.manualReview;

  const metrics = [
    {
      label: 'Overall Accuracy',
      value: `${evalData.overallAccuracy.toFixed(2)}%`,
      detail: `${evalData.correctPredictions} of ${evalData.testDatasetSize} test queries predicted correctly`,
      icon: Target,
    },
    {
      label: 'Macro F1-Score',
      value: `${evalData.macroF1Score.toFixed(2)}%`,
      detail: 'Average F1 across all six categories',
      icon: Layers,
    },
    {
      label: 'Automatic Prediction Accuracy',
      value: `${evalData.automaticPredictionAccuracy.toFixed(2)}%`,
      detail: 'Accuracy on queries auto-classified above the threshold',
      icon: Cpu,
    },
    {
      label: 'Automation Coverage',
      value: `${evalData.automationCoverage.toFixed(2)}%`,
      detail: 'Share of the test set the model classified automatically',
      icon: GitBranch,
    },
  ];

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Live operational statistics and historical model evaluation."
        badge={<SourceBadge source={source} />}
      />
      {source === 'demo' && <DemoBanner />}

      {/* Live operational statistics */}
      <section>
        <SectionTitle
          icon={<BarChart3 className="h-4 w-4" />}
          title="Live Operational Statistics"
          note="Computed from queries currently in the system"
        />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-6">
            <h3 className="text-sm font-semibold text-slate-900">Category-wise Query Distribution</h3>
            <p className="mb-5 mt-0.5 text-xs text-slate-500">By final category</p>
            <HorizontalBarChart
              data={data.categoryDistribution.map((c) => ({ label: c.category, count: c.count }))}
              colorMap={CATEGORY_COLORS}
            />
          </Card>

          <Card className="p-6">
            <h3 className="text-sm font-semibold text-slate-900">Pending vs Resolved</h3>
            <p className="mb-5 mt-0.5 text-xs text-slate-500">Resolution status split</p>
            <DonutChart
              segments={[
                { label: 'Resolved', value: data.pendingVsResolved.resolved, color: '#10b981' },
                { label: 'Pending', value: data.pendingVsResolved.pending, color: '#f59e0b' },
              ]}
              centerLabel="queries"
              centerValue={String(total)}
            />
          </Card>

          <Card className="p-6">
            <h3 className="text-sm font-semibold text-slate-900">Automatic vs Manual Review</h3>
            <p className="mb-5 mt-0.5 text-xs text-slate-500">Automatically accepted vs. reviewed or awaiting review</p>
            <DonutChart
              segments={[
                { label: 'Automatic (model)', value: data.autoVsManual.automatic, color: '#2563eb' },
                { label: 'Reviewed or awaiting review', value: data.autoVsManual.manualReview, color: '#9333ea' },
              ]}
              centerLabel="queries"
              centerValue={String(autoTotal)}
            />
          </Card>
        </div>
      </section>

      {/* Historical model evaluation */}
      <section className="mt-10">
        <SectionTitle
          icon={<ClipboardCheck className="h-4 w-4" />}
          title="Historical Model Evaluation"
          note="Offline test results from the trained Multinomial Naive Bayes classifier — not live data"
        />
        <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 text-sm leading-relaxed text-blue-900">
          These results come from a one-time offline evaluation on a held-out test dataset and do not
          change as new queries arrive. Live figures above reflect current operations.
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((m) => (
            <Card key={m.label} className="p-5">
              <div className="flex items-start justify-between">
                <p className="text-sm font-medium text-slate-500">{m.label}</p>
                <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
                  <m.icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{m.value}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{m.detail}</p>
            </Card>
          ))}
        </div>

        <Card className="mt-4 p-6">
          <h3 className="text-sm font-semibold text-slate-900">Evaluation Setup</h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <EvalTile label="Test Dataset" value={`${evalData.testDatasetSize} unseen synthetic queries`} />
            <EvalTile
              label="Correct Predictions"
              value={`${evalData.correctPredictions} of ${evalData.testDatasetSize}`}
            />
            <EvalTile label="Confidence Threshold" value={`${evalData.confidenceThreshold}%`} />
          </div>
        </Card>
      </section>
    </>
  );
}

function SectionTitle({
  icon,
  title,
  note,
}: {
  icon: React.ReactNode;
  title: string;
  note: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          {icon}
        </span>
        {title}
      </h2>
      <p className="mt-1 text-sm text-slate-500">{note}</p>
    </div>
  );
}

function EvalTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value}</p>
    </div>
  );
}
