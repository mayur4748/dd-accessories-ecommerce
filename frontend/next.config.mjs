/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      // Local dev backend (serves uploaded media from /uploads)
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
      // Allow any external HTTPS image host. Media-library images can be added
      // from arbitrary URLs (stock99, Supabase, third-party CDNs), so they must
      // all be loadable by next/image across the storefront. Plain-http remote
      // hosts are intentionally NOT allowed: they cause mixed-content warnings
      // and hurt Core Web Vitals. (localhost http above is kept for dev only.)
      { protocol: 'https', hostname: '**' },
    ],
  },
  async rewrites() {
    return [];
  },
};

export default nextConfig;
