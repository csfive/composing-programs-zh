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

const PYTHON_ICON_SVG =
  '<svg class="cp-code-block__icon cp-code-block__icon--python" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.914 2C7.326 2 7.612 3.988 7.612 3.988l.005 2.062h4.38v.619H5.876S2.938 6.336 2.938 11c0 4.663 2.564 4.499 2.564 4.499h1.53v-2.164s-.082-2.564 2.523-2.564h4.345s2.441.04 2.441-2.36V4.415S16.712 2 11.914 2Zm-2.416 1.394a.787.787 0 1 1 0 1.575.787.787 0 0 1 0-1.575Z"/><path d="M12.086 22c4.588 0 4.302-1.988 4.302-1.988l-.005-2.062h-4.38v-.619h6.121S21.062 17.664 21.062 13c0-4.663-2.564-4.499-2.564-4.499h-1.53v2.164s.082 2.564-2.523 2.564H10.1s-2.441-.04-2.441 2.36v3.996S7.288 22 12.086 22Zm2.416-1.394a.787.787 0 1 1 0-1.575.787.787 0 0 1 0 1.575Z" opacity="0.65"/></svg>'

const SHELL_ICON_SVG =
  '<svg class="cp-code-block__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>'

const SQL_ICON_SVG =
  '<svg class="cp-code-block__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>'

const FILE_ICON_SVG =
  '<svg class="cp-code-block__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>'

export function selectFenceIcon(title: string, info: string): string {
  const lower = title.toLowerCase()
  const lang = info.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  if (lower.endsWith('.py') || lang === 'python' || lang === 'py') return PYTHON_ICON_SVG
  if (lower.endsWith('.sql') || lang === 'sql') return SQL_ICON_SVG
  if (lower.endsWith('.sh') || lang === 'sh' || lang === 'bash' || lang === 'shell') {
    return SHELL_ICON_SVG
  }
  return FILE_ICON_SVG
}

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

      const iconSvg = selectFenceIcon(title, token.info)
      const openToken = new state.Token('html_block', '', 0)
      openToken.content = `<div class="cp-code-block"><div class="cp-code-block__header">${iconSvg}<span class="cp-code-block__title">${escapeHtml(title)}</span></div>\n`

      const closeToken = new state.Token('html_block', '', 0)
      closeToken.content = '</div>\n'

      tokens.splice(i, 1, openToken, token, closeToken)
      i += 2
    }
  })
}
