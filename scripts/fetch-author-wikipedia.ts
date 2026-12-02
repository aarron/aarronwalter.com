/**
 * Fills missing author bios + portraits from Wikipedia (no key; be polite with a
 * descriptive User-Agent). Updates src/data/author-info.json for any author still
 * missing a bio or photo.
 *
 *   node --experimental-strip-types scripts/fetch-author-wikipedia.ts
 *
 * Disambiguation is guarded: a page is accepted only when it reads as a writer/
 * creator, and "Kevin Barry" (the 1920 IRA soldier) is rejected in favour of
 * "Kevin Barry (writer)" via a search fallback. Authors Wikipedia can't resolve
 * are listed at the end for a manual / publisher-site pass.
 *
 * Portraits come from *.wikimedia.org, which must be in the CSP img-src list.
 */
import { writeFileSync, readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/data/author-info.json')
const UA = 'aarronwalter.com reading list (personal site; author bios)'
const DELAY_MS = 450
const TIMEOUT_MS = 12000
const BIO_MAX = 340

interface AuthorInfo {
  name: string | null
  bio: string | null
  photoUrl: string | null
  birthYear: string | null
  olKey: string | null
  olUrl: string | null
  wikiUrl?: string | null
}

const CREATOR = /\b(writer|author|novelist|journalist|historian|biographer|essayist|poet|memoirist|musician|singer|songwriter|guitarist|cartoonist|illustrator|comics|screenwriter|playwright|editor|columnist|scientist|philosopher|academic|professor|classicist|economist|psychologist|neuroscientist|naturalist|critic|physician|entrepreneur|designer|artist|chef|producer|director|explorer|mathematician|anthropologist|monk|commentator|sociologist|biologist|physicist|chemist|paleontologist|palaeontologist|broadcaster|presenter|correspondent|reporter|technologist|futurist|activist|theologian|pastor|psychiatrist|surgeon|filmmaker|photographer|composer|conductor|outdoorsman|investor|executive|founder|researcher|lecturer|educator|zoologist|geologist|geneticist|cosmologist|strategist|marksman|sniper|SEAL)\b/i

const authors: Record<string, AuthorInfo> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const primary = (a: string) => a.split(/\s+and\s+|\s*&\s*|,\s+/)[0].trim()

async function getJSON(url: string, attempt = 0): Promise<any | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': UA } })
    if (r.status === 404) return null            // genuinely no such page
    if (!r.ok) {                                  // 429 / 5xx → back off and retry
      if (attempt < 3) { await sleep(1500 * (attempt + 1)); return getJSON(url, attempt + 1) }
      return null
    }
    return await r.json()
  } catch {
    if (attempt < 3) { await sleep(1500 * (attempt + 1)); return getJSON(url, attempt + 1) }
    return null
  }
}

async function summary(title: string) {
  return getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}?redirect=true`)
}
async function search(q: string): Promise<string[]> {
  const d = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=5`)
  return (d?.query?.search ?? []).map((x: any) => x.title)
}
const isCreator = (s: any) => s && s.type === 'standard' && CREATOR.test(`${s.description || ''} ${(s.extract || '').slice(0, 200)}`)

function trimBio(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= BIO_MAX) return t
  const cut = t.slice(0, BIO_MAX)
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))
  return end > BIO_MAX * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…'
}

function photoFrom(s: any): string | null {
  const src: string | undefined = s.thumbnail?.source
  if (!src) return null
  // Use the thumbnail as the API gives it (strip only the tracking query).
  return src.split('?')[0]
}

async function resolve(authorString: string) {
  const name = primary(authorString)
  let s = await summary(name)
  if (!isCreator(s)) {
    const surname = name.split(/\s+/).pop()!.toLowerCase()
    for (const title of await search(`${name} author writer`)) {
      if (!title.toLowerCase().includes(surname)) continue
      await sleep(DELAY_MS)
      const cand = await summary(title)
      if (isCreator(cand)) { s = cand; break }
    }
  }
  return isCreator(s) ? s : null
}

async function main() {
  const keys = Object.keys(authors)
  const needy = keys.filter(k => !authors[k].photoUrl || !authors[k].bio)
  let bios = 0, photos = 0
  const unresolved: string[] = []

  console.log(`\n${needy.length} of ${keys.length} authors need a bio or photo. Checking Wikipedia…\n`)

  for (let i = 0; i < needy.length; i++) {
    const k = needy[i]
    const s = await resolve(k)
    if (s) {
      const a = authors[k]
      if (!a.bio && s.extract) { a.bio = trimBio(s.extract); bios++ }
      if (!a.photoUrl) { const p = photoFrom(s); if (p) { a.photoUrl = p; photos++ } }
      if (!a.birthYear && s.description) { const y = s.description.match(/born (\d{4})/i)?.[1]; if (y) a.birthYear = y }
      a.wikiUrl = s.content_urls?.desktop?.page ?? a.wikiUrl ?? null
      process.stdout.write(`  ✓ [${i + 1}/${needy.length}] ${k} → ${s.title}\n`)
    } else {
      unresolved.push(k)
      process.stdout.write(`  ? [${i + 1}/${needy.length}] ${k} — not found on Wikipedia\n`)
    }
    writeFileSync(OUT, JSON.stringify(authors, null, 2))
    await sleep(DELAY_MS)
  }

  writeFileSync(OUT, JSON.stringify(authors, null, 2))
  console.log(`\nDone. Bios added: ${bios}, photos added: ${photos}.`)
  if (unresolved.length) {
    console.log(`\nNot on Wikipedia (${unresolved.length}) — candidates for a publisher-site / manual pass:`)
    for (const u of unresolved) console.log(`  · ${u}`)
  }
}

main().catch(console.error)
