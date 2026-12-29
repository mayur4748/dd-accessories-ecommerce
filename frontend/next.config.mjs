/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'picsum.photos' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: 'localhost', port: '5000' },
      { protocol: 'http', hostname: '127.0.0.1', port: '5000' },
      // Production backend (Render) that serves uploaded media from /uploads
      { protocol: 'https', hostname: 'dd-accessories-ecommerce.onrender.com' },
      // Supabase Storage (persistent uploaded media)
      { protocol: 'https', hostname: 'oaeeiyyonbxtpcsnshfq.supabase.co' },
    ],
  },
  async rewrites() {
    return [];
  },
};

export default nextConfig;
