export interface HighlightSpan {
  text: string
  matched: boolean
}

const CJK_RUN_RE = /[\u4e00-\u9fff]+/
const WORD_TOKEN_RE = /[A-Za-z0-9_]+|[\u4e00-\u9fff]+/g

const zhSegmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('zh-Hans', { granularity: 'word' })
    : null

/**
 * CJK-aware tokenizer shared between VitePress build-time indexing and
 * client-side MiniSearch queries. Emits Intl.Segmenter words plus overlapping
 * 2-char CJK bigrams for longer runs so sub-phrases like "高阶" or "环境图"
 * match reliably regardless of segmentation boundaries.
 */
export function tokenizeCjkAware(text: string): string[] {
  const tokens: string[] = []
  const seen = new Set<string>()
  const push = (tok: string) => {
    const clean = tok.trim()
    if (!clean || seen.has(clean)) return
    seen.add(clean)
    tokens.push(clean)
  }

  if (zhSegmenter) {
    for (const seg of zhSegmenter.segment(text)) {
      if (!seg.isWordLike) continue
      push(seg.segment)
    }
  } else {
    for (const match of text.matchAll(WORD_TOKEN_RE)) {
      const run = match[0]
      push(run)
      if (CJK_RUN_RE.test(run) && run.length >= 2) {
        for (let i = 0; i < run.length - 1; i += 1) {
          push(run.slice(i, i + 2))
        }
      }
    }
  }

  return tokens
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function extractExactTerms(query: string): string[] {
  const trimmed = query.trim()
  if (!trimmed) return []
  const parts = [...new Set(trimmed.split(/\s+/).filter(Boolean))]
  return parts.sort((a, b) => b.length - a.length)
}

function extractFallbackTerms(query: string): string[] {
  const terms = new Set<string>(extractExactTerms(query))
  for (const tok of tokenizeCjkAware(query)) {
    if (tok.length >= 2 || /^[A-Za-z0-9_]+$/.test(tok)) {
      terms.add(tok)
    }
  }
  return [...terms].sort((a, b) => b.length - a.length)
}

function selectHighlightTerms(text: string, query: string): string[] {
  const lower = text.toLowerCase()
  const exact = extractExactTerms(query)
  const matchedExact = exact.filter((term) => lower.includes(term.toLowerCase()))
  if (matchedExact.length > 0) return matchedExact
  return extractFallbackTerms(query)
}

export function highlightQuerySpans(text: string, query: string): HighlightSpan[] {
  const terms = selectHighlightTerms(text, query)
  if (!text || terms.length === 0) return [{ text, matched: false }]

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi')
  const parts = text.split(pattern).filter((part) => part.length > 0)
  const lowerTerms = new Set(terms.map((t) => t.toLowerCase()))

  return parts.map((part) => ({
    text: part,
    matched: lowerTerms.has(part.toLowerCase()),
  }))
}

export function extractContextSnippet(
  rawText: string,
  query: string,
  maxLength = 84,
): HighlightSpan[] | null {
  const normalized = rawText.replace(/\s+/g, ' ').trim()
  if (!normalized) return null

  const terms = selectHighlightTerms(normalized, query)
  if (terms.length === 0) return null

  const lower = normalized.toLowerCase()
  let bestIdx = -1
  let bestLen = 0

  for (const term of terms) {
    const idx = lower.indexOf(term.toLowerCase())
    if (idx !== -1) {
      bestIdx = idx
      bestLen = term.length
      break
    }
  }

  if (bestIdx === -1) return null

  const lead = Math.max(12, Math.floor((maxLength - bestLen) * 0.35))
  const start = Math.max(0, bestIdx - lead)
  const end = Math.min(normalized.length, start + maxLength)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < normalized.length ? '…' : ''
  const slice = `${prefix}${normalized.slice(start, end).trim()}${suffix}`

  return highlightQuerySpans(slice, query)
}
