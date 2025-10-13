/** @type {import('next').NextConfig} */
const nextConfig = {
  // Force development server to use port 3000
  async rewrites() {
    return [];
  },
  // Ensure proper asset path resolution
  assetPrefix: process.env.NODE_ENV === 'production' ? undefined : '',
  // Development specific configuration
  ...(process.env.NODE_ENV === 'development' && {
    webpack: (config, { dev }) => {
      if (dev) {
        // Ensure chunk loading works correctly in development
        config.optimization = {
          ...config.optimization,
          moduleIds: 'named',
          chunkIds: 'named'
        };
      }
      return config;
    }
  })
};

export default nextConfig;
