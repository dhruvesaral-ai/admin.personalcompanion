import type {
  Companion,
  CompanionLook,
  CompanionVoice,
  HealthStatus,
  OtpChannel,
  PlaygroundChatResponse,
  PlaygroundHistoryItem,
  SendOtpResponse,
  User,
  VerifyOtpResponse,
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const ACCESS_TOKEN_KEY = 'pc_admin_access_token';
const REFRESH_TOKEN_KEY = 'pc_admin_refresh_token';

export class ApiError extends Error {
  public readonly status: number;
  public readonly issues?: { path: (string | number)[]; message: string }[];

  constructor(
    status: number,
    message: string,
    issues?: { path: (string | number)[]; message: string }[],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }
}

export function getStoredTokens() {
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearStoredTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

let refreshPromise: Promise<string | null> | null = null;
let onAuthExpired: (() => void) | null = null;

export function registerAuthExpiredHandler(handler: () => void) {
  onAuthExpired = handler;
}

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          clearStoredTokens();
          return null;
        }
        const data = (await res.json()) as VerifyOtpResponse;
        setStoredTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as {
      error?: string;
      issues?: { path: (string | number)[]; message: string }[];
    };
    return new ApiError(res.status, body.error ?? `Request failed (${res.status})`, body.issues);
  } catch {
    return new ApiError(res.status, `Request failed (${res.status})`);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = true,
  allowRetry = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(
      0,
      'Cannot reach the API server. Make sure api.personalcompanion is running on port 4000.',
    );
  }

  if (res.status === 401 && auth && allowRetry) {
    const newAccessToken = await refreshAccessToken();
    if (newAccessToken) {
      return request<T>(path, options, auth, false);
    }
    clearStoredTokens();
    onAuthExpired?.();
  }

  if (!res.ok) {
    throw await parseError(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export const api = {
  health: () => request<HealthStatus>('/health', {}, false, false),

  auth: {
    sendOtp: (channel: OtpChannel, target: string) =>
      request<SendOtpResponse>(
        '/api/auth/send-otp',
        { method: 'POST', body: JSON.stringify({ channel, target }) },
        false,
        false,
      ),
    verifyOtp: (channel: OtpChannel, target: string, otp: string) =>
      request<VerifyOtpResponse>(
        '/api/auth/verify-otp',
        { method: 'POST', body: JSON.stringify({ channel, target, otp }) },
        false,
        false,
      ),
    logout: (refreshToken?: string | null) =>
      request<void>(
        '/api/auth/logout',
        { method: 'POST', body: JSON.stringify({ refreshToken: refreshToken ?? undefined }) },
        false,
        false,
      ),
    me: () => request<User>('/api/auth/me'),
  },

  looks: {
    list: () => request<CompanionLook[]>('/api/looks?includeInactive=true'),
    get: (id: string) => request<CompanionLook>(`/api/looks/${id}`),
    create: (payload: Record<string, unknown>) =>
      request<CompanionLook>('/api/looks', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id: string, payload: Record<string, unknown>) =>
      request<CompanionLook>(`/api/looks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    remove: (id: string) => request<void>(`/api/looks/${id}`, { method: 'DELETE' }),
  },

  voices: {
    list: () => request<CompanionVoice[]>('/api/voices?includeInactive=true'),
    get: (id: string) => request<CompanionVoice>(`/api/voices/${id}`),
    create: (payload: Record<string, unknown>) =>
      request<CompanionVoice>('/api/voices', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id: string, payload: Record<string, unknown>) =>
      request<CompanionVoice>(`/api/voices/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    remove: (id: string) => request<void>(`/api/voices/${id}`, { method: 'DELETE' }),
  },

  users: {
    list: () => request<User[]>('/api/users'),
    get: (id: string) => request<User>(`/api/users/${id}`),
    update: (id: string, payload: Record<string, unknown>) =>
      request<User>(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  },

  companions: {
    listByUser: (userId: string) =>
      request<Companion[]>(`/api/companions?userId=${encodeURIComponent(userId)}`),
  },

  playground: {
    chat: (payload: {
      voiceId: string;
      lookId?: string;
      message: string;
      history: PlaygroundHistoryItem[];
    }) =>
      request<PlaygroundChatResponse>('/api/playground/chat', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
};
