import authorsJson from './author-info.json'

export interface AuthorInfo {
  /** Resolved Open Library display name (may differ slightly from books.ts). */
  name: string | null
  bio: string | null
  photoUrl: string | null
  birthYear: string | null
  olKey: string | null
  olUrl: string | null
  wikiUrl?: string | null
}

// Keyed by the exact author string used in books.ts.
export const authors = authorsJson as Record<string, AuthorInfo>
