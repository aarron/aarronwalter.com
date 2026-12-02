/**
 * Normalises book descriptions in src/data/book-covers.json — strips the garbage
 * that leaks in from Open Library / iTunes / publisher feeds (escaped backslashes,
 * HTML entities, non-breaking spaces, "Duplicate of <url>" and "from: <url>"
 * plumbing, embedded newlines, double spaces). A blurb that is nothing but a URL
 * is cleared to null so the UI shows its empty state instead.
 *
 *   node --experimental-strip-types scripts/clean-descriptions.ts          # dry run (prints diffs)
 *   node --experimental-strip-types scripts/clean-descriptions.ts --write  # apply
 */
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/data/book-covers.json')

export function cleanDescription(raw: string | null | undefined): string | null {
  if (!raw) return null
  let t = raw

  // Decode numeric + a few named HTML entities that slip through unrendered.
  t = t.replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
  t = t.replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(parseInt(n, 10)))
  t = t
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&(?:apos|#39);/gi, '’')
    .replace(/&ldquo;/gi, '“')
    .replace(/&rdquo;/gi, '”')
    .replace(/&lsquo;/gi, '‘')
    .replace(/&rsquo;/gi, '’')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')

  // Un-escape leaked \" then drop any remaining stray backslashes (escaped markup).
  t = t.replace(/\\"/g, '"').replace(/\\/g, '')

  // Strip leaked markdown bold markers (never legitimate in a prose blurb).
  t = t.replace(/\*\*/g, '')

  // Strip Open Library / publisher plumbing prefixes.
  t = t.replace(/^\s*\.?\s*from:\s*https?:\/\/\S+\s*/i, '')
  t = t.replace(/^\s*duplicate of\s+https?:\/\/\S+\s*/i, '')

  // Normalise whitespace: nbsp, newlines → single space; collapse runs.
  t = t.replace(/ /g, ' ')
  t = t.replace(/[ \t]*[\r\n]+[ \t]*/g, ' ')
  t = t.replace(/[ \t]{2,}/g, ' ')
  t = t.trim()

  // Nothing but a bare URL, or now empty → no usable blurb.
  if (/^https?:\/\/\S+$/i.test(t)) return null
  if (t.length < 3) return null
  return t
}

function main() {
  const write = process.argv.includes('--write')
  const data: Record<string, { description?: string | null }> = JSON.parse(readFileSync(OUT, 'utf8'))
  let changed = 0, cleared = 0
  for (const [k, v] of Object.entries(data)) {
    if (!v || typeof v.description !== 'string') continue
    const cleaned = cleanDescription(v.description)
    if (cleaned !== v.description) {
      changed++
      if (cleaned === null) cleared++
      if (!write) {
        console.log(`\n=== ${k} ===`)
        console.log(`  before: ${JSON.stringify(v.description.slice(0, 160))}`)
        console.log(`  after:  ${cleaned === null ? '(cleared → null)' : JSON.stringify(cleaned.slice(0, 160))}`)
      }
      if (write) v.description = cleaned ?? undefined
    }
  }
  if (write) {
    // Drop keys we cleared to undefined so they serialise away.
    for (const v of Object.values(data)) if (v && v.description == null) delete (v as any).description
    writeFileSync(OUT, JSON.stringify(data, null, 2))
    console.log(`\nWrote ${OUT}. Cleaned ${changed} descriptions (${cleared} cleared to empty).`)
  } else {
    console.log(`\nDry run: ${changed} descriptions would change (${cleared} cleared to empty). Re-run with --write to apply.`)
  }
}

main()
