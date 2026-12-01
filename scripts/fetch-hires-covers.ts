/**
 * Upgrades low-res cover art to high-resolution using Apple's iTunes Search API
 * (no key, no quota), which serves ~800×1200 ebook artwork. Updates coverUrl in
 * src/data/book-covers.json.
 *
 *   node --experimental-strip-types scripts/fetch-hires-covers.ts
 *
 * Only AUTO-fetched covers are touched. Books with a hand-picked `coverUrl` in
 * books.ts are left alone (that cover is curated). A match is accepted only when
 * the iTunes author matches the book's author, so ambiguous titles stay safe.
 *
 * Artwork is served from *.mzstatic.com, which must be in the CSP img-src list.
 */
import { writeFileSync, readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
// @ts-ignore — .ts extension needed for Node's experimental strip-types
import { books } from '../src/data/books.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/data/book-covers.json')
// iTunes Search caps at ~20 requests/minute; stay under it or it returns 403.
const DELAY_MS = 3500
const TIMEOUT_MS = 12000
const BACKOFF_MS = 60000   // on a 403 block, wait a minute and retry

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
const primary = (a: string) => a.split(/\s+and\s+|\s*&\s*|,\s+/)[0].trim()
const lastName = (a: string) => primary(a).split(/\s+/).pop()?.toLowerCase() ?? ''

// 100×100 → the largest square the source allows (portrait covers come back ~800×1200).
function hiRes(artworkUrl100: string): string {
  return artworkUrl100.replace(/\/\d+x\d+bb?\.(jpg|png)$/, '/1200x1200bb.jpg')
}

interface Item { trackName?: string; artistName?: string; artworkUrl100?: string }

async function findArtwork(title: string, author: string): Promise<string | null> {
  const want = lastName(author)
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(`${title} ${primary(author)}`)}&entity=ebook&limit=8`
  // Up to 3 tries; on a 403 (rate-limit block) wait out the backoff and retry.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
      if (res.status === 403 || res.status === 429) {
        process.stdout.write(`     (rate-limited; waiting ${BACKOFF_MS / 1000}s)\n`)
        await sleep(BACKOFF_MS)
        continue
      }
      if (!res.ok) return null
      const data = await res.json() as { results?: Item[] }
      const results = data.results ?? []
      // Require the author to match so a same-titled book can't slip in.
      const hit = results.find(r => (r.artistName ?? '').toLowerCase().includes(want) && r.artworkUrl100)
      return hit?.artworkUrl100 ? hiRes(hit.artworkUrl100) : null
    } catch {
      await sleep(2000)
    }
  }
  return null
}

async function main() {
  const miss: string[] = []
  let upgraded = 0, skippedManual = 0, noMatch = 0

  console.log(`\nUpgrading auto covers to hi-res via iTunes for ${books.length} books…\n`)

  for (let i = 0; i < books.length; i++) {
    const b = books[i]
    const k = key(b.title, b.author)
    const entry = data[k] ?? { coverUrl: null }

    // Respect hand-picked covers from books.ts.
    if (b.coverUrl) {
      skippedManual++
      process.stdout.write(`  ·  [${i + 1}/${books.length}] ${b.title} (curated cover kept)\n`)
      continue
    }

    // Already upgraded on a previous run — leave it (lets us re-run only the misses).
    if (entry.coverUrl?.includes('mzstatic.com')) {
      process.stdout.write(`  ✓  [${i + 1}/${books.length}] ${b.title} (already hi-res)\n`)
      continue
    }

    const art = await findArtwork(b.title, b.author)
    if (art) {
      data[k] = { ...entry, coverUrl: art }
      upgraded++
      process.stdout.write(`  ⬆︎ [${i + 1}/${books.length}] ${b.title}\n`)
    } else {
      noMatch++
      miss.push(`${b.title} — ${b.author}`)
      process.stdout.write(`  ?  [${i + 1}/${books.length}] ${b.title} — no iTunes match (kept existing)\n`)
    }

    writeFileSync(OUT, JSON.stringify(data, null, 2))
    await sleep(DELAY_MS)
  }

  writeFileSync(OUT, JSON.stringify(data, null, 2))
  console.log(`\nDone. Upgraded: ${upgraded}, curated kept: ${skippedManual}, no match: ${noMatch}.`)
  if (miss.length) {
    console.log(`\nNo iTunes match (left on existing cover):`)
    for (const m of miss) console.log(`  · ${m}`)
  }
}

main().catch(console.error)
