import type { Metadata } from 'next'

// Hito's pages exist for the Google sign-in screen (app home page and privacy
// policy). They are deliberately unlisted: no nav link, not in sitemap.ts, and
// noindex here plus an X-Robots-Tag header in next.config.ts. Do not add
// them to robots.txt: a blocked page can't show crawlers its noindex.
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  openGraph: null,
  twitter: null,
}

export default function HitoLayout({ children }: { children: React.ReactNode }) {
  return children
}
