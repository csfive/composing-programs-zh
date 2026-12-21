import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'bun:test'
import {
  EDITION_CHAPTER_PAIRS,
  getEditionCounterpart,
  getOppositeEditionTarget,
} from './edition-map'

const DOCS_DIR = path.resolve(import.meta.dir, '..', '..', 'docs')

function resolveDocFile(route: string): boolean {
  if (route.startsWith('/3ed/')) {
    const slug = route.slice('/3ed/'.length)
    for (const dir of ['1', '2', '3', 'appendix']) {
      if (fs.existsSync(path.join(DOCS_DIR, '3ed', dir, `${slug}.md`))) return true
    }
    return false
  }
  const parts = route.slice(1).split('/')
  if (parts.length !== 2) return false
  return fs.existsSync(path.join(DOCS_DIR, 'classic', parts[0], `${parts[1]}.md`))
}

describe('edition-map', () => {
  it('maps every paired route to an existing Markdown file in docs/', () => {
    for (const [classicPath, ed3Path] of EDITION_CHAPTER_PAIRS) {
      expect(resolveDocFile(classicPath)).toBe(true)
      expect(resolveDocFile(ed3Path)).toBe(true)
      expect(getEditionCounterpart(classicPath)?.path).toBe(ed3Path)
      expect(getEditionCounterpart(ed3Path)?.path).toBe(classicPath)
    }
  })

  it('normalizes trailing slashes and .html extensions and falls back to edition landing pages', () => {
    expect(getEditionCounterpart('/1/3.html')?.path).toBe('/3ed/defining-new-functions')
    expect(getEditionCounterpart('/3ed/defining-new-functions/')?.path).toBe('/1/3')
    expect(getEditionCounterpart('/')).toBeNull()
    expect(getEditionCounterpart('/4/8')).toBeNull()

    expect(getOppositeEditionTarget('/1/3')).toMatchObject({
      edition: '3ed',
      path: '/3ed/defining-new-functions',
      shortLabel: '3ed',
    })
    expect(getOppositeEditionTarget('/4/8')).toMatchObject({
      edition: '3ed',
      path: '/3ed/',
      shortLabel: '3ed',
    })
    expect(getOppositeEditionTarget('/3ed/examples')).toMatchObject({
      edition: 'classic',
      path: '/',
      shortLabel: '经典版',
    })
  })
})
