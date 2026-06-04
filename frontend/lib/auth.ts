// Client-side auth state. The backend issues a session token on sign-up/sign-in;
// we keep it (and the user's email) in localStorage and attach it to API calls.

const TOKEN_KEY = "prelegal_token";
const EMAIL_KEY = "prelegal_email";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getEmail(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(EMAIL_KEY);
}

export function setSession(token: string, email: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EMAIL_KEY, email);
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
}

/** fetch() with the Bearer token attached, for protected endpoints. */
export function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = getToken();
  return fetch(input, {
    ...init,
    headers: {
      ...init.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}
