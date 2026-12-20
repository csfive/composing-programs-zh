import { ref } from 'vue'

export type ReadingEdition = 'classic' | '3ed'

export interface ReadingRecord {
  path: string
  title: string
  updatedAt: number
}

type ReadingHistoryStore = Partial<Record<ReadingEdition, ReadingRecord>>

const STORAGE_KEY = 'cp-zh:last-read:v1'

const history = ref<ReadingHistoryStore>({})
let hydrated = false

export function normalizeRoutePath(path: string): string {
  const clean =
    path
      .split(/[?#]/)[0]
      ?.replace(/\.html$/, '')
      .replace(/\/index$/, '/') ?? '/'
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1)
  return clean || '/'
}

export function detectEdition(path: string): ReadingEdition {
  const norm = normalizeRoutePath(path)
  return norm === '/3ed' || norm.startsWith('/3ed/') ? '3ed' : 'classic'
}

export function isTrackableChapter(path: string): boolean {
  const norm = normalizeRoutePath(path)
  return norm !== '/' && norm !== '/3ed' && norm !== '/glossary'
}

export function cleanChapterTitle(title: string): string {
  return title.replace(/\s*·\s*第三版$/, '').trim()
}

function isValidRecord(value: unknown): value is ReadingRecord {
  if (!value || typeof value !== 'object') return false
  const rec = value as Record<string, unknown>
  return (
    typeof rec.path === 'string' &&
    rec.path.startsWith('/') &&
    !rec.path.startsWith('//') &&
    typeof rec.title === 'string' &&
    rec.title.length > 0 &&
    typeof rec.updatedAt === 'number'
  )
}

function hydrate(): void {
  if (hydrated || typeof window === 'undefined') return
  hydrated = true
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const next: ReadingHistoryStore = {}
    if (isValidRecord(parsed.classic)) next.classic = parsed.classic
    if (isValidRecord(parsed['3ed'])) next['3ed'] = parsed['3ed']
    history.value = next
  } catch {
    history.value = {}
  }
}

function persist(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history.value))
  } catch {
    // Ignore storage quota / privacy-mode errors
  }
}

export function useReadingHistory() {
  hydrate()

  function recordVisit(path: string, title: string): void {
    const norm = normalizeRoutePath(path)
    const cleaned = cleanChapterTitle(title)
    if (!isTrackableChapter(norm) || !cleaned) return

    const edition = detectEdition(norm)
    history.value = {
      ...history.value,
      [edition]: {
        path: norm,
        title: cleaned,
        updatedAt: Date.now(),
      },
    }
    persist()
  }

  function getLastRead(edition: ReadingEdition): ReadingRecord | null {
    return history.value[edition] ?? null
  }

  return {
    history,
    recordVisit,
    getLastRead,
  }
}
