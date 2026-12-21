import type { MarkdownRenderer } from 'vitepress'

const FENCE_TITLE_RE = /\[([^\]]+)\]/

export function extractFenceTitle(info: string): string | null {
  const match = info.match(FENCE_TITLE_RE)
  const title = match?.[1]?.trim()
  return title ? title : null
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const FILE_ICON_SVG =
  '<svg class="cp-code-block__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>'

/**
 * Wrap standalone fenced code blocks with `[filename]` in their info string
 * (e.g. ```python [tree.py]) in a file-header container. Runs in the core ruler
 * so VitePress's post-config `preWrapperPlugin` preserves the wrapper intact.
 */
export function codeTitlePlugin(md: MarkdownRenderer): void {
  md.core.ruler.after('inline', 'cp_code_title', (state) => {
    const tokens = state.tokens
    let codeGroupDepth = 0

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i]
      if (token.type === 'container_code-group_open') {
        codeGroupDepth += 1
        continue
      }
      if (token.type === 'container_code-group_close') {
        codeGroupDepth = Math.max(0, codeGroupDepth - 1)
        continue
      }
      if (token.type !== 'fence' || codeGroupDepth > 0) continue

      const title = extractFenceTitle(token.info)
      if (!title) continue

      const openToken = new state.Token('html_block', '', 0)
      openToken.content = `<div class="cp-code-block"><div class="cp-code-block__header">${FILE_ICON_SVG}<span class="cp-code-block__title">${escapeHtml(title)}</span></div>\n`

      const closeToken = new state.Token('html_block', '', 0)
      closeToken.content = '</div>\n'

      tokens.splice(i, 1, openToken, token, closeToken)
      i += 2
    }
  })
}
