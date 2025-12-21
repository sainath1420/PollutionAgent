// Token management utilities
export const getAccessToken = (): string | null => {
  if (typeof document === 'undefined') return null;
  const cookies = document.cookie.split(';');
  for (let cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === 'access_token') {
      return decodeURIComponent(value);
    }
  }
  return null;
};

export const setAccessToken = (token: string): void => {
  if (typeof document === 'undefined') return;
  document.cookie = `access_token=${encodeURIComponent(token)}; path=/; max-age=86400; SameSite=Lax`;
};

export const redirectToAuth = (): void => {
  window.location.href = '/auth/login';
};

// Session management utilities
export * from './session';

