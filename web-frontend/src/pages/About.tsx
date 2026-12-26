import {
  BookOpenCheck,
  Bot,
  Brain,
  CheckCircle2,
  Database,
  FileCode2,
  Gauge,
  LayoutTemplate,
  Lightbulb,
  MessageSquareText,
  Network,
  ShieldQuestion,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Card, PageHeader } from '../components/ui';

const PIPELINE = [
  {
    icon: MessageSquareText,
    title: 'Natural Language Preprocessing',
    text: 'Query text is cleaned and tokenized in Java — lowercasing, stop-word removal and stemming — before features are extracted.',
  },
  {
    icon: Brain,
    title: 'Multinomial Naive Bayes Classifier',
    text: 'A custom classifier implemented in Core Java assigns the query to one of six categories using word-frequency features learned from labelled training queries.',
  },
  {
    icon: Gauge,
    title: 'Confidence-Based Routing',
    text: 'Predictions scoring at or above 50% confidence are routed automatically to the matching committee. Anything below the threshold — or unclassifiable — is referred for manual review.',
  },
  {
    icon: ShieldQuestion,
    title: 'Human Review',
    text: 'Organizers confirm or correct referred queries. The original AI prediction is always preserved alongside the final decision.',
  },
  {
    icon: Lightbulb,
    title: 'FAQ-Based Suggestions',
    text: 'For common topics the system suggests a ready-made response from a curated FAQ bank, helping committees answer faster.',
  },
  {
    icon: Database,
    title: 'MySQL Persistence',
    text: 'Queries, predictions, corrections and resolution status are stored in MySQL and accessed through JDBC.',
  },
];

export function About() {
  return (
    <>
      <PageHeader
        title="About Project"
        subtitle="How EventAssist AI classifies and routes event queries."
      />

      <Card className="overflow-hidden">
        <div className="bg-[#0B1F3A] px-6 py-8 text-white sm:px-10 sm:py-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">EventAssist AI</h2>
              <p className="text-sm text-slate-300">Intelligent Event Query Management System</p>
            </div>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300">
            EventAssist AI is a machine learning based event help desk. Participants submit queries
            about certificates, registration, payments, venue, schedule or technical support, and the
            system classifies each query, routes it to the responsible committee, and tracks it through
            to resolution — stepping in with human review whenever the model is not confident.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 sm:p-10 lg:grid-cols-3">
          {PIPELINE.map((step, i) => (
            <div
              key={step.title}
              className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5 transition-shadow duration-200 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <step.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Step {i + 1}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.text}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Network className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Technology Stack</h3>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600">
            <TechItem>
              <strong className="font-semibold text-slate-800">Backend:</strong> Core Java with a
              custom Multinomial Naive Bayes classifier, JDBC for data access and MySQL for
              persistence, exposed as a REST API.
            </TechItem>
            <TechItem>
              <strong className="font-semibold text-slate-800">Frontend:</strong> React with
              TypeScript and Tailwind CSS. This frontend was AI-assisted, while the custom Java
              machine learning backend was developed separately.
            </TechItem>
            <TechItem>
              <strong className="font-semibold text-slate-800">Integration:</strong> The dashboard
              talks to the Java REST API through a centralized API service using relative
              <code className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">/api</code>
              paths, so it works unchanged behind any reverse proxy.
            </TechItem>
          </ul>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Supported Categories</h3>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              'Certificate',
              'Registration',
              'Payment',
              'Venue',
              'Schedule',
              'Technical Support',
            ].map((c) => (
              <div
                key={c}
                className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                <span className="text-sm font-medium text-slate-800">{c}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
            Queries the model cannot assign confidently — below the 50% confidence threshold — are
            never guessed. They are flagged for manual review so an organizer makes the final call.
          </p>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <LayoutTemplate className="h-5 w-5" />
            </div>
            <p className="text-sm text-slate-600">
              Frontend demonstration build — connect the Java REST API to replace demo data with live
              classification results.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-[#0B1F3A] px-4 py-2 text-sm font-medium text-white">
            <FileCode2 className="h-4 w-4 text-blue-300" />
            Developed by Madhumitha S.
          </div>
        </div>
      </Card>
    </>
  );
}

function TechItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <span>{children}</span>
    </li>
  );
}
