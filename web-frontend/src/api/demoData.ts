import type { AnalyticsData, DashboardStats, QueryRecord } from '../types';

/**
 * Synthetic demonstration data, shown ONLY when the Java backend is not
 * reachable. Every page that uses it clearly labels it as demo data.
 * Do not mistake this for live backend output.
 */

function daysAgo(days: number, hours = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hours, 30, 0, 0);
  return d.toISOString();
}

export const DEMO_QUERIES: QueryRecord[] = [
  {
    id: 'QRY-1001',
    participantName: 'Aarav Menon',
    participantEmail: null,
    registrationId: null,
    eventName: 'TechNova 2025',
    description:
      'I received the participation certificate by email but my name is printed incorrectly. Could you please reissue it with the correct spelling?',
    predictedCategory: 'Certificate',
    confidence: 92.4,
    finalCategory: 'Certificate',
    committee: 'Certificate Committee',
    reviewStatus: 'Auto-Classified',
    resolutionStatus: 'Resolved',
    suggestedResponse:
      'Your corrected certificate has been reissued and sent to your registered email address.',
    createdAt: daysAgo(0, 9),
  },
  {
    id: 'QRY-1002',
    participantName: 'Priya Raghavan',
    participantEmail: null,
    registrationId: null,
    eventName: 'TechNova 2025',
    description:
      'My UPI payment for the workshop fee was debited twice but the registration portal still shows unpaid. Please confirm the refund status.',
    predictedCategory: 'Payment',
    confidence: 88.1,
    finalCategory: 'Payment',
    committee: 'Finance Committee',
    reviewStatus: 'Auto-Classified',
    resolutionStatus: 'Pending',
    suggestedResponse:
      'The duplicate payment will be refunded to the source account within 5-7 working days.',
    createdAt: daysAgo(0, 11),
  },
  {
    id: 'QRY-1003',
    participantName: 'Rahul Krishnan',
    participantEmail: null,
    registrationId: null,
    eventName: 'HackSprint Hackathon',
    description:
      'Will the closing ceremony on Sunday start at 4 PM or 5 PM? The poster and the email mention different timings.',
    predictedCategory: 'Schedule',
    confidence: 74.6,
    finalCategory: 'Schedule',
    committee: 'Scheduling Committee',
    reviewStatus: 'Auto-Classified',
    resolutionStatus: 'Resolved',
    suggestedResponse:
      'The closing ceremony starts at 5 PM. The poster has been corrected. Thank you for pointing it out.',
    createdAt: daysAgo(1, 14),
  },
  {
    id: 'QRY-1004',
    participantName: 'Sneha Iyer',
    participantEmail: null,
    registrationId: null,
    eventName: 'DesignVerse Workshop',
    description:
      'I registered a friend along with me by mistake and now the same ticket appears twice under my name. Please merge or cancel the extra ticket.',
    predictedCategory: 'Registration',
    confidence: 41.2,
    finalCategory: 'Registration',
    committee: 'Registration Committee',
    reviewStatus: 'Reviewed',
    resolutionStatus: 'Resolved',
    suggestedResponse: null,
    createdAt: daysAgo(1, 16),
  },
  {
    id: 'QRY-1005',
    participantName: 'Vikram Desai',
    participantEmail: null,
    registrationId: null,
    eventName: 'HackSprint Hackathon',
    description:
      'The team portal shows my teammate as pending even though she completed registration yesterday. Could you check her entry in the system?',
    predictedCategory: 'Registration',
    confidence: 58.9,
    finalCategory: 'Registration',
    committee: 'Registration Committee',
    reviewStatus: 'Auto-Classified',
    resolutionStatus: 'Pending',
    suggestedResponse:
      'Your teammate’s registration has been confirmed and the portal now shows her as active.',
    createdAt: daysAgo(2, 10),
  },
  {
    id: 'QRY-1006',
    participantName: 'Meera Nair',
    participantEmail: null,
    registrationId: null,
    eventName: 'Cultural Fiesta',
    description:
      'Is there a designated parking area near Gate 3 for participants arriving by two-wheeler during the evening program?',
    predictedCategory: null,
    confidence: null,
    finalCategory: 'Venue',
    committee: 'Logistics Committee',
    reviewStatus: 'Reviewed',
    resolutionStatus: 'Resolved',
    suggestedResponse: null,
    createdAt: daysAgo(2, 13),
  },
  {
    id: 'QRY-1007',
    participantName: 'Aditya Rao',
    participantEmail: null,
    registrationId: null,
    eventName: 'Cultural Fiesta',
    description:
      'The Wi-Fi in the green room keeps disconnecting every few minutes and we cannot upload our performance backup files.',
    predictedCategory: 'Technical Support',
    confidence: 81.5,
    finalCategory: 'Technical Support',
    committee: 'Technical Support Team',
    reviewStatus: 'Auto-Classified',
    resolutionStatus: 'Pending',
    suggestedResponse:
      'A network engineer has been assigned and the access point in the green room will be restarted shortly.',
    createdAt: daysAgo(3, 9),
  },
  {
    id: 'QRY-1008',
    participantName: 'Lakshmi Balan',
    participantEmail: null,
    registrationId: null,
    eventName: 'TechNova 2025',
    description:
      'Will the valedictory function and prize distribution happen in the main auditorium or the seminar hall complex?',
    predictedCategory: 'Venue',
    confidence: 63.7,
    finalCategory: 'Venue',
    committee: 'Logistics Committee',
    reviewStatus: 'Auto-Classified',
    resolutionStatus: 'Resolved',
    suggestedResponse:
      'The valedictory function will be held in the main auditorium from 4 PM onwards.',
    createdAt: daysAgo(3, 15),
  },
  {
    id: 'QRY-1009',
    participantName: 'Karthik Subramanian',
    participantEmail: null,
    registrationId: null,
    eventName: 'DesignVerse Workshop',
    description:
      'I completed the payment through the college Collect app but the transaction shows pending from the bank side for two days now.',
    predictedCategory: 'Payment',
    confidence: 47.3,
    finalCategory: 'Payment',
    committee: 'Finance Committee',
    reviewStatus: 'Needs Review',
    resolutionStatus: 'Pending',
    suggestedResponse: null,
    createdAt: daysAgo(4, 11),
  },
  {
    id: 'QRY-1010',
    participantName: 'Ananya Pillai',
    participantEmail: null,
    registrationId: null,
    eventName: 'Cultural Fiesta',
    description:
      'Could you please let me know whether solo dance participants should report to the backstage area or the main stage for verification?',
    predictedCategory: 'Schedule',
    confidence: 44.8,
    finalCategory: 'Schedule',
    committee: 'Scheduling Committee',
    reviewStatus: 'Needs Review',
    resolutionStatus: 'Pending',
    suggestedResponse: null,
    createdAt: daysAgo(4, 17),
  },
  {
    id: 'QRY-1011',
    participantName: 'Rohit Varma',
    participantEmail: null,
    registrationId: null,
    eventName: 'HackSprint Hackathon',
    description:
      'My certificate download link from the portal expires immediately after one click. Could you extend its validity or generate a permanent link?',
    predictedCategory: 'Certificate',
    confidence: 77.2,
    finalCategory: 'Certificate',
    committee: 'Certificate Committee',
    reviewStatus: 'Auto-Classified',
    resolutionStatus: 'Pending',
    suggestedResponse: null,
    createdAt: daysAgo(5, 10),
  },
  {
    id: 'QRY-1012',
    participantName: 'Divya Chandran',
    participantEmail: null,
    registrationId: null,
    eventName: 'DesignVerse Workshop',
    description:
      'The design software licence key shared before the workshop is not activating on my laptop and support tickets have not been answered.',
    predictedCategory: 'Technical Support',
    confidence: 85.4,
    finalCategory: 'Technical Support',
    committee: 'Technical Support Team',
    reviewStatus: 'Auto-Classified',
    resolutionStatus: 'Resolved',
    suggestedResponse:
      'A fresh licence key has been issued to your registered email and is valid for 30 days.',
    createdAt: daysAgo(5, 12),
  },
];

export function getDemoStats(): DashboardStats {
  const total = DEMO_QUERIES.length;
  const resolved = DEMO_QUERIES.filter((q) => q.resolutionStatus === 'Resolved').length;
  const pending = total - resolved;
  const needsReview = DEMO_QUERIES.filter((q) => q.reviewStatus === 'Needs Review').length;
  const autoClassified = DEMO_QUERIES.filter(
    (q) => q.reviewStatus === 'Auto-Classified',
  ).length;

  const distribution = ([
    'Certificate',
    'Registration',
    'Payment',
    'Venue',
    'Schedule',
    'Technical Support',
  ] as const).map((category) => ({
    category,
    count: DEMO_QUERIES.filter((q) => q.finalCategory === category).length,
  }));

  return {
    totalQueries: total,
    pendingQueries: pending,
    resolvedQueries: resolved,
    needsReview,
    categoryDistribution: distribution,
    recentQueries: DEMO_QUERIES.slice(0, 6),
    resolutionRate: total ? (resolved / total) * 100 : 0,
    autoClassificationRate: total ? (autoClassified / total) * 100 : 0,
  };
}

export function getDemoAnalytics(): AnalyticsData {
  const stats = getDemoStats();
  const automatic = DEMO_QUERIES.filter((q) => q.reviewStatus === 'Auto-Classified').length;
  const manual = stats.totalQueries - automatic;

  return {
    categoryDistribution: stats.categoryDistribution,
    pendingVsResolved: {
      pending: stats.pendingQueries,
      resolved: stats.resolvedQueries,
    },
    autoVsManual: { automatic, manualReview: manual },
  };
}
