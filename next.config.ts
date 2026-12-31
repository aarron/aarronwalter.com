import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    // Serve AVIF first, WebP fallback — significant file-size savings
    formats: ['image/avif', 'image/webp'],
    // Breakpoints that match the site's responsive layout
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [32, 64, 128, 256, 384, 512],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'megaphone.imgix.net',
        pathname: '/**',
      },
      // Megaphone now serves episode artwork from Spotify's CDN
      {
        protocol: 'https',
        hostname: 'megaphone-images.spotifycdn.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'substackcdn.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'substack-post-media.s3.amazonaws.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.ytimg.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'substack-video.s3.amazonaws.com',
        pathname: '/**',
      },
    ],
  },

  async redirects() {
    return [
      // The feed moved from /notes to /feed; keep old links, bookmarks and RSS working.
      { source: '/notes', destination: '/feed', permanent: true },
    ]
  },

  async headers() {
    return [
      // Hito's pages are unlisted (see src/app/hito/layout.tsx): keep them out of search.
      {
        source: '/hito/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      },
      { source: '/hito-icon.png', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      {
        source: '/(.*)',
        headers: [
          // Prevent clickjacking
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          // Block MIME-type sniffing
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Only send origin as referrer for cross-origin requests
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Restrict browser features this site doesn't use
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
          // Force HTTPS for 1 year (only active once served over HTTPS / on Vercel)
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000',
          },
          // Content Security Policy
          {
            key: 'Content-Security-Policy',
            value: [
              // Only load scripts from self (Next.js inline scripts use nonces via middleware if needed)
              "default-src 'self'",
              // Inline styles needed by Next.js + Adobe Fonts
              "style-src 'self' 'unsafe-inline' https://use.typekit.net https://p.typekit.net",
              // Scripts: self + Adobe Fonts loader
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://use.typekit.net https://open.spotify.com https://*.spotifycdn.com",
              // Fonts: self + Adobe Fonts CDN
              "font-src 'self' https://use.typekit.net https://p.typekit.net",
              // Images: self + podcast artwork + Open Library covers (redirect via archive.org) + Discogs + Amazon CDN
              "img-src 'self' data: blob: https://megaphone.imgix.net https://megaphone-images.spotifycdn.com https://covers.openlibrary.org https://images.penguinrandomhouse.com https://*.mzstatic.com https://upload.wikimedia.org https://*.wikimedia.org https://archive.org https://*.archive.org https://*.us.archive.org https://img.discogs.com https://i.discogs.com https://m.media-amazon.com https://images-na.ssl-images-amazon.com https://substackcdn.com https://substack-post-media.s3.amazonaws.com https://*.ytimg.com https://substack-video.s3.amazonaws.com",
              // API calls: self + Discogs + OpenLibrary (contact form now hits /api/contact internally)
              "connect-src 'self' https://api.discogs.com https://openlibrary.org https://designbetterpodcast.com",
              // Spotify player (iFrame API) in the Listening modal
              "frame-src 'self' https://open.spotify.com https://*.spotify.com",
              // Media: self + all Megaphone CDN subdomains + Vercel Blob (portfolio videos)
              // traffic.megaphone.fm redirects to dcs-spotify.megaphone.fm (dynamic ad insertion)
              "media-src 'self' https://*.megaphone.fm https://*.public.blob.vercel-storage.com",
            ].join('; '),
          },
        ],
      },
    ]
  },
}

export default nextConfig
