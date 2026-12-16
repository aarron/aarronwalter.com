import type { Metadata } from 'next'
import Image from 'next/image'
import './globals.css'
import HamburgerMenu from '@/components/HamburgerMenu'
import { LightboxProvider } from '@/components/Lightbox'
import { Analytics } from '@vercel/analytics/next'

const OG_DEFAULT = '/api/og?title=Aarron+Walter&description=Designer%2C+writer%2C+and+co-founder+of+Design+Better.+Excited+about+what%27s+next.'

export const metadata: Metadata = {
  metadataBase: new URL('https://aarronwalter.com'),
  title: {
    default: 'Aarron Walter',
    template: '%s — Aarron Walter',
  },
  description:
    'Designer, writer, and co-founder of Design Better. Excited about what\'s next.',
  openGraph: {
    title: 'Aarron Walter',
    description:
      'Designer, writer, and co-founder of Design Better. Excited about what\'s next.',
    siteName: 'Aarron Walter',
    url: 'https://aarronwalter.com',
    type: 'website',
    images: [{ url: OG_DEFAULT, width: 1200, height: 630, alt: 'Aarron Walter' }],
  },
  twitter: {
    card: 'summary_large_image',
    creator: '@aarron',
    site: '@aarron',
    title: 'Aarron Walter',
    description:
      'Designer, writer, and co-founder of Design Better. Excited about what\'s next.',
    images: [OG_DEFAULT],
  },
  alternates: {
    canonical: 'https://aarronwalter.com',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-palette="midnight">
      <head>
        {/* Preconnect to Adobe Fonts so the render-blocking stylesheet + font
            files resolve faster (saves a DNS+TLS round-trip on first paint) */}
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://p.typekit.net" crossOrigin="anonymous" />
        {/* Preload the hero display weight (Lineca regular) — the LCP text —
            so it's ready before first paint */}
        <link
          rel="preload"
          href="/fonts/lineca-regular.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
        {/* Aktiv Grotesk via Adobe Fonts */}
        <link rel="stylesheet" href="https://use.typekit.net/xui7gpv.css" />
      </head>
      <body>
        {/* Skip link — first focusable element on every page */}
        <a href="#main-content" className="skip-link">Skip to main content</a>

        <a href="/" aria-label="Aarron Walter — home" className="site-logo">
          <Image src="/aarron-walter-logo-inverted.png" alt="" width={891} height={891} priority />
        </a>
        <HamburgerMenu />
        <LightboxProvider>
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
        </LightboxProvider>
        <Analytics />
      </body>
    </html>
  )
}
