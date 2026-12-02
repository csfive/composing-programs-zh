import type { MarkdownRenderer } from 'vitepress'
import { cleanFenceCode } from '../scheme/parse'

/**
 * Turn ```scheme run fences into an interactive, runnable block.
 *
 * Plain ```scheme fences stay as normal highlighted code blocks.
 */
export function schemeFencePlugin(md: MarkdownRenderer): void {
  const defaultFence = md.renderer.rules.fence

  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const [lang, ...flags] = token.info.trim().split(/\s+/)

    if (lang !== 'scheme' || !flags.includes('run')) {
      return defaultFence?.(tokens, idx, options, env, self) ?? ''
    }

    const fenceEnv = env as { schemeBlockIndex?: number }
    if (fenceEnv.schemeBlockIndex == null) fenceEnv.schemeBlockIndex = 0
    const index = fenceEnv.schemeBlockIndex++
    const code = cleanFenceCode(token.content)
    const codeAttr = JSON.stringify(code).replace(/'/g, '&#39;')

    return `<ClientOnly><SchemeRunBlock :index="${index}" :code='${codeAttr}' /></ClientOnly>\n`
  }
}
