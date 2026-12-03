'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import BookCard, { type BookMeta } from './BookCard'
import BookModal from './BookModal'
import type { Book } from '@/data/books'
import { authorsForBook, splitAuthors } from '@/data/authors'

type BookWithMeta = Book & { meta: BookMeta }

// Lowercase and strip accents so "miserables" matches "Les Misérables".
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type SortMode = 'read-new' | 'read-old' | 'title' | 'author'

// Bookshop order: ignore a leading "The", "A" or "An".
const titleKey = (t: string) => fold(t.replace(/^(the|a|an)\s+/i, ''))

// Shelve by the first author's surname ("J.R.R. Tolkien" → "tolkien").
const authorKey = (a: string) => {
  const first = splitAuthors(a)[0] ?? a
  const parts = first.split(/\s+/)
  return fold(`${parts.at(-1)} ${parts.slice(0, -1).join(' ')}`)
}

// Section heading for an alphabetical sort: A–Z, or # for digits and symbols.
// Natural order, so "12 Rules" comes before "1177 B.C.".
const cmp = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })

const letterOf = (key: string) => {
  const c = key.charAt(0).toUpperCase()
  return /[A-Z]/.test(c) ? c : '#'
}

// Small inline icons (stroke follows the text colour) — same as ListeningGrid
const iconProps = { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
const FilterIcon = () => <svg {...iconProps}><path d="M3 5h18l-7 8.5V19l-4 2v-7.5z" /></svg>
const SortIcon = () => <svg {...iconProps}><path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" /></svg>
const SearchIcon = () => <svg {...iconProps}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>

interface Props {
  booksByYear: Record<number, BookWithMeta[]>
  years: number[]
  /** Open this book's page on load (from /reading/{slug}). */
  initialSlug?: string
}

export default function ReadingGrid({ booksByYear, years, initialSlug }: Props) {
  const [modal, setModal] = useState<{ slug: string; nav: string[] } | null>(null)
  const [activeYear, setActiveYear] = useState<number | null>(null)
  const [favOnly, setFavOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortMode>('read-new')
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  // Every book that passes the year / favorites / search filters.
  const query = fold(search.trim())
  const filtered = useMemo(() => (activeYear ? [activeYear] : years)
    .flatMap(y => booksByYear[y])
    .filter(b =>
      (favOnly ? b.favorite : true) &&
      (!query || fold(b.title).includes(query) || fold(b.author).includes(query))
    ),
    [activeYear, years, booksByYear, favOnly, query])

  // Group into titled sections, in on-screen order, according to the sort.
  const sections = useMemo(() => {
    const groups = new Map<string, BookWithMeta[]>()
    const add = (key: string, b: BookWithMeta) => {
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(b)
    }
    if (sort === 'read-new' || sort === 'read-old') {
      // Within a year, keep the order the books were read.
      const order = sort === 'read-new' ? years : [...years].reverse()
      for (const y of order) for (const b of filtered) if (b.year === y) add(String(y), b)
    } else if (sort === 'title') {
      [...filtered]
        .sort((x, y) => cmp(titleKey(x.title), titleKey(y.title)) || cmp(authorKey(x.author), authorKey(y.author)))
        .forEach(b => add(letterOf(titleKey(b.title)), b))
    } else {
      [...filtered]
        .sort((x, y) => cmp(authorKey(x.author), authorKey(y.author)) || cmp(titleKey(x.title), titleKey(y.title)))
        .forEach(b => add(letterOf(authorKey(b.author)), b))
    }
    return [...groups.entries()]
  }, [filtered, sort, years])

  // Flat list of every book currently shown, in order — used for prev/next.
  const ordered = useMemo(() => sections.flatMap(([, list]) => list), [sections])
  const bySlug = useMemo(() => {
    const m = new Map<string, BookWithMeta>()
    for (const y of years) for (const b of booksByYear[y]) if (b.meta.slug) m.set(b.meta.slug, b)
    return m
  }, [booksByYear, years])

  const navSlugs = useCallback(() => ordered.map(b => b.meta.slug!).filter(Boolean), [ordered])

  const openBook = useCallback((book: Book, meta: BookMeta) => {
    if (!meta.slug) return
    setModal({ slug: meta.slug, nav: navSlugs() })
  }, [navSlugs])

  const step = useCallback((dir: 1 | -1) => {
    setModal(m => {
      if (!m) return m
      const i = m.nav.indexOf(m.slug)
      const next = m.nav[i + dir]
      return next == null ? m : { ...m, slug: next }
    })
  }, [])

  // ── Landing on a book's URL opens it ──
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current || !initialSlug) return
    opened.current = true
    if (bySlug.has(initialSlug)) setModal({ slug: initialSlug, nav: navSlugs() })
  }, [initialSlug, bySlug, navSlugs])

  // ── Keep the address bar in step with the open book ──
  const wasOpen = useRef(false)
  useEffect(() => {
    if (!mounted) return
    const path = modal ? `/reading/${modal.slug}` : '/reading'
    if (window.location.pathname !== path) {
      if (modal && !wasOpen.current) window.history.pushState(null, '', path)
      else window.history.replaceState(null, '', path)
    }
    wasOpen.current = !!modal
  }, [modal, mounted])

  // Back/forward buttons open or close books to match the URL.
  useEffect(() => {
    const onPop = () => {
      const m = window.location.pathname.match(/^\/reading\/([^/]+)\/?$/)
      const slug = m ? decodeURIComponent(m[1]) : null
      if (slug && bySlug.has(slug)) setModal(prev => ({ slug, nav: prev?.nav ?? navSlugs() }))
      else setModal(null)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [bySlug, navSlugs])

  // ── Keyboard: Esc closes, arrows browse ──
  useEffect(() => {
    if (!modal) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModal(null)
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [modal, step])

  const current = modal ? bySlug.get(modal.slug) : undefined
  const navIndex = modal ? modal.nav.indexOf(modal.slug) : -1

  const totalBooks = useMemo(() => years.reduce((n, y) => n + booksByYear[y].length, 0), [years, booksByYear])
  const filtering = favOnly || activeYear !== null || !!query

  return (
    <>
      {/* ── Toolbar: labelled Filter group (menus + search), same pattern as Listening ── */}
      <div className="record-toolbar">
        <div className="record-toolbar-group record-toolbar-group--filter" role="group" aria-labelledby="reading-filter-label">
          <span id="reading-filter-label" className="record-toolbar-label"><FilterIcon /> Filter</span>
          <div className="record-toolbar-row">
            <label className={`record-menu${activeYear !== null ? ' is-set' : ''}`}>
              <span className="sr-only">Year</span>
              <select value={activeYear ?? ''} onChange={e => setActiveYear(e.target.value ? Number(e.target.value) : null)}>
                <option value="">All years</option>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
            <label className={`record-menu${favOnly ? ' is-set' : ''}`}>
              <span className="sr-only">Favorites</span>
              <select value={favOnly ? 'fav' : 'all'} onChange={e => setFavOnly(e.target.value === 'fav')}>
                <option value="all">All books</option>
                <option value="fav">★ Favorites</option>
              </select>
            </label>
            <label className="record-search-wrap">
              <SearchIcon />
              <input
                type="search"
                className="record-search"
                placeholder="Search title or author…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') setSearch('') }}
                aria-label="Search books"
              />
            </label>
            {filtering && (
              <button
                type="button"
                className="record-clear"
                onClick={() => { setActiveYear(null); setFavOnly(false); setSearch('') }}
              >Clear</button>
            )}
          </div>
        </div>

        <div className="record-toolbar-group record-toolbar-group--sort" role="group" aria-labelledby="reading-sort-label">
          <span id="reading-sort-label" className="record-toolbar-label"><SortIcon /> Sort</span>
          <div className="record-toolbar-row">
            <label className="record-menu">
              <span className="sr-only">Sort by</span>
              <select value={sort} onChange={e => setSort(e.target.value as SortMode)}>
                <option value="read-new">Year read, newest first</option>
                <option value="read-old">Year read, oldest first</option>
                <option value="title">Title A–Z</option>
                <option value="author">Author A–Z</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <p className="record-count" role="status">
        <strong>{ordered.length}</strong> {ordered.length === 1 ? 'book' : 'books'}
        {ordered.length !== totalBooks && <span className="record-count-total"> of {totalBooks}</span>}
        {ordered.length === 0 && query && <> match “{search.trim()}”</>}
      </p>

      {/* ── Grids, one section per year or letter ── */}
      {sections.map(([heading, booksInSection]) => (
        <section key={heading} className="page-section">
          <h2 className="page-section-heading">{heading}</h2>
          <div className="book-grid">
            {booksInSection.map((book, i) => (
              <BookCard
                key={`${heading}-${book.meta.slug ?? i}`}
                book={book}
                meta={book.meta}
                onOpen={openBook}
              />
            ))}
          </div>
        </section>
      ))}

      {/* ── Detail (portal to body) ── */}
      {mounted && current && modal && createPortal(
        <BookModal
          book={current}
          meta={current.meta}
          authors={authorsForBook(current.author)}
          position={`${navIndex + 1} of ${modal.nav.length}`}
          hasPrev={navIndex > 0}
          hasNext={navIndex < modal.nav.length - 1}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
          onClose={() => setModal(null)}
        />,
        document.body
      )}
    </>
  )
}
