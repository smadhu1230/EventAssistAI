import type {
  Account,
  ResponseHistoryEntry,
  EventFAQ,
  FAQInput,
  ParticipantQuery,
  AnalyticsData,
  ClassifyPayload,
  ClassifyResult,
  DashboardStats,
  QueryRecord,
  ResolutionStatus,
} from '../types';

/**
 * Centralized API service for the EventAssist AI Java REST backend
 * (Core Java + JDBC + MySQL + Multinomial Naive Bayes classifier).
 *
 * All URLs are relative and must be proxied to the Java API server
 * (e.g. via a dev-server proxy or a reverse proxy in production).
 * Configure the proxy target in vite.config.ts / hosting environment.
 */

const API_BASE = '/api';
const REQUEST_TIMEOUT_MS = 8000;

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-EventAssist-Request': '1',
        ...(options.headers ?? {}),
      },
    });

    if (!response.ok) {
      if (response.status === 401 && !path.startsWith('/auth/')) {
        window.dispatchEvent(new Event('eventassist-session-expired'));
      }
      let message = `Request failed with status ${response.status}`;
      try {
        const body = (await response.json()) as { message?: string; error?: string };
        if (body.message ?? body.error) {
          message = body.message ?? body.error ?? message;
        }
      } catch {
        // response body was not JSON — keep the generic message
      }
      throw new ApiError(message, response.status);
    }

    if (!response.headers.get('content-type')?.includes('application/json')) {
      throw new ApiError('The Java backend did not return JSON.');
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('The request to the backend timed out. Please try again.');
    }
    throw new ApiError(
      'Unable to reach the EventAssist AI backend. Is the Java API server running?',
    );
  } finally {
    clearTimeout(timeout);
  }
}

export interface QueryListFilters {
  search?: string;
  category?: string;
  reviewStatus?: string;
  resolutionStatus?: string;
}

function toSearchParams(filters: QueryListFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.category && filters.category !== 'All') params.set('category', filters.category);
  if (filters.reviewStatus && filters.reviewStatus !== 'All') {
    params.set('reviewStatus', filters.reviewStatus);
  }
  if (filters.resolutionStatus && filters.resolutionStatus !== 'All') {
    params.set('resolutionStatus', filters.resolutionStatus);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const api = {
  getFAQs(): Promise<{ faqs: EventFAQ[] }> {
    return request('/faqs');
  },
  saveFAQ(input: FAQInput, id?: number): Promise<EventFAQ> {
    return request(id === undefined ? '/faqs' : `/faqs/${id}`, {
      method: 'POST',
      body: JSON.stringify({ ...input, approved: String(input.approved), autoReplyEnabled: String(input.autoReplyEnabled) }),
    });
  },
  me(): Promise<Account> {
    return request<Account>('/auth/me');
  },
  login(email: string, password: string): Promise<Account> {
    return request<Account>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  },
  register(name: string, email: string, password: string): Promise<Account> {
    return request<Account>('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
  },
  logout(): Promise<{ status: string }> {
    return request('/auth/logout', { method: 'POST', body: '{}' });
  },
  myQueries(): Promise<{ queries: ParticipantQuery[] }> {
    return request('/queries');
  },
  submitOwn(payload: { eventName: string; registrationId: string; description: string }): Promise<ParticipantQuery> {
    return request('/queries/classify', { method: 'POST', body: JSON.stringify(payload) });
  },
  retryEmail(id: string, version: number): Promise<{ history: ResponseHistoryEntry[] }> {
    return request(`/queries/${encodeURIComponent(id)}/retry-email`, {
      method: 'POST', body: JSON.stringify({ version: String(version) }),
    });
  },
  getResponseHistory(id: string): Promise<{ history: ResponseHistoryEntry[] }> {
    return request(`/queries/${encodeURIComponent(id)}/history`);
  },
  editReply(id: string, response: string, expectedVersion: number): Promise<QueryRecord> {
    return request(`/queries/${encodeURIComponent(id)}/edit-reply`, {
      method: 'POST', body: JSON.stringify({ response, expectedVersion: String(expectedVersion) }),
    });
  },
  publishReply(id: string, response: string): Promise<QueryRecord> {
    return request(`/queries/${encodeURIComponent(id)}/reply`, { method: 'POST', body: JSON.stringify({ response }) });
  },
  health(): Promise<{ status: string }> {
    return request<{ status: string }>('/health');
  },

  getStats(): Promise<DashboardStats> {
    return request<DashboardStats>('/stats');
  },

  getAnalytics(): Promise<AnalyticsData> {
    return request<AnalyticsData>('/analytics');
  },

  getQueries(filters: QueryListFilters = {}): Promise<{ queries: QueryRecord[] }> {
    return request<{ queries: QueryRecord[] }>(`/queries${toSearchParams(filters)}`);
  },

  getQuery(id: string): Promise<QueryRecord> {
    return request<QueryRecord>(`/queries/${encodeURIComponent(id)}`);
  },

  classify(payload: ClassifyPayload): Promise<ClassifyResult> {
    return request<ClassifyResult>('/queries/classify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitReview(
    id: string,
    payload: { correctedCategory: string; reviewerNote?: string },
  ): Promise<QueryRecord> {
    return request<QueryRecord>(`/queries/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  resolveQuery(id: string, resolutionStatus: ResolutionStatus = 'Resolved'): Promise<QueryRecord> {
    return request<QueryRecord>(`/queries/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolutionStatus }),
    });
  },
};
