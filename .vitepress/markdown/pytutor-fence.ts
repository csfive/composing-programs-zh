import type { MarkdownRenderer } from 'vitepress'

export interface PythonTutorOptions {
  code: string
  step?: number
  cumulative?: boolean
}

export interface TutorFlags {
  step: number
  cumulative: boolean
  height: number
}

function normalizeTutorStep(step?: number): number {
  return typeof step === 'number' && Number.isFinite(step) && step > 0 ? Math.floor(step) : 0
}

export function buildPythonTutorUrl({
  code,
  step = 0,
  cumulative = true,
}: PythonTutorOptions): string {
  const normalizedStep = normalizeTutorStep(step)
  const lines = code.split('\n')
  const maxCol = lines.reduce((max, line) => Math.max(max, line.length), 0)
  const codeDivWidth = Math.min(340, Math.max(240, 84 + maxCol * 7))
  const codeDivHeight = Math.min(440, Math.max(220, 40 + lines.length * 20))
  return `https://pythontutor.com/iframe-embed.html#code=${encodeURIComponent(code)}&codeDivHeight=${codeDivHeight}&codeDivWidth=${codeDivWidth}&cumulative=${cumulative}&curInstr=${normalizedStep}&origin=composingprograms.js&py=3&rawInputLstJSON=%5B%5D`
}

export function buildPythonTutorViewUrl({
  code,
  step = 0,
  cumulative = true,
}: PythonTutorOptions): string {
  const normalizedStep = normalizeTutorStep(step)
  return `https://pythontutor.com/visualize.html#code=${encodeURIComponent(code)}&cumulative=${cumulative}&curInstr=${normalizedStep}&heapPrimitives=nevernest&mode=display&origin=composingprograms.js&py=3&rawInputLstJSON=%5B%5D`
}

/**
 * Parse flags from a ```py tutor fence (e.g. `step=3 cumulative=false height=480`).
 */
export function parseTutorFlags(flags: string[], code: string): TutorFlags {
  let step = 0
  let cumulative = true
  let height: number | null = null

  for (const flag of flags) {
    if (flag.startsWith('step=')) {
      const parsed = Number.parseInt(flag.slice(5), 10)
      step = Number.isFinite(parsed) && parsed > 0 ? parsed : 0
    } else if (flag.startsWith('cumulative=')) {
      const value = flag.slice(11).toLowerCase()
      if (value === 'false') cumulative = false
      else if (value === 'true') cumulative = true
    } else if (flag.startsWith('height=')) {
      const parsed = Number.parseInt(flag.slice(7), 10)
      if (Number.isFinite(parsed) && parsed > 0) height = parsed
    }
  }

  if (height == null) {
    const lines = code.split('\n').length
    height = Math.min(660, Math.max(380, 260 + lines * 24))
  }

  return { step, cumulative, height }
}

/**
 * Turn ```py tutor / ```python tutor fences into lazy Python Tutor embeds.
 */
export function pytutorFencePlugin(md: MarkdownRenderer): void {
  const defaultFence = md.renderer.rules.fence

  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const [lang, ...flags] = token.info.trim().split(/\s+/)

    if ((lang !== 'py' && lang !== 'python') || !flags.includes('tutor')) {
      return defaultFence?.(tokens, idx, options, env, self) ?? ''
    }

    const code = token.content.replace(/\n$/, '')
    const { step, cumulative, height } = parseTutorFlags(flags, code)
    const codeAttr = JSON.stringify(code).replace(/'/g, '&#39;')

    return `<ClientOnly><PythonTutorBlock :code='${codeAttr}' :step="${step}" :height="${height}" :cumulative="${cumulative}" /></ClientOnly>\n`
  }
}
