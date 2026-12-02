/**
 * Fills birthYear + deathYear for authors in src/data/author-info.json. Open
 * Library (unthrottled) is tried first via each author's olKey; Wikipedia is the
 * fallback, parsing life dates out of the short description ("(1903–1950)",
 * "(born 1947)").
 *
 *   node --experimental-strip-types scripts/fetch-author-dates.ts
 */
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/data/author-info.json')
const UA = 'aarronwalter.com reading list (personal site; author dates)'
const DELAY_MS = 350
const TIMEOUT_MS = 12000

interface AuthorInfo {
  name: string | null; bio: string | null; photoUrl: string | null
  birthYear: string | null; deathYear?: string | null
  olKey: string | null; olUrl: string | null; wikiUrl?: string | null
}

const authors: Record<string, AuthorInfo> = JSON.parse(readFileSync(OUT, 'utf8'))
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const year = (s?: string | null) => (s && s.match(/\b(\d{4})\b/)?.[1]) || null

async function getJSON(url: string, attempt = 0): Promise<any | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': UA } })
    if (r.status === 404) return null
    if (!r.ok) { if (attempt < 3) { await sleep(1500 * (attempt + 1)); return getJSON(url, attempt + 1) } return null }
    return await r.json()
  } catch { if (attempt < 3) { await sleep(1500 * (attempt + 1)); return getJSON(url, attempt + 1) } return null }
}

// From a Wikipedia short description: "(1903–1950)" → [1903,1950]; "(born 1947)" → [1947,null]
function datesFromDesc(desc: string): [string | null, string | null] {
  const range = desc.match(/\((?:c\.\s*)?(\d{4})\s*[–—-]\s*(\d{4})\)/)
  if (range) return [range[1], range[2]]
  const born = desc.match(/\bborn\s+(?:\w+\s+\d{1,2},?\s*)?(\d{4})\b/i)
  if (born) return [born[1], null]
  return [null, null]
}

async function fromOL(olKey: string): Promise<[string | null, string | null]> {
  const d = await getJSON(`https://openlibrary.org${olKey.startsWith('/') ? olKey : '/authors/' + olKey}.json`)
  return [year(d?.birth_date), year(d?.death_date)]
}
async function fromWiki(wikiUrl: string): Promise<[string | null, string | null]> {
  const title = decodeURIComponent(wikiUrl.split('/wiki/')[1] || '')
  if (!title) return [null, null]
  const s = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}?redirect=true`)
  return s?.description ? datesFromDesc(s.description) : [null, null]
}

async function main() {
  const keys = Object.keys(authors)
  let births = 0, deaths = 0
  for (let i = 0; i < keys.length; i++) {
    const a = authors[keys[i]]
    if (a.birthYear && a.deathYear) continue
    let b: string | null = null, d: string | null = null
    if (a.olKey) { [b, d] = await fromOL(a.olKey); await sleep(DELAY_MS) }
    if ((!b || !d) && a.wikiUrl) { const [wb, wd] = await fromWiki(a.wikiUrl); b = b || wb; d = d || wd; await sleep(DELAY_MS) }
    if (!a.birthYear && b) { a.birthYear = b; births++ }
    if (!a.deathYear && d) { a.deathYear = d; deaths++ }
    if (b || d) process.stdout.write(`  ✓ [${i + 1}/${keys.length}] ${keys[i]} → b.${a.birthYear ?? '—'} d.${a.deathYear ?? '—'}\n`)
    writeFileSync(OUT, JSON.stringify(authors, null, 2))
  }
  writeFileSync(OUT, JSON.stringify(authors, null, 2))
  console.log(`\nDone. Birth years added: ${births}, death years added: ${deaths}.`)
}

main().catch(console.error)
