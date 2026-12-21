import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'bun:test'
import { flattenGleamTrack, GLEAM_TOUR_TRACKS, type GleamTourTrackId } from './gleam-tour'

const DOCS_3ED_DIR = path.resolve(import.meta.dir, '..', '..', 'docs', '3ed')

function findMdFiles(dir: string): string[] {
  const result: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) result.push(...findMdFiles(full))
    else if (entry.name.endsWith('.md')) result.push(full)
  }
  return result.sort()
}

describe('gleam-tour tracks', () => {
  it('defines unique anchors and valid tour.gleam.run URLs for both tracks', () => {
    const expectedCounts: Record<GleamTourTrackId, number> = {
      'functions-and-control': 25,
      'lists-and-data': 26,
    }

    for (const trackId of Object.keys(GLEAM_TOUR_TRACKS) as GleamTourTrackId[]) {
      const lessons = flattenGleamTrack(trackId)
      expect(lessons).toHaveLength(expectedCounts[trackId])

      const anchors = new Set<string>()
      for (const lesson of lessons) {
        expect(anchors.has(lesson.anchor)).toBe(false)
        anchors.add(lesson.anchor)
        expect(lesson.url.startsWith('https://tour.gleam.run/')).toBe(true)
        expect(lesson.url.endsWith('/')).toBe(true)
      }
    }
  })

  it('covers every Gleam appendix anchor linked from docs/3ed/', () => {
    const anchorsByRoute: Record<string, Set<string>> = {
      'gleam-functions-and-control': new Set(
        flattenGleamTrack('functions-and-control').map((l) => l.anchor),
      ),
      'gleam-lists-and-data': new Set(flattenGleamTrack('lists-and-data').map((l) => l.anchor)),
    }
    const linkRe = /\/3ed\/(gleam-functions-and-control|gleam-lists-and-data)#([a-z0-9-]+)/g

    let checked = 0
    for (const filePath of findMdFiles(DOCS_3ED_DIR)) {
      const content = fs.readFileSync(filePath, 'utf-8')
      for (const match of content.matchAll(linkRe)) {
        const [, route, anchor] = match
        checked += 1
        expect(anchorsByRoute[route].has(anchor)).toBe(true)
      }
    }
    expect(checked).toBeGreaterThan(0)
  })
})
