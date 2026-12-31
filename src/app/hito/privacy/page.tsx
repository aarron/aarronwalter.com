import type { Metadata } from 'next'
import Link from 'next/link'
import PageHeader from '@/components/PageHeader'

export const metadata: Metadata = {
  title: 'Hito privacy policy',
  description: 'What Hito reads from a Google account, what it keeps, and where that goes.',
  alternates: { canonical: 'https://aarronwalter.com/hito/privacy' },
}

const text = { maxWidth: '68ch' }

export default function HitoPrivacyPage() {
  return (
    <article className="page-article">
      <PageHeader eyebrow="Hito" title="Privacy policy" />

      <div className="pf-brand-hero">
        <p className="pf-brand-lead">
          Hito is a private contact directory for the Mac, made by Aarron Walter and used by two
          people. This page says what it does with a Google account.
        </p>
      </div>

      <div className="pf-stacked-case" style={{ borderTop: 'none' }}>
        <div className="pf-stacked-case__text" style={text}>
          <p className="pf-label">Last updated December 31, 2026</p>
          <h2 className="pf-heading">What Hito reads from Google</h2>
          <p className="pf-body">
            <strong>Contacts.</strong> Names, email addresses, phone numbers, companies, titles,
            photos and notes from Google Contacts, and photos from &ldquo;other contacts&rdquo; for
            people already in Hito. Hito asks for permission to change contacts so that a correction
            made in Hito can be saved back to Google; it does not delete Google contacts.
          </p>
          <p className="pf-body">
            <strong>Gmail, read only.</strong> Who a thread is with, its subject, its date, a short
            preview of the first and last message, and the signature at the end of a person&rsquo;s
            message. Hito cannot send, change or delete mail.
          </p>
          <p className="pf-body">
            <strong>Calendar, read only.</strong> The title, date and attendees of meetings. Hito
            cannot create or change events.
          </p>
        </div>
      </div>

      <div className="pf-stacked-case">
        <div className="pf-stacked-case__text" style={text}>
          <h2 className="pf-heading">What it keeps, and where</h2>
          <p className="pf-body">
            Everything Hito keeps is stored in a database on your own Mac. For each person that is
            their contact details and photo, a short summary of how you know them, and a list of
            dated entries (a thread subject or meeting title with a link back to Gmail or Calendar).
            The text of your messages is never stored.
          </p>
          <p className="pf-body">
            The Google sign-in itself is kept in the macOS Keychain on your Mac. There is no Hito
            server and no Hito account: nothing is sent to me, and I cannot see your data.
          </p>
        </div>
      </div>

      <div className="pf-stacked-case">
        <div className="pf-stacked-case__text" style={text}>
          <h2 className="pf-heading">What leaves your Mac</h2>
          <p className="pf-body">
            <strong>Anthropic.</strong> To write the short &ldquo;how you know them&rdquo; summary
            and to read an email signature, Hito sends a person&rsquo;s name, thread subjects, dates,
            message previews and signature lines to Anthropic&rsquo;s Claude API, using an API key
            you provide. To fill in a missing company name it sends email domains only, and if you ask
            it to look for someone&rsquo;s LinkedIn profile it sends their name, company and title.
            None of this happens unless you add a key.
          </p>
          <p className="pf-body">
            <strong>iCloud.</strong> If you turn on the shared directory, the contact details, tags
            and notes of people you have tagged as shared, and the dates you were in touch with
            them, are stored in iCloud and are visible to the one person you invite. Subjects, links
            and summaries are not shared.
          </p>
          <p className="pf-body">
            <strong>Gravatar.</strong> To look for a photo, Hito sends a scrambled form (a SHA-256
            hash) of a person&rsquo;s email address to Gravatar.
          </p>
          <p className="pf-body">
            Data from Google is not sold, not used for advertising, and not given to anyone else.
            Hito&rsquo;s use of information received from Google APIs adheres to the{' '}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements.
          </p>
        </div>
      </div>

      <div className="pf-stacked-case">
        <div className="pf-stacked-case__text" style={text}>
          <h2 className="pf-heading">Removing access and data</h2>
          <p className="pf-body">
            Remove an account in Hito&rsquo;s settings, or withdraw Hito&rsquo;s access at any time
            from{' '}
            <a
              href="https://myaccount.google.com/connections"
              target="_blank"
              rel="noopener noreferrer"
            >
              your Google Account
            </a>
            . Deleting a person in Hito removes them and their history from your Mac. Deleting the
            app&rsquo;s database removes everything.
          </p>
          <p className="pf-body">
            Questions can go through the <Link href="/contact">contact page</Link>.
          </p>
        </div>
      </div>
    </article>
  )
}
