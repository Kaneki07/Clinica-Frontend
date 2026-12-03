import { useEffect, useState } from 'react';
import { api, ApiError, getAuthToken, setAuthToken } from '../../lib/api';
import type { Role, Session, User } from '../../lib/types';

export const SESSION_KEY = 'clinica.session.v1';
export const LOGGED_OUT_KEY = 'clinica.logged-out-at';
const SESSION_EVENT = 'clinica:session-changed';

export function getSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.user?.id || !parsed.user.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setSession(user: User, token?: string | null): Session {
  const session: Session = {
    user,
    loginAt: new Date().toISOString(),
    token: token ?? getAuthToken() ?? undefined,
  };
  if (typeof window === 'undefined') return session;
  if (token) setAuthToken(token);
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new CustomEvent(SESSION_EVENT));
  return session;
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_KEY);
  setAuthToken(null);
  window.dispatchEvent(new CustomEvent(SESSION_EVENT));
}

/**
 * Valida la sesión contra el backend y actualiza el usuario cacheado.
 * El token se envía por cabecera (funciona en móviles donde la cookie de
 * terceros puede estar bloqueada). Si el backend responde 401 se limpia la
 * sesión local.
 */
export async function refreshSession(): Promise<Session | null> {
  try {
    const response = await api.get<{ user: User; token?: string }>('/auth/me');
    return setSession(response.user, response.token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearSession();
      return null;
    }
    return getSession();
  }
}

export async function logout(): Promise<void> {
  // Se limpia primero la sesión local para detener cualquier guard/redirección.
  clearSession();
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOGGED_OUT_KEY, String(Date.now()));
  }
  try {
    await api.post<void>('/auth/logout');
  } catch {
    // Aunque falle la petición, la sesión local ya está limpia.
  }
  if (typeof window !== 'undefined') {
    window.location.replace('/');
  }
}

export function useSession(): {
  session: Session | null;
  user: User | null;
  loading: boolean;
} {
  const [session, setSessionState] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const sync = () => {
      if (!active) return;
      setSessionState(getSession());
    };

    sync();
    window.addEventListener(SESSION_EVENT, sync);
    window.addEventListener('storage', sync);

    refreshSession()
      .then((nextSession) => {
        if (!active) return;
        setSessionState(nextSession);
        setLoading(false);

        if (!nextSession && window.location.pathname !== '/') {
          window.location.href = '/';
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.removeEventListener(SESSION_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { session, user: session?.user ?? null, loading };
}

export function hasRole(user: User | null, roles: Role[]): boolean {
  return !!user && roles.includes(user.role);
}
