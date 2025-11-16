/** @type {import('next').NextConfig} */
const nextConfig = {
  // Force development server to use port 3000
  async rewrites() {
    return [];
  },
  // Ensure proper asset path resolution
  assetPrefix: process.env.NODE_ENV === 'production' ? undefined : '',
  // Webpack configuration
  webpack: (config, { dev, isServer }) => {
    // Mark server-only packages as externals to prevent client bundling
    if (!isServer) {
      config.externals = config.externals || [];
      config.externals.push('jsdom', '@mozilla/readability');
    }
    // Development specific optimization
    if (dev) {
      config.optimization = {
        ...config.optimization,
        moduleIds: 'named',
        chunkIds: 'named'
      };
    }
    return config;
  }
};

export default nextConfig;
