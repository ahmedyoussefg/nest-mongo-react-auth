import type {
  AuthResponse,
  BackendErrorResponse,
  SigninPayload,
  SignupPayload,
  User,
} from '../types/auth';

export class ApiError extends Error {
  readonly statusCode: number;
  readonly messages: string[];

  constructor(statusCode: number, messages: string[]) {
    super(messages[0] ?? 'Request failed');
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.messages = messages;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  const baseUrl = configured && configured.length > 0 ? configured : 'http://localhost:3000';
  return baseUrl.replace(/\/+$/, '');
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const data = (await response.json()) as BackendErrorResponse;
    if (Array.isArray(data.message) && data.message.length > 0) {
      return new ApiError(response.status, data.message);
    }
    if (typeof data.message === 'string' && data.message.trim().length > 0) {
      return new ApiError(response.status, [data.message]);
    }
  } catch {
    // Non-JSON error response; fall through to generic status message.
  }

  return new ApiError(response.status, [
    response.statusText || `Request failed with status ${response.status}`,
  ]);
}

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, init);
  } catch {
    throw new ApiError(0, [
      'Unable to reach the server. Please make sure the backend is running.',
    ]);
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as T;
}

export function signup(payload: SignupPayload): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function signin(payload: SigninPayload): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/signin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function getMe(accessToken: string): Promise<User> {
  return requestJson<User>('/auth/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}
