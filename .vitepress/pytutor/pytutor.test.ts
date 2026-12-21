import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'bun:test'
import tracesJson from '../data/pytutor-traces.json'
import type { TutorStep, TutorTraceMap } from './types'
import { computeStepChanges, getVisibleDiagramState, hashTutorCode } from './utils'

const traces = tracesJson as unknown as TutorTraceMap
const DOCS_DIR = path.resolve(import.meta.dir, '..', '..', 'docs')
const FENCE_RE = /```(?:py|python)\s+tutor([^\n]*)\n([\s\S]*?)```/g

function findMdFiles(dir: string): string[] {
  const result: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) result.push(...findMdFiles(full))
    else if (entry.name.endsWith('.md')) result.push(full)
  }
  return result.sort()
}

describe('pytutor traces and diagram state', () => {
  it('covers every py tutor fence in docs/ with valid steps and no orphaned traces', () => {
    const seenHashes = new Set<string>()
    let totalFences = 0

    for (const filePath of findMdFiles(DOCS_DIR)) {
      const content = fs.readFileSync(filePath, 'utf-8')
      for (const match of content.matchAll(FENCE_RE)) {
        totalFences += 1
        const flags = match[1].trim()
        const code = match[2].replace(/\r\n/g, '\n').replace(/\n$/, '')
        const hash = hashTutorCode(code)
        seenHashes.add(hash)
        const trace = traces[hash]

        expect(trace).toBeDefined()
        expect(trace.code).toBe(code)
        expect(trace.steps.length).toBeGreaterThan(0)

        const stepFlag = flags.split(/\s+/).find((part) => part.startsWith('step='))
        if (stepFlag) {
          const stepNum = Number.parseInt(stepFlag.slice(5), 10)
          expect(stepNum).toBeGreaterThanOrEqual(0)
          expect(stepNum).toBeLessThan(trace.steps.length)
        }

        for (const step of trace.steps) {
          expect(step.frames[0]?.id).toBe(0)
          expect(step.frames.filter((f) => f.highlighted)).toHaveLength(1)
        }
      }
    }

    expect(totalFences).toBeGreaterThan(0)
    expect(Object.keys(traces)).toHaveLength(seenHashes.size)
  })

  it('resolves closure parent fixpoint and cycle-safe BFS heap columns', () => {
    const step: TutorStep = {
      line: 5,
      prevLine: 4,
      event: 'line',
      frames: [
        {
          id: 0,
          name: 'Global frame',
          parentId: null,
          active: true,
          highlighted: false,
          locals: [
            ['fn', { ref: 'h1' }],
            ['cyc', { ref: 'h2' }],
          ],
        },
        {
          id: 1,
          name: 'outer',
          parentId: 0,
          active: false,
          highlighted: false,
          locals: [['helper', { ref: 'h3' }]],
          returnVal: { ref: 'h1' },
        },
        {
          id: 2,
          name: 'deep_env',
          parentId: 0,
          active: false,
          highlighted: false,
          locals: [['secret', 99]],
        },
        {
          id: 3,
          name: 'dead',
          parentId: 0,
          active: false,
          highlighted: false,
          locals: [['x', { ref: 'h4' }]],
        },
        {
          id: 4,
          name: 'curr',
          parentId: 0,
          active: true,
          highlighted: true,
          locals: [['z', 1]],
        },
      ],
      heap: {
        h1: { type: 'function', name: 'inner', params: 'x', parentId: 1, builtin: false },
        h2: { type: 'list', items: [{ ref: 'h2' }, { ref: 'h5' }] },
        h3: { type: 'function', name: 'sub', params: '', parentId: 2, builtin: false },
        h4: { type: 'list', items: [1, 2] },
        h5: { type: 'dict', entries: [['k', { ref: 'h2' }]] },
      },
    }

    const nonCumulative = getVisibleDiagramState(step, false)
    expect(nonCumulative.frames.map((f) => f.id)).toEqual([0, 1, 2, 4])
    expect(nonCumulative.columns.map((c) => c.map((e) => e.id))).toEqual([
      ['h1', 'h2', 'h3'],
      ['h5'],
    ])

    const cumulative = getVisibleDiagramState(step, true)
    expect(cumulative.frames.map((f) => f.id)).toEqual([0, 1, 2, 3, 4])
  })

  it('detects per-step mutated bindings and heap cells', () => {
    const prev: TutorStep = {
      line: 1,
      prevLine: null,
      event: 'line',
      frames: [
        {
          id: 0,
          name: 'Global frame',
          parentId: null,
          active: true,
          highlighted: true,
          locals: [
            ['x', 1],
            ['lst', { ref: 'h1' }],
          ],
        },
      ],
      heap: { h1: { type: 'list', items: ['a', 'b', 'c'] } },
    }
    const curr: TutorStep = {
      ...prev,
      line: 2,
      frames: [
        {
          ...prev.frames[0],
          locals: [
            ['x', 2],
            ['lst', { ref: 'h1' }],
          ],
        },
        {
          id: 1,
          name: 'approx_eq',
          parentId: 0,
          active: true,
          highlighted: true,
          locals: [
            ['a', 1],
            ['b', 2],
          ],
        },
      ],
      heap: { h1: { type: 'list', items: ['X', 'b', 'c'] } },
    }

    const diff = computeStepChanges(prev, curr)
    expect(diff.newFrames.has(1)).toBe(true)
    expect(diff.changedBindings.has('1:a')).toBe(false)
    expect(diff.changedBindings.has('0:x')).toBe(true)
    expect(diff.changedHeapCells.has('h1:0')).toBe(true)
    expect(diff.changedHeapCells.has('h1:1')).toBe(false)
  })
})
