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

function isInsideCodeGroup(tokens: { type: string }[], idx: number): boolean {
  let depth = 0
  for (let i = idx - 1; i >= 0; i -= 1) {
    const type = tokens[i].type
    if (type === 'container_code-group_close') depth += 1
    else if (type === 'container_code-group_open') {
      if (depth === 0) return true
      depth -= 1
    }
  }
  return false
}

const FILE_ICON_SVG =
  '<svg class="cp-code-block__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>'

/**
 * Render a file header bar above standalone fenced code blocks with `[filename]`
 * in their info string (e.g. ```python [tree.py]), while leaving code-group tabs
 * to VitePress's native container plugin.
 */
export function codeTitlePlugin(md: MarkdownRenderer): void {
  const defaultFence = md.renderer.rules.fence

  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const rendered = defaultFence?.(tokens, idx, options, env, self) ?? ''
    if (!rendered || isInsideCodeGroup(tokens, idx)) return rendered

    const title = extractFenceTitle(tokens[idx].info)
    if (!title) return rendered

    return `<div class="cp-code-block"><div class="cp-code-block__header">${FILE_ICON_SVG}<span class="cp-code-block__title">${escapeHtml(title)}</span></div>${rendered}</div>\n`
  }
}
