'use client'

import { useEffect, useState } from 'react'
import type { Book } from '@/data/books'
import type { BookMeta } from './BookCard'
import type { AuthorInfo } from '@/data/authors'

interface Props {
  book:     Book
  meta:     BookMeta
  author:   AuthorInfo | null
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

export default function BookModal({ book, meta, author, position, hasPrev, hasNext, onPrev, onNext, onClose }: Props) {
  const [copied, setCopied] = useState(false)
  const [coverOk, setCoverOk] = useState(true)
  const [photoOk, setPhotoOk] = useState(true)
  useEffect(() => { setCopied(false); setCoverOk(true); setPhotoOk(true) }, [meta.slug])

  const cover = meta.coverUrl ?? null
  const showCover = cover && coverOk
  const initial = book.title.replace(/^(The|A|An) /, '').charAt(0)
  const eyebrow = [meta.firstPublished ?? null, meta.subjects?.[0] ?? null].filter(Boolean).join(' · ')

  const authorName = author?.name ?? book.author
  const hasAuthorCard = !!(author && (author.bio || (author.photoUrl && photoOk)))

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
          {book.author && <p className="bm-author">{book.author}</p>}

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
              <h3>About the author</h3>
              <div className="bm-author-row">
                {author!.photoUrl && photoOk && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="bm-author-photo" src={author!.photoUrl} alt={authorName ?? ''} loading="lazy" onError={() => setPhotoOk(false)} />
                )}
                <div className="bm-author-body">
                  <p className="bm-author-name">
                    {authorName}{author!.birthYear ? <span className="bm-muted"> · b. {author!.birthYear}</span> : null}
                  </p>
                  {author!.bio && <p className="bm-author-bio">{author!.bio}</p>}
                  {author!.olUrl && (
                    <a href={author!.olUrl} target="_blank" rel="noopener noreferrer" className="bm-author-link">More on Open Library →</a>
                  )}
                </div>
              </div>
            </section>
          )}

          <div className="bm-links">
            {meta.slug && (
              <button type="button" className="bm-copy" onClick={copyLink}>
                {copied ? 'Link copied ✓' : 'Copy link to this book'}
              </button>
            )}
            <a href={`https://bookshop.org/search?keywords=${searchQuery(book)}`} target="_blank" rel="noopener noreferrer">Print — Bookshop.org →</a>
            <a href={`https://libro.fm/search?q=${searchQuery(book)}`} target="_blank" rel="noopener noreferrer">Audio — Libro.fm →</a>
          </div>

          <p className="bm-position">{position} · ← → to browse</p>
        </div>
      </div>
    </div>
  )
}
