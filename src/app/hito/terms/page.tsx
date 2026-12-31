import type { Metadata } from 'next'
import Link from 'next/link'
import PageHeader from '@/components/PageHeader'

export const metadata: Metadata = {
  title: 'Hito terms of service',
  description: 'The terms for using Hito, a private contact directory for the Mac.',
  alternates: { canonical: 'https://aarronwalter.com/hito/terms' },
}

const text = { maxWidth: '68ch' }

export default function HitoTermsPage() {
  return (
    <article className="page-article">
      <PageHeader eyebrow="Hito" title="Terms of service" />

      <div className="pf-brand-hero">
        <p className="pf-brand-lead">
          Hito is private software made by Aarron Walter for his own use and shared with one
          colleague. These are the terms for using it.
        </p>
      </div>

      <div className="pf-stacked-case" style={{ borderTop: 'none' }}>
        <div className="pf-stacked-case__text" style={text}>
          <p className="pf-label">Last updated December 31, 2026</p>
          <h2 className="pf-heading">Who can use it</h2>
          <p className="pf-body">
            Hito is not offered to the public. You may use it only if I gave you a copy. Please
            don&rsquo;t pass it on.
          </p>
        </div>
      </div>

      <div className="pf-stacked-case">
        <div className="pf-stacked-case__text" style={text}>
          <h2 className="pf-heading">Your accounts and your data</h2>
          <p className="pf-body">
            You connect your own Google account, and if you choose, your own Anthropic API key and
            iCloud account. You are responsible for those accounts and for following the terms of
            the services behind them. Your data stays yours; what Hito does with it is described in
            the <Link href="/hito/privacy">privacy policy</Link>.
          </p>
        </div>
      </div>

      <div className="pf-stacked-case">
        <div className="pf-stacked-case__text" style={text}>
          <h2 className="pf-heading">No warranty</h2>
          <p className="pf-body">
            Hito is provided as it is, free of charge, with no warranty of any kind. It may have
            faults, it may change, and it may stop working. To the extent the law allows, I am not
            liable for any loss that comes from using it, including lost or changed contact data.
            Keep your own backups.
          </p>
        </div>
      </div>

      <div className="pf-stacked-case">
        <div className="pf-stacked-case__text" style={text}>
          <h2 className="pf-heading">Stopping</h2>
          <p className="pf-body">
            You can stop at any time by removing your accounts in Hito&rsquo;s settings and deleting
            the app. If these terms change, the date above changes with them.
          </p>
          <p className="pf-body">
            Questions can go through the <Link href="/contact">contact page</Link>.
          </p>
        </div>
      </div>
    </article>
  )
}
