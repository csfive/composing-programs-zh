import type { MarkdownRenderer } from 'vitepress'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/**
 * Render a quiet original-source subtitle directly beneath the page's first H1
 * when `frontmatter.source` is provided (pure SSR, zero layout shift).
 */
export function sourceSubtitlePlugin(md: MarkdownRenderer): void {
  const defaultHeadingClose = md.renderer.rules.heading_close

  md.renderer.rules.heading_close = (tokens, idx, options, env, self) => {
    const rendered = defaultHeadingClose
      ? defaultHeadingClose(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options)

    const token = tokens[idx]
    if (token.tag !== 'h1') return rendered

    const state = env as {
      frontmatter?: { source?: unknown; sourceTitle?: unknown }
      __cpSourceSubtitleInjected?: boolean
    }
    if (state.__cpSourceSubtitleInjected) return rendered

    const source =
      typeof state.frontmatter?.source === 'string' ? state.frontmatter.source.trim() : ''
    if (!source) return rendered

    state.__cpSourceSubtitleInjected = true
    const rawTitle =
      typeof state.frontmatter?.sourceTitle === 'string' && state.frontmatter.sourceTitle.trim()
        ? state.frontmatter.sourceTitle.trim()
        : source

    return (
      `${rendered}` +
      `<p class="cp-source-subtitle">` +
      `<span class="cp-source-subtitle__label">原文</span>` +
      `<span class="cp-source-subtitle__dot" aria-hidden="true">·</span>` +
      `<a class="cp-source-subtitle__link" href="${escapeHtml(source)}" target="_blank" rel="noreferrer">` +
      `${escapeHtml(rawTitle)} <span class="cp-source-subtitle__arrow" aria-hidden="true">↗</span>` +
      `</a>` +
      `</p>\n`
    )
  }
}
