/**
 * Fills missing book overviews from Wikipedia book articles — the fallback for
 * titles iTunes/Open Library couldn't match. (bookshop.org, the other candidate
 * source, sits behind Cloudflare bot protection and 403s automated requests, so
 * it isn't usable here.)
 *
 *   node --experimental-strip-types scripts/fetch-book-wikipedia.ts
 *
 * Disambiguation is guarded: a page is accepted only when it reads as a book
 * (its description/extract mentions novel/book/memoir/… or names the author), so
 * "The Three-Body Problem" resolves to the novel, not the physics problem.
 */
import { writeFileSync, readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/data/book-covers.json')
const UA = 'aarronwalter.com reading list (personal site; book overviews)'
const DELAY_MS = 450
const TIMEOUT_MS = 12000
const DESC_MAX = 520

const BOOKISH = /\b(novel|book|memoir|non-?fiction|nonfiction|biography|autobiography|autobiographical|essays?|account|history|novella|fiction|treatise|guide|bestseller)\b/i

const data: Record<string, { description?: string | null }> = JSON.parse(readFileSync(OUT, 'utf8'))
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const primaryAuthor = (a: string) => a.split(/\s+and\s+|\s*&\s*|,\s+/)[0].trim()

async function getJSON(url: string, attempt = 0): Promise<any | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': UA } })
    if (r.status === 404) return null
    if (!r.ok) { if (attempt < 3) { await sleep(1500 * (attempt + 1)); return getJSON(url, attempt + 1) } return null }
    return await r.json()
  } catch { if (attempt < 3) { await sleep(1500 * (attempt + 1)); return getJSON(url, attempt + 1) } return null }
}
const summary = (title: string) =>
  getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}?redirect=true`)
async function search(q: string): Promise<string[]> {
  const d = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=5`)
  return (d?.query?.search ?? []).map((x: any) => x.title)
}

// A Wikipedia summary describes a book (not its author's bio page). Person pages
// carry life dates ("(born 1976)", "(1872–1970)") in their short description —
// reject those, and require a positive "work" signal.
const PERSON = /\bborn\s+\d{4}\b|\(\s*born\b|\b\d{4}\s*[–—-]\s*\d{4}\b/i
function isBook(s: any): boolean {
  if (!s || s.type !== 'standard') return false
  const desc = s.description || ''
  if (PERSON.test(desc)) return false
  const hay = `${desc} ${(s.extract || '').slice(0, 300)}`
  return BOOKISH.test(desc) || /\b(book|novel|memoir|biography|autobiography|collection) by\b/i.test(hay)
}

// Normalise a title for comparison: drop a parenthetical qualifier, drop a
// subtitle after a colon, strip a leading article, reduce to bare alphanumerics.
function normTitle(t: string): string {
  return t
    .replace(/\s*\([^)]*\)\s*$/, '')
    .split(':')[0]
    .toLowerCase()
    .replace(/^(the|a|an)\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
// The resolved page must actually be the requested book, not merely some book
// the search turned up (guards the search fallback against wrong titles).
function titleMatches(requested: string, pageTitle: string): boolean {
  const a = normTitle(requested), b = normTitle(pageTitle)
  if (!a || !b) return false
  return a === b || a.startsWith(b) || b.startsWith(a)
}

function trim(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= DESC_MAX) return t
  const cut = t.slice(0, DESC_MAX)
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))
  return end > DESC_MAX * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…'
}

async function resolve(title: string, author: string) {
  const sur = primaryAuthor(author).split(/\s+/).pop()
  const candidates = [title, `${title} (novel)`, `${title} (book)`, `${title} (memoir)`, `${title} (${sur} novel)`]
  for (const c of candidates) {
    const s = await summary(c)
    if (isBook(s) && titleMatches(title, s.title)) return s
    await sleep(DELAY_MS)
  }
  for (const t of await search(`${title} ${primaryAuthor(author)} book`)) {
    await sleep(DELAY_MS)
    const s = await summary(t)
    if (isBook(s) && titleMatches(title, s.title)) return s
  }
  return null
}

async function main() {
  const needy = Object.keys(data).filter(k => !data[k].description)
  let filled = 0
  const unresolved: string[] = []
  console.log(`\n${needy.length} books missing an overview. Checking Wikipedia…\n`)
  for (let i = 0; i < needy.length; i++) {
    const [title, author = ''] = needy[i].split('::')
    const s = await resolve(title, author)
    if (s?.extract) {
      data[needy[i]].description = trim(s.extract)
      filled++
      process.stdout.write(`  ✓ [${i + 1}/${needy.length}] ${title} → ${s.title}\n`)
    } else {
      unresolved.push(title)
      process.stdout.write(`  ? [${i + 1}/${needy.length}] ${title} — not found\n`)
    }
    writeFileSync(OUT, JSON.stringify(data, null, 2))
    await sleep(DELAY_MS)
  }
  writeFileSync(OUT, JSON.stringify(data, null, 2))
  console.log(`\nDone. Overviews filled: ${filled}.`)
  if (unresolved.length) { console.log(`\nStill missing (${unresolved.length}):`); unresolved.forEach(u => console.log(`  · ${u}`)) }
}

main().catch(console.error)
