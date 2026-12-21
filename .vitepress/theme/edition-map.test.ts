import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'bun:test'
import { EDITION_CHAPTER_PAIRS, getEditionCounterpart } from './edition-map'

const DOCS_DIR = path.resolve(import.meta.dir, '..', '..', 'docs')

function resolveDocFile(route: string): boolean {
  if (route.startsWith('/3ed/')) {
    const slug = route.slice('/3ed/'.length)
    return ['1', '2', '3', 'appendix'].some((dir) =>
      fs.existsSync(path.join(DOCS_DIR, '3ed', dir, `${slug}.md`)),
    )
  }
  const [ch, sec] = route.slice(1).split('/')
  return Boolean(ch && sec && fs.existsSync(path.join(DOCS_DIR, 'classic', ch, `${sec}.md`)))
}

describe('edition-map', () => {
  it('maps every paired route bidirectionally to an existing Markdown file', () => {
    for (const [classicPath, ed3Path] of EDITION_CHAPTER_PAIRS) {
      expect(resolveDocFile(classicPath)).toBe(true)
      expect(resolveDocFile(ed3Path)).toBe(true)
      expect(getEditionCounterpart(classicPath)?.path).toBe(ed3Path)
      expect(getEditionCounterpart(ed3Path)?.path).toBe(classicPath)
    }
  })
})
