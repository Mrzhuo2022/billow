import type {
  Subscription,
  ReminderRule,
  CreateSubscriptionInput,
  UpdateSubscriptionInput,
  AnalyticsSummary,
} from '@billow/types';

// Error types
export class APIError extends Error {
  constructor(
    public message: string,
    public status: number,
    public response?: unknown
  ) {
    super(message);
    this.name = 'APIError';
  }
}

// Auth token provider type
export type AuthTokenProvider = () => Promise<string | null | undefined>;

// Request options
export type RequestOptions = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
};

// API Client Class
export class APIClient {
  constructor(
    private baseURL: string,
    private getAuthToken: AuthTokenProvider
  ) {}

  private async request<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const token = await this.getAuthToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const url = `${this.baseURL}${path}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      // Handle 204 No Content
      if (response.status === 204) {
        return undefined as T;
      }

      const contentType = response.headers.get('content-type');
      const isJSON = contentType?.includes('application/json');

      if (!response.ok) {
        const errorData = isJSON ? await response.json().catch(() => null) : null;
        throw new APIError(
          errorData?.message || `Request failed with status ${response.status}`,
          response.status,
          errorData
        );
      }

      if (isJSON) {
        return response.json();
      }

      throw new APIError('Invalid response format', response.status);
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw new APIError(
        error instanceof Error ? error.message : 'Unknown error',
        0
      );
    }
  }

  // Subscriptions API
  subscriptions = {
    list: (signal?: AbortSignal): Promise<Subscription[]> =>
      this.request<{ data?: Subscription[] }>('/subscriptions', { signal }).then(
        (res) => res?.data ?? []
      ),

    get: (id: string, signal?: AbortSignal): Promise<Subscription> =>
      this.request<Subscription>(`/subscriptions/${id}`, { signal }),

    create: (input: CreateSubscriptionInput): Promise<Subscription> =>
      this.request<Subscription>('/subscriptions', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    update: (id: string, input: UpdateSubscriptionInput): Promise<Subscription> =>
      this.request<Subscription>(`/subscriptions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),

    delete: (id: string): Promise<void> =>
      this.request<void>(`/subscriptions/${id}`, {
        method: 'DELETE',
      }),
  };

  // Reminder Rules API
  reminderRules = {
    list: (subscriptionId?: string): Promise<ReminderRule[]> =>
      this.request<{ data?: ReminderRule[] }>(
        `/reminder-rules${subscriptionId ? `?subscriptionId=${subscriptionId}` : ''}`
      ).then((res) => res?.data ?? []),

    create: (
      subscriptionId: string,
      leadTimeDays: number,
      channels: string[]
    ): Promise<ReminderRule> =>
      this.request<ReminderRule>('/reminder-rules', {
        method: 'POST',
        body: JSON.stringify({ subscriptionId, leadTimeDays, channels }),
      }),

    delete: (id: string): Promise<void> =>
      this.request<void>(`/reminder-rules/${id}`, {
        method: 'DELETE',
      }),
  };

  // Analytics API
  analytics = {
    summary: (period: 'monthly' | 'yearly' = 'monthly'): Promise<AnalyticsSummary> =>
      this.request<AnalyticsSummary>(`/analytics/summary?period=${period}`),
  };
}
