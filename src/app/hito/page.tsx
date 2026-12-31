import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import PageHeader from '@/components/PageHeader'

export const metadata: Metadata = {
  title: 'Hito',
  description: 'Hito is a private contact directory for Mac.',
  alternates: { canonical: 'https://aarronwalter.com/hito' },
}

export default function HitoPage() {
  return (
    <article className="page-article">
      <PageHeader
        title="Hito"
        logo={<Image src="/hito-icon.png" alt="Hito app icon" width={96} height={96} />}
      />

      <div className="pf-brand-hero">
        <p className="pf-brand-lead">
          Hito is a private contact directory for the Mac. 人 (hito) means &ldquo;person&rdquo;.
        </p>
      </div>

      <div className="pf-stacked-case" style={{ borderTop: 'none' }}>
        <div className="pf-stacked-case__text" style={{ maxWidth: '68ch' }}>
          <p className="pf-label">What it is</p>
          <h2 className="pf-heading">One place for the people I know</h2>
          <p className="pf-body">
            I built Hito for myself and my business partner. It gathers the people we know from
            Apple Contacts, Google Contacts, Gmail and Google Calendar into one directory on our own
            Macs, with a short note on how we know each person and when we were last in touch.
          </p>
          <p className="pf-body">
            Hito is not a public product. It isn&rsquo;t for sale or download, and only the two of
            us use it.
          </p>
        </div>
      </div>

      <div className="pf-stacked-case">
        <div className="pf-stacked-case__text" style={{ maxWidth: '68ch' }}>
          <p className="pf-label">Google sign-in</p>
          <h2 className="pf-heading">Why it asks for a Google account</h2>
          <p className="pf-body">
            When you connect a Google account, Hito reads your contacts, your mail and your calendar
            so it can list the people you correspond and meet with. What it reads, what it keeps and
            where that goes is set out in the <Link href="/hito/privacy">privacy policy</Link>. The{' '}
            <Link href="/hito/terms">terms of service</Link> are short.
          </p>
          <p className="pf-body">
            Questions can go through the <Link href="/contact">contact page</Link>.
          </p>
        </div>
      </div>
    </article>
  )
}
