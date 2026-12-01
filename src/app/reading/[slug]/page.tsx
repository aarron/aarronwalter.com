import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ReadingView, { withMeta } from '../ReadingView'

// One page per book, so each has a link of its own; it opens the Reading page
// with that book's details showing.
export const dynamicParams = false

export function generateStaticParams() {
  return withMeta.filter(b => b.meta.slug).map(b => ({ slug: b.meta.slug! }))
}

const find = (slug: string) => withMeta.find(b => b.meta.slug === slug)

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const item = find(slug)
  if (!item) return {}
  const { book, meta } = item
  const title = `${book.title} by ${book.author} — Reading`
  const description = meta.description
    ? meta.description.slice(0, 200)
    : `${book.title} by ${book.author}${meta.firstPublished ? ` (${meta.firstPublished})` : ''}. From Aarron Walter's reading list.`
  const image = meta.coverUrl ?? undefined
  return {
    title,
    description,
    alternates: { canonical: `/reading/${slug}` },
    openGraph: { title, description, type: 'book', ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, ...(image ? { images: [image] } : {}) },
  }
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!find(slug)) notFound()
  return <ReadingView initialSlug={slug} />
}
