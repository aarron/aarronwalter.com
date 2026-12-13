import type { Metadata } from 'next'
import { ogImage } from '@/lib/og'
import FooterWave from '@/components/FooterWave'
import JsonLd from '@/components/JsonLd'

const DESCRIPTION =
  'Product designer and design leader with 25 years of experience. Available for a select number of contract, fractional, and part-time engagements.'

export const metadata: Metadata = {
  title: 'Résumé',
  description: DESCRIPTION,
  openGraph: {
    title: 'Résumé — Aarron Walter',
    description: DESCRIPTION,
    url: 'https://aarronwalter.com/resume',
    images: ogImage('Résumé', DESCRIPTION),
  },
  alternates: { canonical: 'https://aarronwalter.com/resume' },
}

const SUMMARY = [
  'Product designer and design leader with 25 years of experience. I was the fourth employee at Mailchimp, where I founded the UX practice and helped grow the company to 15 million customers. I later built the design education team at InVision and led the product team at Resolve to Save Lives, where Africa CDC and the African Union used our tools to direct their COVID-19 response.',
  'After 14 years of building and leading teams, I now choose hands-on work supporting organizations whose products serve the public good. I set product strategy, run the research, design the product, and write production code.',
]

type Project = { name: string; org?: string; years: string; desc: string }

const PROJECTS: Project[] = [
  {
    name: 'Africa CDC COVID Hotspot Dashboard',
    org: 'Resolve to Save Lives',
    years: '2020–2021',
    desc: 'Led the team that built a dashboard of cases, tests, deaths, and outbreak indicators defined by epidemiologists. Africa CDC and African Union leaders used it to decide the continent’s COVID-19 response.',
  },
  {
    name: 'ZEBRA emergency response platform',
    org: 'Resolve to Save Lives',
    years: '2021–2022',
    desc: 'Led design of the platform Zambia’s National Public Health Institute uses to register health emergencies, assemble response teams, and track activity across 116 health districts. Ran the design sprint with leaders from WHO, Africa CDC, and U.S. CDC, and designed for low bandwidth and varied devices.',
  },
  {
    name: 'WHO digital vaccine credentials',
    years: '2021',
    desc: 'Advised the World Health Organization on product strategy and design for a global standard for verifiable proof of COVID-19 vaccination.',
  },
  {
    name: 'Mailchimp design system',
    years: '2010',
    desc: 'Led the team that built one of the first design systems deployed in a major SaaS product, and published it openly as a reference for other teams.',
  },
  {
    name: 'Mailchimp Inbox',
    years: '2015',
    desc: 'As general manager, assembled a team of designers, developers, and researchers and took a shared team inbox from idea to market-ready product in under a year.',
  },
  {
    name: 'Design maturity model',
    org: 'InVision',
    years: '2018',
    desc: 'My team surveyed more than 2,200 designers and showed how design maturity relates to business results. Google, IBM, Verizon, and Cisco adopted the model.',
  },
  {
    name: 'Google UX leadership program',
    years: '2023–2025, under NDA',
    desc: 'Developed resources that help UX leaders across Google’s product areas improve their teams’ performance.',
  },
  {
    name: 'Curious',
    years: '2026',
    desc: 'Designed and coded a SaaS interview studio for podcasters and hiring managers, from first research to paid plans.',
  },
]

type Role = { company: string; title: string; years: string; lede?: string; bullets: string[] }

const EXPERIENCE: Role[] = [
  {
    company: 'The Curiosity Department',
    title: 'Co-founder',
    years: '2023–Present',
    lede: 'The company behind Design Better, a design media business, and Curious, an interview studio. Co-founded with Eli Woolery.',
    bullets: [
      'Grew Design Better to 274,000 newsletter subscribers and about 300 podcast episodes, funded by memberships and sponsors including Adobe and Framer.',
      'Designed and coded Curious, DesignBetter.com, and the Design Better design system, which is published as a website and as an MCP server for AI coding tools.',
      'Write production code daily in Next.js, React, and TypeScript: more than 2,300 commits across 14 projects since March 2026.',
    ],
  },
  {
    company: 'Walter Co',
    title: 'Independent design consultant',
    years: '2007–Present',
    bullets: [
      'Advise companies on product strategy, research, and design leadership. Clients include Google, Intuit, IBM, Peloton, Atlassian, Goldman Sachs, American Express, and Capital One.',
      'Advised the White House, the U.S. Department of State, the CDC, and the WHO.',
    ],
  },
  {
    company: 'Resolve to Save Lives',
    title: 'Director of Product and Design',
    years: '2020–2022',
    lede: 'Public health nonprofit founded by Dr. Tom Frieden, former director of the CDC.',
    bullets: [
      'Led an eight-person team of designers, engineers, and researchers, and managed a $2 million budget.',
      'Built and deployed six products for epidemic response, working daily with doctors, epidemiologists, and public health officials in several countries.',
      'Co-led a $75 million digital public service project.',
    ],
  },
  {
    company: 'InVision',
    title: 'VP of Design Education and Content',
    years: '2016–2020',
    bullets: [
      'Assembled a 12-person team that studied how leading companies run design and published 11 books. The books were downloaded more than 400,000 times and generated more than $3 million in annual recurring revenue.',
      'Co-founded DesignBetter.com and its podcast. The newsletter reached 150,000 subscribers, and the podcast passed 2.5 million downloads and earned a Webby nomination.',
    ],
  },
  {
    company: 'Mailchimp',
    title: 'Director of UX · GM of New Products · VP of R&D',
    years: '2008–2016',
    bullets: [
      'Joined as the fourth employee and founded the UX practice: design, front-end development, and user research. Grew the team to 16.',
      'Helped set the product strategy that grew Mailchimp to 15 million customers and more than $750 million in annual recurring revenue. Intuit later acquired the company for $12 billion.',
      'Led the 2013 redesign of the web app, marketing site, and mobile apps, which won .net Redesign of the Year. Later work won a Webby (2015).',
      'As GM and then VP of R&D, built new product teams and took new products from idea to launch.',
    ],
  },
]

const SKILLS: { label: string; body: string }[] = [
  {
    label: 'Strategy & Research',
    body: 'Product strategy, customer interviews, usability testing, design sprints, and workshops with executives and subject experts.',
  },
  {
    label: 'Design',
    body: 'Interaction and visual design, design systems, data visualization, accessibility, and Figma.',
  },
  {
    label: 'Engineering',
    body: 'Next.js, React, TypeScript, Postgres, and Python, written with Claude Code and Codex; AI agent reviews and evals.',
  },
]

const WRITING_SPEAKING: string[] = [
  'Designing for Emotion, A Book Apart, 2011; second edition, 2020. Principles of Product Design and Design Leadership Handbook, DesignBetter.com, 2017.',
  'Spoken at more than 100 conferences, companies, and organizations in 16 countries on five continents.',
  'Faculty, The Art Institute of Atlanta, 2001–2007 (Faculty of the Year, 2006). Invited expert, W3C, 2009–2010.',
]

const EDUCATION: string[] = [
  'MFA, Painting and Drawing, Temple University, 1999.',
  'BFA, Painting and Drawing, University of Iowa, 1997.',
]

function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function ResumePage() {
  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Aarron Walter',
        url: 'https://aarronwalter.com',
        image: 'https://aarronwalter.com/Aarron.jpg',
        jobTitle: 'Product designer and design leader',
        description: DESCRIPTION,
        sameAs: [
          'https://www.linkedin.com/in/aarron/',
          'https://github.com/aarron',
          'https://designbetter.com',
        ],
      }} />

      <article className="page-article">
        <header className="page-header">
          <h1 className="page-header-title">Résumé</h1>
          <hr className="page-header-rule" />
        </header>

        <div className="page-content">
          <div className="resume-summary">
            {SUMMARY.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
            <div className="resume-actions">
              <a href="/Aarron-Walter-Resume.pdf" download className="resume-download">
                <DownloadIcon />
                Download PDF
              </a>
              <span className="resume-availability">
                Available for a select number of contract, fractional, and part-time engagements.
              </span>
            </div>
          </div>

          {/* Selected Projects */}
          <section className="portfolio-section resume-section">
            <h2 className="portfolio-section-title">Selected Projects</h2>
            <ol className="resume-entries">
              {PROJECTS.map((p) => (
                <li key={p.name} className="resume-entry">
                  <div className="resume-entry-top">
                    <h3 className="resume-entry-name">
                      {p.name}
                      {p.org && <span className="resume-entry-role"> · {p.org}</span>}
                    </h3>
                    <span className="resume-entry-years">{p.years}</span>
                  </div>
                  <p className="resume-entry-desc">{p.desc}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Experience */}
          <section className="portfolio-section resume-section">
            <h2 className="portfolio-section-title">Experience</h2>
            <ol className="resume-entries">
              {EXPERIENCE.map((r) => (
                <li key={r.company} className="resume-entry">
                  <div className="resume-entry-top">
                    <h3 className="resume-entry-name">
                      {r.company}
                      <span className="resume-entry-role"> · {r.title}</span>
                    </h3>
                    <span className="resume-entry-years">{r.years}</span>
                  </div>
                  {r.lede && <p className="resume-entry-desc">{r.lede}</p>}
                  <ul className="resume-bullets">
                    {r.bullets.map((b) => (
                      <li key={b.slice(0, 24)}>{b}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>

          {/* Skills */}
          <section className="portfolio-section resume-section">
            <h2 className="portfolio-section-title">Skills</h2>
            <dl className="resume-skills">
              {SKILLS.map((s) => (
                <div key={s.label} className="resume-skill-group">
                  <dt className="resume-skill-label">{s.label}</dt>
                  <dd className="resume-skill-body">{s.body}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Writing, Speaking, and Teaching */}
          <section className="portfolio-section resume-section">
            <h2 className="portfolio-section-title">Writing, Speaking &amp; Teaching</h2>
            <ul className="resume-bullets">
              {WRITING_SPEAKING.map((w) => (
                <li key={w.slice(0, 24)}>{w}</li>
              ))}
            </ul>
          </section>

          {/* Education */}
          <section className="portfolio-section resume-section">
            <h2 className="portfolio-section-title">Education</h2>
            <ul className="resume-bullets">
              {EDUCATION.map((e) => (
                <li key={e.slice(0, 24)}>{e}</li>
              ))}
            </ul>
          </section>
        </div>
      </article>

      <footer className="site-footer site-footer--light">
        <div className="footer-wave-wrap" aria-hidden="true"><FooterWave /></div>
        <div className="footer-inner">
          <span className="t-caption">© {new Date().getFullYear()} <strong className="footer-name">Aarron Walter</strong></span>
          <nav className="footer-links">
            <a href="https://designbetter.com" target="_blank" rel="noopener noreferrer">Design Better</a>
            <a href="https://linkedin.com/in/aarronwalter" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href="/colophon">Colophon</a>
          </nav>
        </div>
      </footer>
    </>
  )
}
