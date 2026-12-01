/**
 * Fetches Design Better content from two sources:
 *   1. Substack JSON API — posts authored by Aarron Walter (paginated, full archive)
 *   2. Corpus API (db-corpus.vercel.app) — YouTube videos indexed from @designbetterpod
 *
 * Results are merged and sorted newest-first.
 * Revalidated hourly by the Next.js data cache.
 */

export type NoteType = 'roundup' | 'podcast' | 'post' | 'video' | 'brief'

function decodeEntities(str: string): string {
  return str
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
}

// Trim an excerpt to a clean length — ending on a full sentence when one falls in
// range, otherwise on a whole word, never mid-word, and add an ellipsis.
function clampText(str: string, max = 180): string {
  const t = str.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const window = t.slice(0, max)
  const sentenceEnd = Math.max(window.lastIndexOf('. '), window.lastIndexOf('! '), window.lastIndexOf('? '))
  if (sentenceEnd > max * 0.55) return window.slice(0, sentenceEnd + 1)
  const lastSpace = window.lastIndexOf(' ')
  const base = lastSpace > max * 0.5 ? window.slice(0, lastSpace) : window
  return base.replace(/[\s,;:–—-]+$/, '') + '…'
}

export interface Note {
  type:      NoteType
  title:     string
  link:      string
  pubDate:   string      // ISO 8601 string
  excerpt:   string      // plain-text, max ~200 chars
  thumb:     string | null
  audioUrl:  string | null
}

// ── Substack ──────────────────────────────────────────────────────────────────

const SUBSTACK_API  = 'https://designbetterpodcast.com/api/v1/posts'
const AUTHOR        = 'Aarron Walter'
const PAGE_SIZE     = 50

const SKIP_EXACT = new Set(['Upwork'])

function shouldSkip(title: string): boolean {
  if (SKIP_EXACT.has(title)) return true
  const lower = title.toLowerCase()
  return lower.startsWith('ama ') || lower.startsWith('ama:')
}

function classifyType(apiType: string, title: string): NoteType {
  if (apiType === 'podcast') return 'podcast'
  if (title.startsWith('The Roundup:') || title.startsWith('Roundup:')) return 'roundup'
  if (title.startsWith('The Brief:') || title.startsWith('The Brief —')) return 'brief'
  return 'post'
}

interface SubstackByline { name: string }

interface SubstackPost {
  type:                        string
  title:                       string
  subtitle?:                   string
  description?:                string
  truncated_body_text?:        string
  cover_image?:                string | null
  podcast_episode_image_url?:  string | null
  canonical_url:               string
  post_date:                   string
  podcast_url?:                string | null
  publishedBylines?:           SubstackByline[]
}

// Substack's archive API responds with { posts, nextCursor } and paginates via
// an opaque `cursor` (the previous page's nextCursor). It no longer accepts the
// old `offset` param. We page through until the cursor runs out.
interface SubstackResponse {
  posts?:      SubstackPost[]
  nextCursor?: string | null
}

const MAX_PAGES = 40 // safety cap (~2000 posts) so a bad cursor can't loop forever

async function fetchSubstackNotes(): Promise<Note[]> {
  const notes: Note[] = []
  let cursor: string | null = null

  for (let page = 0; page < MAX_PAGES; page++) {
    const qs = cursor
      ? `?limit=${PAGE_SIZE}&cursor=${encodeURIComponent(cursor)}`
      : `?limit=${PAGE_SIZE}`

    let data: SubstackResponse
    try {
      const res = await fetch(`${SUBSTACK_API}${qs}`, {
        next: { revalidate: 3600 },
        headers: { 'User-Agent': 'aarronwalter.com/1.0 (feed reader)' },
      })
      // Degrade gracefully rather than failing the build: a Substack API change
      // or hiccup should never crash the /feed page. Return what we have.
      if (!res.ok) {
        console.warn(`Substack API returned ${res.status}; using ${notes.length} notes so far`)
        break
      }
      data = await res.json()
    } catch (err) {
      console.warn('Substack API fetch failed; using notes gathered so far', err)
      break
    }

    const posts = data.posts ?? []
    if (!posts.length) break

    for (const post of posts) {
      const bylines = post.publishedBylines ?? []
      if (!bylines.some(b => b.name === AUTHOR)) continue

      const title = decodeEntities(post.title ?? '')
      if (shouldSkip(title)) continue

      const type    = classifyType(post.type, title)
      const link    = post.canonical_url ?? ''
      const pubDate = post.post_date ? new Date(post.post_date).toISOString() : post.post_date
      const excerpt = clampText(decodeEntities(post.subtitle || post.truncated_body_text || post.description || ''))
      // Podcast posts: cover_image is the per-episode guest thumbnail (substack-video S3).
      // podcast_episode_image_url is the generic DB square artwork — not useful.
      const thumb   = post.cover_image ?? null
      const audioUrl = post.podcast_url ?? null

      notes.push({ type, title, link, pubDate, excerpt, thumb, audioUrl })
    }

    cursor = data.nextCursor ?? null
    if (!cursor || posts.length < PAGE_SIZE) break
  }

  return notes
}

// ── Corpus / YouTube ──────────────────────────────────────────────────────────

const CORPUS_API = 'https://db-corpus.vercel.app/api/search/recent'

interface CorpusResult {
  contentItemId: string
  title:         string
  url:           string
  type:          string
  publishedAt:   string | null
  imageUrl:      string | null
  excerpt:       string
}

async function fetchCorpus(types: string): Promise<CorpusResult[]> {
  const apiKey = process.env.CORPUS_API_KEY
  if (!apiKey) return []

  const res = await fetch(`${CORPUS_API}?types=${types}&limit=50`, {
    next: { revalidate: 3600 },
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'User-Agent': 'aarronwalter.com/1.0 (feed reader)',
    },
  })
  if (!res.ok) return []

  const data: { results?: CorpusResult[] } = await res.json()
  return data.results ?? []
}

async function fetchYouTubeVideos(): Promise<Note[]> {
  const results = await fetchCorpus('VIDEO')
  return results.map(item => ({
    type:     'video' as NoteType,
    title:    decodeEntities(item.title),
    link:     item.url,
    pubDate:  item.publishedAt ?? new Date(0).toISOString(),
    excerpt:  clampText(decodeEntities(item.excerpt)),
    thumb:    item.imageUrl,
    audioUrl: null,
  }))
}

async function fetchBriefPosts(): Promise<Note[]> {
  const results = await fetchCorpus('NEWSLETTER')
  return results
    .filter(item => item.title.startsWith('The Brief:') || item.title.startsWith('The Brief —'))
    .map(item => ({
      type:     'brief' as NoteType,
      title:    decodeEntities(item.title),
      link:     item.url,
      pubDate:  item.publishedAt ?? new Date(0).toISOString(),
      excerpt:  clampText(decodeEntities(item.excerpt)),
      thumb:    item.imageUrl,
      audioUrl: null,
    }))
}

// ── Public entry point ────────────────────────────────────────────────────────

export async function fetchNotes(): Promise<Note[]> {
  const [substack, videos, brief] = await Promise.all([
    fetchSubstackNotes(),
    fetchYouTubeVideos(),
    fetchBriefPosts(),
  ])

  // Substack is authoritative — deduplicate Corpus entries by URL
  const seenUrls = new Set(substack.map(n => n.link))
  const uniqueBrief = brief.filter(n => !seenUrls.has(n.link))

  // Deduplicate videos by title (Corpus can return the same video under different IDs)
  const seenTitles = new Set<string>()
  const uniqueVideos = videos.filter(n => {
    if (seenTitles.has(n.title)) return false
    seenTitles.add(n.title)
    return true
  })

  return [...substack, ...uniqueVideos, ...uniqueBrief].sort(
    (a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
  )
}
