/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      // Local dev backend (serves uploaded media from /uploads)
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
      // Allow any external image host. Media-library images can be added from
      // arbitrary URLs (stock99, Supabase, third-party CDNs, http or https), so
      // they must all be loadable by next/image across the storefront.
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
  },
  async rewrites() {
    return [];
  },
};

export default nextConfig;
