/**
 * Refreshes the OVERVIEW data for every book — description, subjects, first
 * publish year, page count — in src/data/book-covers.json, using author-
 * validated Open Library queries so ambiguous titles (e.g. "Born to Run")
 * can't pull the wrong book's blurb.
 *
 *   node --experimental-strip-types scripts/fetch-book-overviews.ts
 *
 * It NEVER touches `coverUrl` (covers are curated by hand). A match is only
 * accepted when Open Library's author matches the book's author; otherwise the
 * existing values are left as-is and the book is logged for manual review.
 */
import { writeFileSync, readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
// @ts-ignore — .ts extension needed for Node's experimental strip-types
import { books } from '../src/data/books.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/data/book-covers.json')
const DELAY_MS = 250
const TIMEOUT_MS = 12000
const DESC_MAX = 500

interface CoverEntry {
  coverUrl: string | null
  firstPublished?: number
  pageCount?: number | null
  subjects?: string[]
  description?: string | null
}

const data: Record<string, CoverEntry> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const key = (t: string, a: string) => `${t}::${a}`
// Books credit co-authored titles as "A and B"; match on the first-named author.
const primaryAuthor = (a: string) => a.split(/\s+and\s+|\s*&\s*|,\s+/)[0].trim()
const lastName = (a: string) => primaryAuthor(a).split(/\s+/).pop()?.toLowerCase() ?? ''

async function getJSON(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': 'aarronwalter.com reading list (personal site)' } })
    if (!res.ok) return null
    return await res.json()
  } catch { return null }
}

function cleanDescription(raw: string): string {
  const cleaned = raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .split(/\s*-{3,}\s*\n/)[0]
    .split(/\n\s*\(?\[?source\]?/i)[0]
    .replace(/\r/g, '')
    .trim()
  if (cleaned.length <= DESC_MAX) return cleaned
  const cut = cleaned.slice(0, DESC_MAX)
  const lastPeriod = cut.lastIndexOf('. ')
  return lastPeriod > DESC_MAX * 0.4 ? cut.slice(0, lastPeriod + 1) : cut.replace(/\s+\S*$/, '') + '…'
}

interface Doc { key?: string; title?: string; author_name?: string[]; first_publish_year?: number; subject?: string[]; number_of_pages_median?: number }

async function fetchOverview(title: string, author: string): Promise<Partial<CoverEntry> | null> {
  const want = lastName(author)
  const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&author=${encodeURIComponent(primaryAuthor(author))}&fields=key,title,author_name,first_publish_year,subject,number_of_pages_median&limit=8`
  const res = await getJSON(url)
  const docs: Doc[] = res?.docs ?? []
  // Accept only docs whose author actually matches (guards ambiguous titles), then
  // prefer the record with the fewest co-authors — a clean single-author entry
  // beats one where Open Library has merged two different same-titled books.
  const matches = docs.filter(d => (d.author_name ?? []).some(n => n.toLowerCase().includes(want)))
  matches.sort((a, b) => (a.author_name?.length ?? 99) - (b.author_name?.length ?? 99))
  const doc = matches[0]
  if (!doc) return null

  let description: string | null = null
  if (doc.key) {
    await sleep(DELAY_MS)
    const work = await getJSON(`https://openlibrary.org${doc.key}.json`)
    if (work?.description) {
      const raw = typeof work.description === 'string' ? work.description : work.description.value ?? ''
      description = raw ? cleanDescription(raw) : null
    }
  }

  const subjects = (doc.subject ?? [])
    .filter(s => s.length < 30 && !/\b(accessible book|protected daisy|in library|large type|internet archive)\b/i.test(s))
    .slice(0, 6)

  return {
    description,
    subjects: subjects.length ? subjects : undefined,
    firstPublished: doc.first_publish_year,
    pageCount: doc.number_of_pages_median ?? null,
  }
}

async function main() {
  const review: string[] = []
  let updated = 0, unresolved = 0

  console.log(`\nRefreshing overviews for ${books.length} books (author-validated)…\n`)

  for (let i = 0; i < books.length; i++) {
    const b = books[i]
    const k = key(b.title, b.author)
    const existing = data[k] ?? { coverUrl: b.coverUrl ?? null }
    const found = await fetchOverview(b.title, b.author)

    if (found) {
      // A validated match is authoritative: take ALL overview fields from it, even
      // when some are empty, so stale data from an earlier wrong match can't survive.
      // Only the curated cover is preserved.
      data[k] = {
        coverUrl: existing.coverUrl ?? b.coverUrl ?? null,
        description: found.description ?? null,
        subjects: found.subjects,
        firstPublished: found.firstPublished,
        pageCount: found.pageCount ?? null,
      }
      updated++
      process.stdout.write(`  ✓ [${i + 1}/${books.length}] ${b.title}${found.description ? '' : ' (no blurb)'}\n`)
    } else {
      // Keep whatever was there; flag for manual attention.
      data[k] = existing
      unresolved++
      review.push(`${b.title} — ${b.author}`)
      process.stdout.write(`  ? [${i + 1}/${books.length}] ${b.title} — no author-matched result\n`)
    }

    writeFileSync(OUT, JSON.stringify(data, null, 2))
    await sleep(DELAY_MS)
  }

  writeFileSync(OUT, JSON.stringify(data, null, 2))
  console.log(`\nDone. Validated & updated: ${updated}, needs review: ${unresolved}.`)
  if (review.length) {
    console.log(`\nNo confident author match (left unchanged):`)
    for (const r of review) console.log(`  · ${r}`)
  }
}

main().catch(console.error)
