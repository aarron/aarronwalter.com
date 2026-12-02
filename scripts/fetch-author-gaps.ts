/**
 * Backfills gaps in src/data/author-info.json: upgrades stub/corrupt bios to a
 * real Wikipedia extract, fills missing portraits (Wikipedia thumbnail first,
 * then an Open Library author photo), and fills missing birth years.
 *
 * Unlike fetch-author-wikipedia.ts (which only touches authors with NO bio),
 * this also replaces bios that are merely the one-line Wikipedia description or
 * that got polluted with stray text (e.g. a "Photo source:" URL). It keys off
 * each author's existing wikiUrl / olKey, so no re-disambiguation is needed.
 *
 *   node --experimental-strip-types scripts/fetch-author-gaps.ts
 *
 * Portraits come from *.wikimedia.org and covers.openlibrary.org, both of which
 * must be in the CSP img-src list.
 */
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/data/author-info.json')
const UA = 'aarronwalter.com reading list (personal site; author profiles)'
const DELAY_MS = 450
const TIMEOUT_MS = 12000
const BIO_MAX = 340
const STUB_MAX = 90   // bios at/under this length read as a one-line stub

interface AuthorInfo {
  name: string | null; bio: string | null; photoUrl: string | null
  birthYear: string | null; deathYear?: string | null
  olKey: string | null; olUrl: string | null; wikiUrl?: string | null
}

const authors: Record<string, AuthorInfo> = JSON.parse(readFileSync(OUT, 'utf8'))
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const year = (s?: string | null) => (s && s.match(/\b(\d{4})\b/)?.[1]) || null

const CREATOR = /\b(writer|author|novelist|journalist|historian|biographer|essayist|poet|memoirist|musician|singer|songwriter|guitarist|cartoonist|illustrator|comics|screenwriter|playwright|editor|columnist|scientist|philosopher|academic|professor|classicist|economist|psychologist|neuroscientist|naturalist|critic|physician|entrepreneur|designer|artist|chef|producer|director|explorer|mathematician|anthropologist|monk|commentator|sociologist|biologist|physicist|chemist|paleontologist|palaeontologist|broadcaster|presenter|correspondent|reporter|technologist|futurist|activist|theologian|pastor|psychiatrist|surgeon|filmmaker|photographer|composer|conductor|outdoorsman|investor|executive|founder|researcher|lecturer|educator|zoologist|geologist|geneticist|cosmologist|strategist|coach|monk|SEAL)\b/i
const isCreator = (s: any) => s && s.type === 'standard' && CREATOR.test(`${s.description || ''} ${(s.extract || '').slice(0, 200)}`)

async function getJSON(url: string, attempt = 0): Promise<any | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': UA } })
    if (r.status === 404) return null
    if (!r.ok) { if (attempt < 3) { await sleep(1500 * (attempt + 1)); return getJSON(url, attempt + 1) } return null }
    return await r.json()
  } catch { if (attempt < 3) { await sleep(1500 * (attempt + 1)); return getJSON(url, attempt + 1) } return null }
}

async function urlExists(url: string): Promise<boolean> {
  try {
    const r = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': UA } })
    return r.ok
  } catch { return false }
}

function trimBio(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= BIO_MAX) return t
  const cut = t.slice(0, BIO_MAX)
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))
  return end > BIO_MAX * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…'
}

// A bio that should be replaced if a fuller extract is available.
function bioIsWeak(b: string | null): boolean {
  if (!b) return true
  if (b.length <= STUB_MAX) return true
  if (/photo source:|https?:\/\//i.test(b)) return true   // polluted
  return false
}

async function summaryByTitle(title: string) {
  return getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}?redirect=true`)
}
async function wikiSummary(wikiUrl: string | null | undefined) {
  if (!wikiUrl) return null
  const title = decodeURIComponent(wikiUrl.split('/wiki/')[1] || '')
  if (!title) return null
  return summaryByTitle(title)
}
// Full lead-section plain text (the summary endpoint often returns only the
// first sentence; this returns the whole intro paragraph).
async function introExtract(title: string): Promise<string> {
  const d = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&format=json&titles=${encodeURIComponent(title)}`)
  const pages = d?.query?.pages
  if (!pages) return ''
  return (pages[Object.keys(pages)[0]]?.extract ?? '').trim()
}
async function search(q: string): Promise<string[]> {
  const d = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=5`)
  return (d?.query?.search ?? []).map((x: any) => x.title)
}

// Resolve a Wikipedia page for an author who has no stored wikiUrl. Guards
// against wrong matches: the title must contain the surname and read as a creator.
async function resolveWiki(name: string) {
  let s = await summaryByTitle(name)
  if (isCreator(s)) return s
  const surname = name.split(/\s+/).pop()!.toLowerCase()
  for (const title of await search(`${name} author writer`)) {
    if (!title.toLowerCase().includes(surname)) continue
    await sleep(DELAY_MS)
    const cand = await summaryByTitle(title)
    if (isCreator(cand)) return cand
  }
  return null
}

// Wikidata portrait (P18): the article summary often misses an image that the
// linked Wikidata item still has. Resolve the Commons file to a direct thumb URL.
async function wikidataPhoto(wikiTitle: string): Promise<string | null> {
  const props = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&prop=pageprops&redirects=1&format=json&titles=${encodeURIComponent(wikiTitle)}`)
  const pages = props?.query?.pages
  const qid: string | undefined = pages && pages[Object.keys(pages)[0]]?.pageprops?.wikibase_item
  if (!qid) return null
  await sleep(DELAY_MS)
  const ent = await getJSON(`https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`)
  const file: string | undefined = ent?.entities?.[qid]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value
  if (!file) return null
  await sleep(DELAY_MS)
  const info = await getJSON(`https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url&iiurlwidth=400&redirects=1&format=json&titles=${encodeURIComponent('File:' + file)}`)
  const ip = info?.query?.pages
  return (ip && ip[Object.keys(ip)[0]]?.imageinfo?.[0]?.thumburl) || null
}

// From an OL author key (OL…A), try the portrait; default=false → 404 when none.
async function olPhoto(olKey: string | null): Promise<string | null> {
  if (!olKey) return null
  const olid = olKey.replace(/^.*\//, '')
  const url = `https://covers.openlibrary.org/a/olid/${olid}-L.jpg?default=false`
  return (await urlExists(url)) ? `https://covers.openlibrary.org/a/olid/${olid}-L.jpg` : null
}

async function main() {
  const keys = Object.keys(authors)
  let bios = 0, photos = 0, births = 0
  const stillNoPhoto: string[] = [], stillWeakBio: string[] = []

  for (let i = 0; i < keys.length; i++) {
    const a = authors[keys[i]]
    const needBio = bioIsWeak(a.bio), needPhoto = !a.photoUrl, needBirth = !a.birthYear
    if (!needBio && !needPhoto && !needBirth) continue

    // Use the stored Wikipedia page; if there is none, try to resolve one by
    // name (guarded), and remember it for next time.
    let s = await wikiSummary(a.wikiUrl)
    if (!s && !a.wikiUrl) {
      s = await resolveWiki(a.name ?? keys[i])
      await sleep(DELAY_MS)
    }
    let changed = false

    if (s && !a.wikiUrl && s.content_urls?.desktop?.page) { a.wikiUrl = s.content_urls.desktop.page; changed = true }

    if (s) {
      // Bio: replace a weak bio when the extract is a real improvement.
      if (needBio && s.extract && s.extract.replace(/\s+/g, ' ').trim().length > (a.bio?.length ?? 0)) {
        a.bio = trimBio(s.extract); bios++; changed = true
      }
      // Photo: Wikipedia thumbnail.
      if (!a.photoUrl && s.thumbnail?.source) {
        a.photoUrl = s.thumbnail.source.split('?')[0]; photos++; changed = true
      }
      // Birth year: from description or extract.
      if (!a.birthYear) {
        const y = year(s.description) && /born/i.test(s.description) ? year(s.description)
          : (s.extract?.match(/\bborn\b[^.]{0,40}?\b(\d{4})\b/i)?.[1] ?? null)
        if (y) { a.birthYear = y; births++; changed = true }
      }
      if (changed) await sleep(DELAY_MS)
    }

    // Bio still a stub but we have a Wikipedia page: the summary endpoint only
    // returned the first sentence — pull the full lead section instead.
    if (bioIsWeak(a.bio) && a.wikiUrl) {
      const title = decodeURIComponent(a.wikiUrl.split('/wiki/')[1] || '')
      if (title) {
        const intro = await introExtract(title)
        if (intro.replace(/\s+/g, ' ').trim().length > (a.bio?.length ?? 0) + 20) {
          a.bio = trimBio(intro); bios++; changed = true
          if (!a.birthYear) { const y = intro.match(/\bborn\b[^.]{0,40}?\b(\d{4})\b/i)?.[1]; if (y) { a.birthYear = y; births++ } }
        }
        await sleep(DELAY_MS)
      }
    }

    // Photo fallback 1: Wikidata P18 (recovers images the summary omitted).
    if (!a.photoUrl && a.wikiUrl) {
      const title = decodeURIComponent(a.wikiUrl.split('/wiki/')[1] || '')
      if (title) {
        const p = await wikidataPhoto(title)
        if (p) { a.photoUrl = p; photos++; changed = true }
        await sleep(DELAY_MS)
      }
    }
    // Photo fallback 2: Open Library portrait.
    if (!a.photoUrl) {
      const p = await olPhoto(a.olKey)
      if (p) { a.photoUrl = p; photos++; changed = true }
      await sleep(DELAY_MS)
    }

    if (bioIsWeak(a.bio)) stillWeakBio.push(keys[i])
    if (!a.photoUrl) stillNoPhoto.push(keys[i])
    if (changed) process.stdout.write(`  ✓ [${i + 1}/${keys.length}] ${keys[i]} → bio.${a.bio ? a.bio.length : '—'} photo.${a.photoUrl ? 'y' : '—'} b.${a.birthYear ?? '—'}\n`)
    writeFileSync(OUT, JSON.stringify(authors, null, 2))
    await sleep(DELAY_MS)
  }

  writeFileSync(OUT, JSON.stringify(authors, null, 2))
  console.log(`\nDone. Bios upgraded: ${bios}, photos added: ${photos}, birth years added: ${births}.`)
  if (stillWeakBio.length) console.log(`\nStill a stub bio (${stillWeakBio.length}):\n  ${stillWeakBio.join(' | ')}`)
  if (stillNoPhoto.length) console.log(`\nStill no photo (${stillNoPhoto.length}):\n  ${stillNoPhoto.join(' | ')}`)
}

main().catch(console.error)
