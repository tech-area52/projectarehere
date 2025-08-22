import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  webpack: (config, { isServer }) => {
    // pdfjs-dist is a server-side library, so we need to tell webpack to ignore it on the client-side.
    if (!isServer) {
      config.resolve.alias['pdfjs-dist'] = false;
    }

    return config;
  },
};

export default nextConfig;
