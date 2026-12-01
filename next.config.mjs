/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    loader: 'custom',
    loaderFile: './lib/imageLoader.js',
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 48, 64, 96, 128, 200, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'www.lifeder.com' },
      { protocol: 'https', hostname: 'lifeder.com' },
      { protocol: 'https', hostname: 'i.pinimg.com' },
      { protocol: 'https', hostname: '**.canva.com' },
      { protocol: 'https', hostname: 'marketplace.canva.com' },
      { protocol: 'https', hostname: 'nocturna.live' },
      { protocol: 'https', hostname: '**.nocturna.live' },
      // Host legacy: imagenes de eventos que aun vivan en el dominio original
      { protocol: 'https', hostname: 'somnus.live' },
      { protocol: 'https', hostname: '**.somnus.live' },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
  },
  async redirects() {
    // Rutas viejas de aftermovies que llevaban "Somnus" en el nombre de archivo.
    return [
      {
        source: '/assets/SOMNUS VIVA BRUNCH 2.0.mp4',
        destination: '/assets/VIVA BRUNCH 2.0.mp4',
        permanent: true,
      },
      {
        source: '/assets/SOMNUS 30-08-25 AFTERMOVIE 2.0.mp4',
        destination: '/assets/30-08-25 AFTERMOVIE 2.0.mp4',
        permanent: true,
      },
      {
        source: '/assets/SOMNYS BLACKOUTorBLACKOUT.mp4',
        destination: '/assets/BLACKOUTorBLACKOUT.mp4',
        permanent: true,
      },
      {
        source: '/assets/PANORAMA SOMNUSNIGHTS AFTERMOVIE 4.0.mp4',
        destination: '/assets/PANORAMA AFTERMOVIE 4.0.mp4',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/assets/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/uploads/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
