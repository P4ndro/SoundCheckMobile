import { config } from './config';

const TIMEOUT_MS = 15_000;

/** What the API reported, in its one error shape. Status 0 means the server could not be reached. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
    readonly requestId?: string,
  ) {
    super(message);
  }
}

type TokenGetter = () => Promise<string | null>;

let getToken: TokenGetter = async () => null;

/** Set once by the sign-in layer, so every request carries the current token. */
export function setTokenGetter(getter: TokenGetter) {
  getToken = getter;
}

type ErrorBody = { code?: string; message?: string; details?: unknown; requestId?: string };

function errorOf(data: unknown): ErrorBody | undefined {
  if (typeof data !== 'object' || data === null || !('error' in data)) return undefined;
  const { error } = data;
  return typeof error === 'object' && error !== null ? error : undefined;
}

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal };

/** One call to our API. A Blob body is sent as it is (pictures); anything else as JSON. Resolves with the JSON answer, or throws an ApiError. */
export async function api<T>(path: string, { method = 'GET', body, signal }: Options = {}): Promise<T> {
  const token = await getToken();

  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  signal?.addEventListener('abort', () => timeout.abort());

  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}/api${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': body instanceof Blob ? body.type : 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body),
      signal: timeout.signal,
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Cannot reach the server. Check your connection.');
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = errorOf(data);
    throw new ApiError(response.status, error?.code ?? 'unknown', error?.message ?? 'Something went wrong.', error?.details, error?.requestId);
  }
  return data as T;
}
