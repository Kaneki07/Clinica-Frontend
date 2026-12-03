/**
 * Cliente HTTP del frontend.
 *
 * El backend habilita CORS para el origen del frontend y usa una cookie
 * httpOnly para la sesión, por eso todas las peticiones incluyen
 * `credentials: 'include'`.
 */

const rawBaseUrl =
  import.meta.env.PUBLIC_API_URL ?? 'http://localhost:4000/api';

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
export const TOKEN_KEY = 'clinica.token.v1';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Almacenamiento no disponible.
  }
}

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');
  const token = getAuthToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: 'include',
      headers,
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor. Verifica que el backend esté en línea.',
      0,
    );
  }

  if (!response.ok) {
    let details: unknown;
    let message = `Error ${response.status}: ${response.statusText}`;
    try {
      details = await response.json();
      if (
        details &&
        typeof details === 'object' &&
        'message' in details &&
        typeof (details as { message?: unknown }).message === 'string'
      ) {
        message = (details as { message: string }).message;
      }
    } catch {
      // Respuesta sin cuerpo JSON.
    }
    throw new ApiError(message, response.status, details);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  get<T>(path: string): Promise<T> {
    return request<T>(path);
  },
  post<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method: 'POST',
      body: JSON.stringify(body ?? {}),
    });
  },
  patch<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(body ?? {}),
    });
  },
  delete<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'DELETE' });
  },
};
