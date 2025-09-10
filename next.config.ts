import type {NextConfig} from 'next';
import CopyWebpackPlugin from 'copy-webpack-plugin';
import path from 'path';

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
    config.resolve.alias.canvas = false;
    
    // This is required to make `pdfjs-dist` work correctly with Next.js
    config.plugins.push(
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: path.join(
                        path.dirname(require.resolve('pdfjs-dist/package.json')),
                        'cmaps'
                    ),
                    to: path.join(config.output.path, isServer ? 'static/chunks/cmaps' : 'cmaps'),
                },
                {
                    from: path.join(
                        path.dirname(require.resolve('pdfjs-dist/package.json')),
                        'build/pdf.worker.mjs'
                    ),
                    to: path.join(config.output.path, 'static/chunks'),
                }
            ],
        })
    );
    
    return config;
  },
};

export default nextConfig;
