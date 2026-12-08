const BASE = 'https://buddy.local';

export function safeRedirectPath(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return '/';

  let url: URL;
  try {
    url = new URL(raw, BASE);
  } catch {
    return '/';
  }

  if (url.origin !== BASE) return '/';
  if (!url.pathname.startsWith('/') || url.pathname.startsWith('//')) return '/';
  if (url.pathname.startsWith('/auth/')) return '/';

  return url.pathname + url.search + url.hash;
}

export function withRedirect(path: string, target: string): string {
  return `${path}?${new URLSearchParams({ redirect: target })}`;
}
