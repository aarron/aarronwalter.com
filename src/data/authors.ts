import authorsJson from './author-info.json'

export interface AuthorInfo {
  /** Resolved Open Library display name (may differ slightly from books.ts). */
  name: string | null
  bio: string | null
  photoUrl: string | null
  birthYear: string | null
  deathYear?: string | null
  olKey: string | null
  olUrl: string | null
  wikiUrl?: string | null
}

// Keyed by individual author name (co-authored books credit each author).
export const authors = authorsJson as Record<string, AuthorInfo>

/** Split a book's credit string ("A and B", "A & B", "A, B") into individual authors. */
export function splitAuthors(authorString: string): string[] {
  return authorString.split(/\s+and\s+|\s*&\s*|,\s+/).map(s => s.trim()).filter(Boolean)
}

/** Every author of a book, with their profile (falling back to a name-only entry). */
export function authorsForBook(authorString: string): AuthorInfo[] {
  return splitAuthors(authorString).map(
    name => authors[name] ?? { name, bio: null, photoUrl: null, birthYear: null, deathYear: null, olKey: null, olUrl: null, wikiUrl: null }
  )
}
