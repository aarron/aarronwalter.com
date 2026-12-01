import type { Metadata } from 'next'
import ReadingView from './ReadingView'

export const metadata: Metadata = {
  title: 'Reading — Aarron Walter',
  description: 'Books Aarron Walter has read, organized by year.',
}

export default function ReadingPage() {
  return <ReadingView />
}
