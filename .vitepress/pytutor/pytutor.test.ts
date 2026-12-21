import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'bun:test'
import tracesJson from '../data/pytutor-traces.json'
import { applyArrowHighlights, computeTargetOffsets, type ArrowGeometry } from './arrows'
import type { TutorStep, TutorTraceMap } from './types'
import {
  computeStepChanges,
  formatFrameLabel,
  formatParentTag,
  formatPrimitive,
  getVisibleDiagramState,
  hashTutorCode,
  isTutorRef,
  tokenizePythonLine,
} from './utils'

const traces = tracesJson as unknown as TutorTraceMap
const ROOT_DIR = path.resolve(import.meta.dir, '..', '..')
const DOCS_DIR = path.join(ROOT_DIR, 'docs')
const FENCE_RE = /```(?:py|python)\s+tutor([^\n]*)\n([\s\S]*?)```/g

function findTraceBySubstring(substr: string) {
  const entry = Object.values(traces).find((trace) => trace.code.includes(substr))
  if (!entry) {
    throw new Error(`Trace not found for substring: ${substr}`)
  }
  return entry
}

function findMdFiles(dir: string): string[] {
  const result: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      result.push(...findMdFiles(full))
    } else if (entry.name.endsWith('.md')) {
      result.push(full)
    }
  }
  return result.sort()
}

describe('hashTutorCode and primitive formatting helpers', () => {
  it('computes 16-char lowercase dual FNV-1a hashes matching Python traces', () => {
    const samples = [
      '',
      'from math import pi\ntau = 2 * pi',
      "def greet():\n    return '你好，世界'",
      'def square(x):\n    return x * x',
    ]
    for (const sample of samples) {
      const digest = hashTutorCode(sample)
      expect(digest).toMatch(/^[0-9a-f]{16}$/)
    }
    expect(hashTutorCode('from math import pi\ntau = 2 * pi')).toBe(
      hashTutorCode('from math import pi\ntau = 2 * pi'),
    )
    expect(hashTutorCode('x = 1')).not.toBe(hashTutorCode('x = 2'))
  })

  it('distinguishes TutorRef and formats primitives accurately', () => {
    expect(isTutorRef({ ref: 'h1' })).toBe(true)
    expect(isTutorRef(null)).toBe(false)
    expect(isTutorRef({ type: 'repr', value: 'nan' })).toBe(false)

    expect(formatPrimitive(null)).toEqual({ text: 'None', kind: 'keyword' })
    expect(formatPrimitive(true)).toEqual({ text: 'True', kind: 'keyword' })
    expect(formatPrimitive(false)).toEqual({ text: 'False', kind: 'keyword' })
    expect(formatPrimitive(42)).toEqual({ text: '42', kind: 'number' })
    expect(formatPrimitive(-0)).toEqual({ text: '0', kind: 'number' })
    expect(formatPrimitive('hello')).toEqual({ text: "'hello'", kind: 'string' })
    expect(formatPrimitive("it's")).toEqual({ text: '"it\'s"', kind: 'string' })
    expect(formatPrimitive('a\'b"c\n')).toEqual({ text: "'a\\'b\"c\\n'", kind: 'string' })
    expect(formatPrimitive({ type: 'repr', value: 'inf' })).toEqual({ text: 'inf', kind: 'repr' })
  })

  it('formats frame labels and parent tags', () => {
    expect(
      formatFrameLabel({
        id: 0,
        name: 'Global frame',
        parentId: null,
        active: true,
        highlighted: true,
        locals: [],
      }),
    ).toBe('Global')
    expect(
      formatFrameLabel({
        id: 2,
        name: 'square',
        parentId: 0,
        active: true,
        highlighted: true,
        locals: [['x', 5]],
      }),
    ).toBe('f2: square')
    expect(formatParentTag(null)).toBeNull()
    expect(formatParentTag(0)).toBe('parent=Global')
    expect(formatParentTag(3)).toBe('parent=f3')
  })
})

describe('tokenizePythonLine', () => {
  it('tokenizes keywords, builtins, numbers, strings with escapes, comments, and operators', () => {
    const line = '    nonlocal balance  # 1e-3 \'keep\' \\ "ok"'
    const tokens = tokenizePythonLine(line)
    expect(tokens.map((t) => t.text).join('')).toBe(line)
    expect(tokens.some((t) => t.type === 'keyword' && t.text === 'nonlocal')).toBe(true)
    expect(tokens.some((t) => t.type === 'ident' && t.text === 'balance')).toBe(true)
    expect(tokens.some((t) => t.type === 'comment' && t.text.startsWith('#'))).toBe(true)

    const expr = "def approx_eq(x, y, tolerance=1e-3): return abs(x - y) < len('a\\'b')"
    const exprTokens = tokenizePythonLine(expr)
    expect(exprTokens.map((t) => t.text).join('')).toBe(expr)
    expect(exprTokens.filter((t) => t.type === 'keyword').map((t) => t.text)).toEqual([
      'def',
      'return',
    ])
    expect(exprTokens.filter((t) => t.type === 'builtin').map((t) => t.text)).toEqual([
      'abs',
      'len',
    ])
    expect(exprTokens.some((t) => t.type === 'number' && t.text === '1e-3')).toBe(true)
    expect(exprTokens.some((t) => t.type === 'string' && t.text === "'a\\'b'")).toBe(true)
    expect(exprTokens.some((t) => t.type === 'operator' && t.text === '=')).toBe(true)
  })
})

describe('getVisibleDiagramState', () => {
  it('handles cumulative vs non-cumulative frame fixpoint and cycle-safe BFS heap columns', () => {
    const syntheticStep: TutorStep = {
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
          name: 'unrelated_returned',
          parentId: 0,
          active: false,
          highlighted: false,
          locals: [['dead', { ref: 'h4' }]],
          returnVal: 123,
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

    const nonCumulative = getVisibleDiagramState(syntheticStep, false)
    // Fixpoint: f0 (Global), f4 (active) -> h1.parentId=1 (f1) -> h3.parentId=2 (f2); f3 stays hidden
    expect(nonCumulative.frames.map((f) => f.id)).toEqual([0, 1, 2, 4])
    expect(nonCumulative.columns.map((col) => col.map((entry) => entry.id))).toEqual([
      ['h1', 'h2', 'h3'],
      ['h5'],
    ])

    const cumulative = getVisibleDiagramState(syntheticStep, true)
    expect(cumulative.frames.map((f) => f.id)).toEqual([0, 1, 2, 3, 4])
    expect(cumulative.columns.map((col) => col.map((entry) => entry.id))).toEqual([
      ['h1', 'h2', 'h3', 'h4'],
      ['h5'],
    ])
  })
})

describe('generated pytutor-traces.json coverage and textbook checkpoints', () => {
  it('covers all 85 py tutor fences in docs/ with valid steps and frame invariants', () => {
    const mdFiles = findMdFiles(DOCS_DIR)
    let totalFences = 0

    for (const filePath of mdFiles) {
      const content = fs.readFileSync(filePath, 'utf-8')
      for (const match of content.matchAll(FENCE_RE)) {
        totalFences += 1
        const flags = match[1].trim()
        const code = match[2].replace(/\r\n/g, '\n').replace(/\n$/, '')
        const digest = hashTutorCode(code)
        const trace = traces[digest]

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
          expect(step.frames.length).toBeGreaterThan(0)
          expect(step.frames[0].id).toBe(0)
          expect(step.frames[0].name).toBe('Global frame')
          expect(step.frames[0].parentId).toBeNull()
          const highlightedFrames = step.frames.filter((f) => f.highlighted)
          expect(highlightedFrames).toHaveLength(1)
          for (const frame of step.frames) {
            expect(Array.isArray(frame.locals)).toBe(true)
          }
        }
      }
    }

    expect(totalFences).toBe(85)
  })

  it('matches 1/3.md checkpoints: max TypeError, square(-2), and sum_squares(5, 12)', () => {
    const maxTrace = findTraceBySubstring('result = f(2, 3, 4)\nmax(1, 2)')
    expect(maxTrace.steps[2].frames[0].locals).toEqual([
      ['f', { ref: 'h1' }],
      ['max', 3],
    ])
    const maxLast = maxTrace.steps[maxTrace.steps.length - 1]
    expect(maxLast.event).toBe('exception')
    expect(maxLast.exception?.type).toBe('TypeError')

    const squareTrace = findTraceBySubstring('square(-2)')
    expect(squareTrace.steps[1].frames[0].locals).toEqual([['mul', { ref: 'h1' }]])
    expect(squareTrace.steps[2].frames[0].locals.map(([k]) => k)).toEqual(['mul', 'square'])
    expect(squareTrace.steps[3].frames[1]).toMatchObject({
      id: 1,
      name: 'square',
      parentId: 0,
      active: true,
      highlighted: true,
      locals: [['x', -2]],
    })
    expect(squareTrace.steps[4].frames[1]).toMatchObject({
      id: 1,
      active: true,
      highlighted: true,
      returnVal: 4,
    })
    expect(squareTrace.steps[5].frames[0]).toMatchObject({
      id: 0,
      active: false,
      highlighted: true,
    })

    const sumSquaresTrace = findTraceBySubstring('result = sum_squares(5, 12)')
    expect(sumSquaresTrace.steps[3].frames).toHaveLength(1)
    expect(sumSquaresTrace.steps[4].frames[1]).toMatchObject({
      id: 1,
      name: 'sum_squares',
      highlighted: true,
      locals: [
        ['x', 5],
        ['y', 12],
      ],
    })
    expect(sumSquaresTrace.steps[5].frames[2]).toMatchObject({
      id: 2,
      name: 'square',
      highlighted: true,
      locals: [['x', 5]],
    })
    expect(sumSquaresTrace.steps[8].frames[2]).toMatchObject({
      id: 2,
      active: false,
      returnVal: 25,
    })
    expect(sumSquaresTrace.steps[8].frames[3]).toMatchObject({
      id: 3,
      name: 'square',
      active: true,
      highlighted: true,
      locals: [['x', 12]],
      returnVal: 144,
    })
    const sumFinal = sumSquaresTrace.steps[sumSquaresTrace.steps.length - 1]
    expect(sumFinal.frames[0].locals.find(([k]) => k === 'result')).toEqual(['result', 169])
  })

  it('matches 1/6.md compose1(lambda x: x * x, lambda y: y + 1) parentIds', () => {
    const composeTrace = findTraceBySubstring('compose1(lambda x: x * x')
    // Step where compose1 returns inner lambda (frame id=1)
    const composeReturnStep = composeTrace.steps.find(
      (s) => s.event === 'return' && s.frames.some((f) => f.id === 1 && f.highlighted),
    )
    expect(composeReturnStep).toBeDefined()
    const composeFrame = composeReturnStep!.frames.find((f) => f.id === 1)!
    const fRef = composeFrame.locals.find(([k]) => k === 'f')![1]
    const gRef = composeFrame.locals.find(([k]) => k === 'g')![1]
    const retRef = composeFrame.returnVal!
    expect(isTutorRef(fRef)).toBe(true)
    expect(isTutorRef(gRef)).toBe(true)
    expect(isTutorRef(retRef)).toBe(true)

    if (isTutorRef(fRef) && isTutorRef(gRef) && isTutorRef(retRef)) {
      expect(composeReturnStep!.heap[fRef.ref]).toMatchObject({
        type: 'function',
        name: 'λ',
        params: 'x',
        parentId: 0,
      })
      expect(composeReturnStep!.heap[gRef.ref]).toMatchObject({
        type: 'function',
        name: 'λ',
        params: 'y',
        parentId: 0,
      })
      expect(composeReturnStep!.heap[retRef.ref]).toMatchObject({
        type: 'function',
        name: 'λ',
        params: 'x',
        parentId: 1,
      })
    }

    const lastStep = composeTrace.steps[composeTrace.steps.length - 1]
    expect(lastStep.frames[0].locals.find(([k]) => k === 'result')).toEqual(['result', 169])
  })

  it('matches 2/4.md make_withdraw nonlocal, UnboundLocalError, wd/wd2 closures, and account', () => {
    const nonlocalTrace = findTraceBySubstring('nonlocal balance\n        if amount > balance')
    // Aligns with step=5 (wd bound) and step=10 (after wd(5) mutated balance to 15)
    expect(nonlocalTrace.steps[5].frames[0].locals.map(([k]) => k)).toEqual(['make_withdraw', 'wd'])
    expect(nonlocalTrace.steps[5].frames[1]).toMatchObject({
      id: 1,
      name: 'make_withdraw',
      active: false,
    })
    expect(nonlocalTrace.steps[10].frames[1].locals).toContainEqual(['balance', 15])
    expect(nonlocalTrace.steps[10].frames[2]).toMatchObject({
      id: 2,
      name: 'withdraw',
      parentId: 1,
      active: false,
      returnVal: 15,
    })

    const noNonlocalTrace = findTraceBySubstring(
      'def make_withdraw(balance):\n    def withdraw(amount):\n        if amount > balance:',
    )
    expect(noNonlocalTrace.steps[7].event).toBe('exception')
    expect(noNonlocalTrace.steps[7].exception?.type).toBe('UnboundLocalError')
    expect(noNonlocalTrace.steps[7].frames[2]).toMatchObject({
      id: 2,
      name: 'withdraw',
      highlighted: true,
    })

    const wd2Trace = Object.values(traces).find(
      (trace) =>
        trace.code.includes('nonlocal balance') && trace.code.includes('wd2 = make_withdraw(7)'),
    )!
    expect(wd2Trace).toBeDefined()
    expect(wd2Trace.steps[9].frames[0].locals.map(([k]) => k)).toEqual([
      'make_withdraw',
      'wd',
      'wd2',
    ])
    const wdRef = wd2Trace.steps[9].frames[0].locals.find(([k]) => k === 'wd')![1]
    const wd2Ref = wd2Trace.steps[9].frames[0].locals.find(([k]) => k === 'wd2')![1]
    expect(isTutorRef(wdRef) && isTutorRef(wd2Ref)).toBe(true)
    if (isTutorRef(wdRef) && isTutorRef(wd2Ref)) {
      expect(wd2Trace.steps[9].heap[wdRef.ref]).toMatchObject({ parentId: 1 })
      expect(wd2Trace.steps[9].heap[wd2Ref.ref]).toMatchObject({ parentId: 2 })
    }
    expect(wd2Trace.steps[14].frames[1].locals).toContainEqual(['balance', 20])
    expect(wd2Trace.steps[14].frames[2].locals).toContainEqual(['balance', 1])
    expect(wd2Trace.steps[14].frames[3]).toMatchObject({
      id: 3,
      name: 'withdraw',
      parentId: 2,
      returnVal: 1,
    })
    const wdCallStep = wd2Trace.steps[15]
    expect(wdCallStep.frames[4]).toMatchObject({
      id: 4,
      name: 'withdraw',
      parentId: 1,
      active: true,
      highlighted: true,
    })

    const accountTrace = findTraceBySubstring('def account(initial_balance):')
    const step12 = accountTrace.steps[12]
    expect(step12.frames[1]).toMatchObject({
      id: 1,
      name: 'account',
      active: true,
      highlighted: true,
    })
    const dispatchRef = step12.frames[1].returnVal!
    expect(isTutorRef(dispatchRef)).toBe(true)
    if (isTutorRef(dispatchRef)) {
      const dispatchObj = step12.heap[dispatchRef.ref]
      expect(dispatchObj.type).toBe('dict')
      if (dispatchObj.type === 'dict') {
        expect(dispatchObj.entries.some(([k, v]) => k === 'balance' && v === 20)).toBe(true)
      }
    }
  })

  it('lays out nested list + lambda heap columns cleanly via BFS', () => {
    const nestedTrace = findTraceBySubstring('nested = [[1, 2], []')
    const last = nestedTrace.steps[nestedTrace.steps.length - 1]
    const state = getVisibleDiagramState(last, false)
    expect(state.frames).toHaveLength(1)
    expect(state.columns).toHaveLength(4)
    expect(state.columns[0].map((c) => c.obj.type)).toEqual(['list', 'list'])
    expect(state.columns[1].map((c) => c.obj.type)).toEqual(['list', 'list', 'list'])
    expect(state.columns[2].map((c) => c.obj.type)).toEqual(['list', 'list'])
    expect(state.columns[3].map((c) => c.obj.type)).toEqual(['function'])
  })
})

describe('arrow target spreading and highlight layering', () => {
  it('spreads multi-arrow arrival ports symmetrically within available span', () => {
    expect(computeTargetOffsets(1, 60)).toEqual([0])
    expect(computeTargetOffsets(2, 60, 14)).toEqual([-7, 7])
    expect(computeTargetOffsets(3, 60, 14)).toEqual([-14, 0, 14])
    expect(computeTargetOffsets(3, 16, 14)).toEqual([-8, 0, 8])
  })

  it('sorts highlighted arrows after non-highlighted ones without re-measuring geometry', () => {
    const geoms: ArrowGeometry[] = [
      {
        key: 'a->h1',
        spec: { srcKey: 'a', targetId: 'h1', fromHighlightedFrame: true, srcObjId: null },
        pathD: 'M 0 0',
        headPoints: '1,1',
      },
      {
        key: 'b->h2',
        spec: { srcKey: 'b', targetId: 'h2', fromHighlightedFrame: false, srcObjId: null },
        pathD: 'M 0 10',
        headPoints: '1,11',
      },
    ]
    const layered = applyArrowHighlights(geoms, (spec) => spec.fromHighlightedFrame)
    expect(layered.map((a) => [a.key, a.highlighted])).toEqual([
      ['b->h2', false],
      ['a->h1', true],
    ])
  })

  it('detects per-step changed bindings, new frames, new heap objects, and mutated list cells', () => {
    const suitsTrace = findTraceBySubstring("suits[0:2] = ['heart', 'diamond']")
    const lastIdx = suitsTrace.steps.length - 1
    const diff = computeStepChanges(suitsTrace.steps[lastIdx - 1], suitsTrace.steps[lastIdx])
    expect(diff.changedHeapCells.has('h1:0')).toBe(true)
    expect(diff.changedHeapCells.has('h1:1')).toBe(true)
    expect(diff.changedHeapCells.has('h1:2')).toBe(false)

    const nonlocalTrace = findTraceBySubstring('nonlocal balance\n        if amount > balance')
    // Find step where balance changes from 20 to 15 in frame 1
    const mutateIdx = nonlocalTrace.steps.findIndex((s, i) => {
      if (i === 0) return false
      const f1 = s.frames.find((f) => f.id === 1)
      const prevF1 = nonlocalTrace.steps[i - 1].frames.find((f) => f.id === 1)
      return (
        f1?.locals.some(([k, v]) => k === 'balance' && v === 15) &&
        prevF1?.locals.some(([k, v]) => k === 'balance' && v === 20)
      )
    })
    expect(mutateIdx).toBeGreaterThan(0)
    const nonlocalDiff = computeStepChanges(
      nonlocalTrace.steps[mutateIdx - 1],
      nonlocalTrace.steps[mutateIdx],
    )
    expect(nonlocalDiff.changedBindings.has('1:balance')).toBe(true)
  })
})
