export const CATEGORIES = [
  'Certificate',
  'Registration',
  'Payment',
  'Venue',
  'Schedule',
  'Technical Support',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type QueryCategory = Category | 'Unclassified';

export const COMMITTEE_BY_CATEGORY: Record<Category, string> = {
  Certificate: 'Certificate Committee',
  Registration: 'Registration Committee',
  Payment: 'Finance Committee',
  Venue: 'Logistics Committee',
  Schedule: 'Scheduling Committee',
  'Technical Support': 'Technical Support Team',
};

export const CONFIDENCE_THRESHOLD = 50;

export type ReviewStatus = 'Auto-Classified' | 'Needs Review' | 'Reviewed';

export type ResolutionStatus = 'Pending' | 'Resolved';

export interface QueryRecord {
  id: string;
  participantName: string;
  participantEmail: string | null;
  registrationId: string | null;
  eventName: string;
  description: string;
  predictedCategory: QueryCategory | null;
  confidence: number | null;
  finalCategory: QueryCategory;
  committee: string;
  reviewStatus: ReviewStatus;
  resolutionStatus: ResolutionStatus;
  suggestedResponse: string | null;
  organizerResponse?: string | null;
  responseSource?: "Automatic FAQ" | "Manual" | null;
  responseVersion?: number;
  responseFaqId?: number | null;
  respondedAt?: string | null;
  hasOwner?: boolean;
  createdAt: string | null;
}

export interface ClassifyPayload {
  participantName: string;
  participantEmail: string;
  registrationId: string;
  eventName: string;
  description: string;
}

export interface ClassifyResult {
  id: string;
  predictedCategory: QueryCategory | null;
  confidence: number | null;
  finalCategory: QueryCategory | null;
  committee: string | null;
  reviewStatus: ReviewStatus;
  suggestedResponse: string | null;
}

export interface DashboardStats {
  totalQueries: number;
  pendingQueries: number;
  resolvedQueries: number;
  needsReview: number;
  categoryDistribution: { category: QueryCategory; count: number }[];
  recentQueries: QueryRecord[];
  resolutionRate: number;
  autoClassificationRate: number;
}

export interface AnalyticsData {
  categoryDistribution: { category: QueryCategory; count: number }[];
  pendingVsResolved: { pending: number; resolved: number };
  autoVsManual: { automatic: number; manualReview: number };
}

export interface ModelEvaluation {
  testDatasetSize: number;
  correctPredictions: number;
  overallAccuracy: number;
  macroF1Score: number;
  automaticPredictionAccuracy: number;
  automationCoverage: number;
  confidenceThreshold: number;
}

export const HISTORICAL_MODEL_EVALUATION: ModelEvaluation = {
  testDatasetSize: 30,
  correctPredictions: 26,
  overallAccuracy: 86.67,
  macroF1Score: 86.57,
  automaticPredictionAccuracy: 93.75,
  automationCoverage: 53.33,
  confidenceThreshold: 50,
};


export interface Account {
  id: number;
  name: string;
  email: string;
  role: 'PARTICIPANT' | 'ADMIN';
}
export interface ParticipantQuery {
  id: string;
  eventName: string;
  registrationId: string | null;
  description: string;
  resolutionStatus: ResolutionStatus;
  organizerResponse: string | null;
  responseSource?: "Automatic FAQ" | "Manual" | null;
  responseVersion?: number;
  respondedAt: string | null;
  createdAt: string | null;
}

export interface EventFAQ {
  id: number;
  eventName: string;
  category: Category;
  question: string;
  answer: string;
  approved: boolean;
  autoReplyEnabled: boolean;
}
export type FAQInput = Omit<EventFAQ, 'id'>;

export interface ResponseHistoryEntry {
  version: number;
  response: string;
  source: 'Automatic FAQ' | 'Manual';
  faqId: number | null;
  authorName: string | null;
  action: 'Published' | 'Edited' | 'Imported';
  publishedAt: string | null;
  emailStatus?: 'Queued' | 'Sending' | 'Sent' | 'Skipped' | 'Failed' | 'Unknown' | null;
  emailAttempts?: number;
  emailError?: string | null;
  emailSentAt?: string | null;
}
