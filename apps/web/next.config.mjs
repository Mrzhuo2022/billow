import withPWA from 'next-pwa';

const isDev = process.env.NODE_ENV !== 'production';

const withPWAConfig = withPWA({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: isDev,
  sw: 'sw.js',
});

export default withPWAConfig({
  reactStrictMode: true,
  typescript: {
    tsconfigPath: './tsconfig.json',
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-toast'],
  },
  turbopack: {
    // Turbopack configuration
  },
  webpack: (config, { dev }) => {
    if (dev && process.platform === 'win32') {
      config.cache = false;
    }

    return config;
  },
});
