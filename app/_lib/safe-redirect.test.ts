import { safeRedirectPath } from './safe-redirect';

const PET_ID = '0b7c1f0e-8a3e-4c1e-9f7a-2d4b6a8c0e12';

describe('safeRedirectPath', () => {
  it.each([
    `/pet/adoption?id=${PET_ID}`,
    `/pet/adoption?id=${PET_ID}#x`,
  ])('keeps the same-site path %s', (path) => {
    expect(safeRedirectPath(path)).toBe(path);
  });

  it.each([
    ['protocol-relative URL', '//evil.com'],
    ['slash and backslash', '/\\evil.com'],
    ['leading backslash', '\\evil.com'],
    ['absolute URL', 'https://evil.com'],
    ['javascript URL', 'javascript:alert(1)'],
    ['dot segments that end as //', '/x/..//evil.com'],
    ['single dot segment that ends as //', '/.//evil.com'],
    ['tab inside the slashes', '/\t/evil.com'],
    ['auth route', '/auth/login'],
    ['auth route with its own redirect', '/auth/login?redirect=//evil.com'],
    ['empty text', ''],
    ['undefined', undefined],
    ['repeated parameter', ['/a', '/b']],
  ])('returns / for %s', (_label, raw) => {
    expect(safeRedirectPath(raw)).toBe('/');
  });

  it('keeps an encoded double slash as a path of the site', () => {
    expect(safeRedirectPath('/%2F%2Fevil.com')).toBe('/%2F%2Fevil.com');
  });
});
