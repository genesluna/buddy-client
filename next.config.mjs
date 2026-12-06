import { dirname } from 'path';
import { fileURLToPath } from 'url';
import imageHosts from './app/_lib/image-hosts.json' with { type: 'json' };

const __dirname = dirname(fileURLToPath(import.meta.url));

// The API sets its auth cookies with SameSite=Strict, which the browser drops when the API is
// another site (production, previews, or 127.0.0.1 against localhost), so every environment
// goes through this same-origin proxy. The browser's Origin header is still forwarded, so the
// front's origin must stay on the API's CORS allowlist or its POSTs get 403.
// NEXT_PUBLIC_API_URL becomes the relative proxy path in every bundle, so server-side code
// cannot use it to reach the API.
const API_PROXY_PATH = '/backend';
const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '');
const proxyApi = /^https?:\/\//.test(apiUrl ?? '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: __dirname,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: imageHosts.map((hostname) => ({
      protocol: 'https',
      hostname,
    })),
  },
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  env: proxyApi ? { NEXT_PUBLIC_API_URL: API_PROXY_PATH } : {},
  async rewrites() {
    return proxyApi
      ? [
          {
            source: `${API_PROXY_PATH}/:path*`,
            destination: `${apiUrl}/:path*`,
          },
        ]
      : [];
  },
};

export default nextConfig;
