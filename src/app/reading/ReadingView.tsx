import FooterWave from '@/components/FooterWave'
import ReadingGrid from '@/components/ReadingGrid'
import TopoCanvas from '@/components/TopoCanvas'
import { books, years } from '@/data/books'
import type { Book } from '@/data/books'
import type { BookMeta } from '@/components/BookCard'
import coversJson from '@/data/book-covers.json'

const covers = coversJson as Record<string, {
  coverUrl: string | null
  firstPublished?: number
  pageCount?: number | null
  subjects?: string[]
  description?: string | null
}>

// URL-safe name for each book: /reading/the-coming-wave
export function slugify(s: string) {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
}

// Stable, pretty slugs — prefer the title alone, disambiguate with the author
// only when two books would collide.
const slugFor = new Map<Book, string>()
{
  const used = new Set<string>()
  for (const b of books) {
    let slug = slugify(b.title)
    if (!slug) slug = slugify(`${b.title} ${b.author}`)
    if (used.has(slug)) slug = slugify(`${b.title} ${b.author.split(' ').pop() ?? ''}`)
    let unique = slug, n = 2
    while (used.has(unique)) unique = `${slug}-${n++}`
    used.add(unique)
    slugFor.set(b, unique)
  }
}

function metaFor(b: Book): BookMeta {
  const cached = covers[`${b.title}::${b.author}`]
  return cached
    ? {
        found: true,
        coverUrl: b.coverUrl ?? cached.coverUrl,
        firstPublished: cached.firstPublished,
        pageCount: cached.pageCount ?? null,
        subjects: cached.subjects,
        description: b.description ?? cached.description ?? null,
        slug: slugFor.get(b),
      }
    : { found: false, coverUrl: b.coverUrl ?? null, description: b.description ?? null, slug: slugFor.get(b) }
}

// Flat list for the per-book pages (generateStaticParams / metadata).
export const withMeta = books.map(b => ({ book: b, meta: metaFor(b) }))

export default function ReadingView({ initialSlug }: { initialSlug?: string }) {
  const allYears = years()

  const booksByYear = allYears.reduce<Record<number, Array<Book & { meta: BookMeta }>>>((acc, y) => {
    acc[y] = books.filter(b => b.year === y).map(b => ({ ...b, meta: metaFor(b) }))
    return acc
  }, {})

  return (
    <>
      <article className="page-article">
        {/* Canvas is article-level so it can extend below the header into the content */}
        <TopoCanvas className="page-hero-canvas" />
        <span className="viz-credit" style={{ bottom: 'auto', top: 'calc(clamp(16rem, 24vw, 20rem) + clamp(4rem, 12vw, 10rem) * 0.9 + clamp(1.5rem, 3vw, 2.5rem))' }}>Data source: <a href="https://www.ncei.noaa.gov/products/etopo-global-relief-model" target="_blank" rel="noopener noreferrer">ETOPO1 Global Relief</a> · NOAA NCEI · Iceland 63–67°N</span>

        <header className="page-header">
          <h1 className="page-header-title">Reading</h1>
          <hr className="page-header-rule" />
          <p className="page-header-intro">
            Some books explain the world. Some just let you leave it for a while.
            Not every book here will be worth your time. But each one was worth mine.
          </p>
        </header>

        <div className="page-content">
          <ReadingGrid booksByYear={booksByYear} years={allYears} initialSlug={initialSlug} />
        </div>
      </article>

      <footer className="site-footer site-footer--light">
        <div className="footer-wave-wrap" aria-hidden="true"><FooterWave /></div>
        <div className="footer-inner">
          <span className="t-caption">© {new Date().getFullYear()} <strong className="footer-name">Aarron Walter</strong></span>
          <nav className="footer-links">
            <a href="https://designbetter.com" target="_blank" rel="noopener noreferrer">Design Better</a>
            <a href="https://linkedin.com/in/aarronwalter" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          </nav>
        </div>
      </footer>
    </>
  )
}
