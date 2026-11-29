import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Preview URLs change per branch and are cross-site to the API, so a direct call fails CORS
// and the API's SameSite=Strict auth cookies. Proxying through the preview's own origin
// avoids both without touching the API.
const API_PROXY_PATH = '/backend';
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const proxyApi =
  process.env.VERCEL_ENV === 'preview' && /^https?:\/\//.test(apiUrl ?? '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: __dirname,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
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
