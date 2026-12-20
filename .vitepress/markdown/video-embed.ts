import type { MarkdownRenderer } from 'vitepress'

export interface VideoEmbedMeta {
  videoId: string
  title: string
  url: string
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/

/**
 * Extract an 11-character YouTube video ID from common YouTube URLs.
 */
export function extractYouTubeId(rawUrl: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  let candidate: string | null = null

  if (host === 'youtu.be') {
    candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (parsed.pathname === '/watch') {
      candidate = parsed.searchParams.get('v')
    } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
      candidate = parsed.pathname.split('/')[2] ?? null
    }
  }

  return candidate && YOUTUBE_ID_RE.test(candidate) ? candidate : null
}

/**
 * Parse a standalone video link line like `视频：[定义函数](https://www.youtube.com/watch?v=...)`.
 */
export function parseVideoBlockquote(content: string): VideoEmbedMeta | null {
  const match = content.trim().match(/^视频[：:]\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)
  if (!match) return null

  const title = match[1].trim()
  const url = match[2].trim()
  const videoId = extractYouTubeId(url)
  if (!title || !videoId) return null

  return { videoId, title, url }
}

function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/**
 * Transform standalone `> 视频：[标题](https://www.youtube.com/watch?v=...)`
 * blockquotes into `<VideoEmbed ... />` components while keeping Markdown clean.
 */
export function videoEmbedPlugin(md: MarkdownRenderer): void {
  md.core.ruler.after('inline', 'cp_video_embed', (state) => {
    const tokens = state.tokens
    for (let i = 0; i <= tokens.length - 5; i += 1) {
      const t0 = tokens[i]
      const t1 = tokens[i + 1]
      const t2 = tokens[i + 2]
      const t3 = tokens[i + 3]
      const t4 = tokens[i + 4]

      if (
        t0.type !== 'blockquote_open' ||
        t1.type !== 'paragraph_open' ||
        t2.type !== 'inline' ||
        t3.type !== 'paragraph_close' ||
        t4.type !== 'blockquote_close'
      ) {
        continue
      }

      const meta = parseVideoBlockquote(t2.content)
      if (!meta) continue

      const htmlToken = new state.Token('html_block', '', 0)
      htmlToken.content = `<VideoEmbed video-id="${escapeAttr(meta.videoId)}" title="${escapeAttr(meta.title)}" url="${escapeAttr(meta.url)}" />\n`
      tokens.splice(i, 5, htmlToken)
    }
  })
}
