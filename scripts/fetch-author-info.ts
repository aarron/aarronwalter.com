/**
 * Pre-fetches a short bio + portrait for every author in books.ts from Open
 * Library. Writes results to src/data/author-info.json, keyed by the exact
 * author string used in books.ts (so the site can look an author up directly).
 *
 * Run with:
 *   node --experimental-strip-types scripts/fetch-author-info.ts
 * Re-run whenever you add books by new authors. Already-fetched authors are
 * skipped, so it's cheap to re-run. Delete an entry to force a refresh.
 *
 * Author portraits live on covers.openlibrary.org, which is already in the
 * site's CSP img-src allowlist, so they render in-browser.
 */
import { writeFileSync, readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
// @ts-ignore — .ts extension needed for Node's experimental strip-types
import { books } from '../src/data/books.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/data/author-info.json')
const DELAY_MS = 300
const TIMEOUT_MS = 12000
const BIO_MAX = 320

export interface AuthorInfo {
  /** Resolved Open Library display name (may differ slightly from books.ts). */
  name: string | null
  bio: string | null
  photoUrl: string | null
  birthYear: string | null
  olKey: string | null
  olUrl: string | null
}

const existing: Record<string, AuthorInfo> = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, 'utf8'))
  : {}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

// Books credit co-authored titles as "A and B"; use the first-named author for
// the portrait and bio.
function primaryAuthor(s: string): string {
  return s.split(/\s+and\s+|\s*&\s*|,\s+/)[0].trim()
}

function cleanBio(raw: string): string {
  // Strip Markdown links -> text, drop "([source][1])" footers and reference
  // lists, collapse whitespace.
  let t = raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    .split(/\s*-{3,}\s*/)[0]
    .split(/\n\s*\[\d+\]:/)[0]
    .replace(/\s+/g, ' ')
    .trim()
  if (t.length <= BIO_MAX) return t
  const cut = t.slice(0, BIO_MAX)
  const lastPeriod = cut.lastIndexOf('. ')
  return lastPeriod > BIO_MAX * 0.5 ? cut.slice(0, lastPeriod + 1) : cut.replace(/\s+\S*$/, '') + '…'
}

async function getJSON(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': 'aarronwalter.com author info (personal site)' } })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

async function findAuthorKey(name: string): Promise<{ key: string; name: string } | null> {
  const data = await getJSON(`https://openlibrary.org/search/authors.json?q=${encodeURIComponent(name)}&limit=5`)
  const docs: Array<{ key: string; name: string; work_count?: number }> = data?.docs ?? []
  if (!docs.length) return null
  const lower = name.toLowerCase()
  // Prefer an exact name match; otherwise the most-published candidate.
  const exact = docs.find(d => d.name?.toLowerCase() === lower)
  const pick = exact ?? [...docs].sort((a, b) => (b.work_count ?? 0) - (a.work_count ?? 0))[0]
  return pick?.key ? { key: pick.key, name: pick.name } : null
}

async function fetchAuthor(authorString: string): Promise<AuthorInfo> {
  const name = primaryAuthor(authorString)
  const found = await findAuthorKey(name)
  if (!found) return { name: null, bio: null, photoUrl: null, birthYear: null, olKey: null, olUrl: null }

  await sleep(DELAY_MS)
  const detail = await getJSON(`https://openlibrary.org/authors/${found.key}.json`)

  let bio: string | null = null
  if (detail?.bio) {
    const raw = typeof detail.bio === 'string' ? detail.bio : detail.bio.value ?? ''
    bio = raw ? cleanBio(raw) : null
  }

  const photoId: number | undefined = Array.isArray(detail?.photos)
    ? detail.photos.find((p: number) => p && p > 0)
    : undefined
  const photoUrl = photoId ? `https://covers.openlibrary.org/a/id/${photoId}-L.jpg` : null

  const birth = detail?.birth_date ? String(detail.birth_date).match(/\d{4}/)?.[0] ?? null : null

  return {
    name: found.name ?? name,
    bio,
    photoUrl,
    birthYear: birth,
    olKey: found.key,
    olUrl: `https://openlibrary.org/authors/${found.key}`,
  }
}

// Split a co-authored credit ("A and B") into individual authors.
const splitAuthors = (s: string) => s.split(/\s+and\s+|\s*&\s*|,\s+/).map(x => x.trim()).filter(Boolean)

async function main() {
  // Every individual author, in books.ts order (co-authored books credit each).
  const authors: string[] = []
  const seen = new Set<string>()
  for (const b of books) {
    for (const name of splitAuthors(b.author)) {
      if (!seen.has(name)) { seen.add(name); authors.push(name) }
    }
  }

  const results: Record<string, AuthorInfo> = { ...existing }
  let fetched = 0, skipped = 0, withPhoto = 0, withBio = 0

  console.log(`\nFetching author info for ${authors.length} authors…\n`)

  for (let i = 0; i < authors.length; i++) {
    const a = authors[i]
    if (existing[a] && (existing[a].olKey !== null || existing[a].bio !== null)) {
      skipped++
      if (existing[a].photoUrl) withPhoto++
      if (existing[a].bio) withBio++
      process.stdout.write(`  · [${i + 1}/${authors.length}] ${a} (cached)\n`)
      continue
    }
    const info = await fetchAuthor(a)
    results[a] = info
    if (info.photoUrl) withPhoto++
    if (info.bio) withBio++
    const marks = `${info.photoUrl ? '📷' : '  '}${info.bio ? '📝' : '  '}`
    process.stdout.write(`  ${marks} [${i + 1}/${authors.length}] ${a}\n`)
    fetched++
    writeFileSync(OUT, JSON.stringify(results, null, 2))
    await sleep(DELAY_MS)
  }

  writeFileSync(OUT, JSON.stringify(results, null, 2))
  console.log(`\nDone. Fetched: ${fetched}, cached: ${skipped}. Photos: ${withPhoto}, bios: ${withBio}.`)
  console.log(`Output: ${OUT}\n`)
}

main().catch(console.error)
