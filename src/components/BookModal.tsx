'use client'

import { useEffect, useState } from 'react'
import type { Book } from '@/data/books'
import type { BookMeta } from './BookCard'
import { splitAuthors, type AuthorInfo } from '@/data/authors'

interface Props {
  book:     Book
  meta:     BookMeta
  authors:  AuthorInfo[]
  position: string
  hasPrev:  boolean
  hasNext:  boolean
  onPrev:   () => void
  onNext:   () => void
  onClose:  () => void
}

function searchQuery(book: Book) {
  return encodeURIComponent(`${book.title} ${book.author ?? ''}`.trim())
}

function ShareIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function authorDates(a: AuthorInfo): string | null {
  if (a.birthYear && a.deathYear) return `${a.birthYear}–${a.deathYear}`
  if (a.birthYear) return `b. ${a.birthYear}`
  if (a.deathYear) return `d. ${a.deathYear}`
  return null
}

function AuthorCard({ author, fallbackName }: { author: AuthorInfo; fallbackName?: string }) {
  const [photoOk, setPhotoOk] = useState(true)
  const name = author.name ?? fallbackName ?? null
  const link = author.wikiUrl ?? author.olUrl ?? null
  const dates = authorDates(author)
  return (
    <div className="bm-author-entry">
      <p className="bm-author-name">
        {name}{dates ? <span className="bm-muted"> · {dates}</span> : null}
      </p>
      <div className="bm-author-row">
        {author.photoUrl && photoOk && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="bm-author-photo" src={author.photoUrl} alt={name ?? ''} loading="lazy" onError={() => setPhotoOk(false)} />
        )}
        <div className="bm-author-body">
          {author.bio && <p className="bm-author-bio">{author.bio}</p>}
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer" className="bm-author-link">
              {author.wikiUrl ? 'More on Wikipedia →' : 'More on Open Library →'}
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

export default function BookModal({ book, meta, authors, position, hasPrev, hasNext, onPrev, onNext, onClose }: Props) {
  const [copied, setCopied] = useState(false)
  const [coverOk, setCoverOk] = useState(true)
  useEffect(() => { setCopied(false); setCoverOk(true) }, [meta.slug])

  const cover = meta.coverUrl ?? null
  const showCover = cover && coverOk
  const initial = book.title.replace(/^(The|A|An) /, '').charAt(0)
  const eyebrow = [meta.firstPublished ?? null, meta.subjects?.[0] ?? null].filter(Boolean).join(' · ')

  // One card per author of the book (co-authored titles show all of them).
  const authorNames = splitAuthors(book.author ?? '')
  const hasAuthorCard = authors.length > 0

  const copyLink = async () => {
    if (!meta.slug) return
    const url = `${window.location.origin}/reading/${meta.slug}`
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: `${book.title} by ${book.author}`, url })
      } else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch { /* share sheet dismissed */ }
  }

  return (
    <div className="bm-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={`${book.title} by ${book.author}`}>
      {showCover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="bm-backdrop" src={cover!} alt="" aria-hidden />
      )}

      <button className="bm-close" onClick={onClose} aria-label="Close">×</button>
      <button className="bm-step bm-step--prev" onClick={e => { e.stopPropagation(); onPrev() }} disabled={!hasPrev} aria-label="Previous book">‹</button>
      <button className="bm-step bm-step--next" onClick={e => { e.stopPropagation(); onNext() }} disabled={!hasNext} aria-label="Next book">›</button>

      <div className="bm-layout" onClick={e => e.stopPropagation()} key={meta.slug ?? book.title}>
        {/* ── The cover, as a book standing on a shelf ── */}
        <div className="bm-stage">
          <div className="bm-book">
            <div className="bm-book-block">
              {showCover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover!} alt={`${book.title} cover`} onError={() => setCoverOk(false)} />
              ) : (
                <span className="bm-book-letter">{initial}</span>
              )}
            </div>
            {book.favorite && <span className="bm-fav" aria-hidden>★ Favorite</span>}
          </div>
        </div>

        {/* ── The details ── */}
        <div className="bm-panel">
          {eyebrow && <p className="bm-eyebrow">{eyebrow}</p>}
          <h1 className="bm-title">{book.title}</h1>
          <div className="bm-byline">
            {book.author && <p className="bm-author">{book.author}</p>}
            {meta.slug && (
              <button
                type="button"
                className={`bm-share${copied ? ' is-copied' : ''}`}
                onClick={copyLink}
                aria-label={copied ? 'Link copied' : 'Copy link to this book'}
                title={copied ? 'Link copied' : 'Copy link to this book'}
              >
                {copied ? <CheckIcon /> : <ShareIcon />}
              </button>
            )}
          </div>

          {meta.description
            ? <p className="bm-overview">{meta.description}</p>
            : <p className="bm-overview bm-overview--empty">An overview for this one is still on its way.</p>}

          {meta.subjects && meta.subjects.length > 0 && (
            <div className="bm-tags">{meta.subjects.slice(0, 6).map(s => <span key={s}>{s}</span>)}</div>
          )}

          {(meta.firstPublished || meta.pageCount) && (
            <section className="bm-section">
              <dl className="bm-facts">
                {meta.firstPublished && <><dt>First published</dt><dd>{meta.firstPublished}</dd></>}
                {meta.pageCount ? <><dt>Length</dt><dd>{meta.pageCount} pages</dd></> : null}
                <dt>Read</dt><dd>{book.year}</dd>
              </dl>
            </section>
          )}

          {hasAuthorCard && (
            <section className="bm-section bm-author-card">
              <h3>{authors.length > 1 ? 'About the authors' : 'About the author'}</h3>
              {authors.map((a, i) => (
                <AuthorCard key={a.name ?? authorNames[i] ?? i} author={a} fallbackName={authorNames[i]} />
              ))}
            </section>
          )}

          <section className="bm-section bm-buy">
            <h3>Buy the book</h3>
            <div className="bm-buy-btns">
              <a className="bm-btn bm-btn--ghost" href={`https://bookshop.org/search?keywords=${searchQuery(book)}`} target="_blank" rel="noopener noreferrer">Print — Bookshop.org</a>
              <a className="bm-btn bm-btn--ghost" href={`https://libro.fm/search?q=${searchQuery(book)}`} target="_blank" rel="noopener noreferrer">Audio — Libro.fm</a>
            </div>
          </section>

          <p className="bm-position">{position} · ← → to browse</p>
        </div>
      </div>
    </div>
  )
}
