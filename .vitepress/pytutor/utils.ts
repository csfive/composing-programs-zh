import type {
  PyToken,
  TutorFrame,
  TutorHeapObject,
  TutorRef,
  TutorStep,
  TutorValue,
  VisibleDiagramState,
} from './types'

const utf8Encoder = new TextEncoder()

const PYTHON_KEYWORDS = new Set([
  'False',
  'None',
  'True',
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
])

const PYTHON_BUILTINS = new Set([
  'abs',
  'all',
  'any',
  'bin',
  'bool',
  'callable',
  'chr',
  'dict',
  'dir',
  'divmod',
  'enumerate',
  'eval',
  'filter',
  'float',
  'format',
  'frozenset',
  'getattr',
  'hasattr',
  'hash',
  'hex',
  'id',
  'input',
  'int',
  'isinstance',
  'issubclass',
  'iter',
  'len',
  'list',
  'map',
  'max',
  'min',
  'next',
  'object',
  'oct',
  'open',
  'ord',
  'pow',
  'print',
  'range',
  'repr',
  'reversed',
  'round',
  'set',
  'setattr',
  'slice',
  'sorted',
  'str',
  'sum',
  'super',
  'tuple',
  'type',
  'zip',
])

const MULTI_CHAR_OPERATORS = [
  '//=',
  '**=',
  '<<=',
  '>>=',
  '**',
  '//',
  '==',
  '!=',
  '<=',
  '>=',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '->',
  ':=',
  '<<',
  '>>',
]

const SINGLE_CHAR_OPERATORS = new Set('+-*/%=<>&|^~!()[]{},.:;@')
const STRING_PREFIX_RE = /^(?:[rRuUbBfF]{1,2})(?=['"])/
const NUMBER_RE =
  /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)/
const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*/

/**
 * Compute a deterministic 16-char lowercase hex dual 32-bit FNV-1a hash
 * matching Python's `hash_tutor_code`.
 */
export function hashTutorCode(code: string): string {
  const bytes = utf8Encoder.encode(code)
  let h1 = 0x811c9dc5
  let h2 = 0x050c5d1f

  for (let i = 0; i < bytes.length; i += 1) {
    const b = bytes[i]
    h1 = Math.imul(h1 ^ b, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (b ^ 0x5a), 0x01000193) >>> 0
  }

  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`
}

export function isTutorRef(val: TutorValue): val is TutorRef {
  return typeof val === 'object' && val !== null && 'ref' in val
}

function formatPythonString(val: string): string {
  const useDoubleQuotes = val.includes("'") && !val.includes('"')
  const quote = useDoubleQuotes ? '"' : "'"
  let escaped = ''

  for (let i = 0; i < val.length; i += 1) {
    const ch = val[i]
    if (ch === '\\') escaped += '\\\\'
    else if (ch === '\n') escaped += '\\n'
    else if (ch === '\r') escaped += '\\r'
    else if (ch === '\t') escaped += '\\t'
    else if (ch === quote) escaped += `\\${quote}`
    else escaped += ch
  }

  return `${quote}${escaped}${quote}`
}

export function formatPrimitive(val: Exclude<TutorValue, TutorRef>): {
  text: string
  kind: 'number' | 'string' | 'keyword' | 'repr'
} {
  if (val === null) {
    return { text: 'None', kind: 'keyword' }
  }
  if (typeof val === 'boolean') {
    return { text: val ? 'True' : 'False', kind: 'keyword' }
  }
  if (typeof val === 'number') {
    return { text: Object.is(val, -0) ? '0' : String(val), kind: 'number' }
  }
  if (typeof val === 'string') {
    return { text: formatPythonString(val), kind: 'string' }
  }
  return { text: val.value, kind: 'repr' }
}

export function formatFrameLabel(frame: TutorFrame): string {
  return frame.id === 0 ? 'Global' : `f${frame.id}: ${frame.name}`
}

export function formatParentTag(parentId: number | null): string | null {
  if (parentId === null) return null
  if (parentId === 0) return 'parent=Global'
  return `parent=f${parentId}`
}

function scanPythonString(line: string, start: number, prefixLen: number): number {
  const quoteChar = line[start + prefixLen]
  const isTriple = line.slice(start + prefixLen, start + prefixLen + 3) === quoteChar.repeat(3)
  const delimLen = isTriple ? 3 : 1
  let i = start + prefixLen + delimLen

  while (i < line.length) {
    if (line[i] === '\\') {
      i += 2
      continue
    }
    if (isTriple) {
      if (line.slice(i, i + 3) === quoteChar.repeat(3)) {
        return i + 3
      }
      i += 1
    } else {
      if (line[i] === quoteChar) {
        return i + 1
      }
      i += 1
    }
  }

  return line.length
}

function pushToken(tokens: PyToken[], type: PyToken['type'], text: string): void {
  const last = tokens[tokens.length - 1]
  if (last && last.type === type && type === 'plain') {
    last.text += text
    return
  }
  tokens.push({ type, text })
}

export function tokenizePythonLine(line: string): PyToken[] {
  const tokens: PyToken[] = []
  let i = 0

  while (i < line.length) {
    const rest = line.slice(i)

    if (rest[0] === '#') {
      pushToken(tokens, 'comment', rest)
      break
    }

    const prefixMatch = STRING_PREFIX_RE.exec(rest)
    if (prefixMatch || rest[0] === "'" || rest[0] === '"') {
      const prefixLen = prefixMatch ? prefixMatch[0].length : 0
      const end = scanPythonString(line, i, prefixLen)
      pushToken(tokens, 'string', line.slice(i, end))
      i = end
      continue
    }

    // Match numbers unless preceded by an identifier character (already consumed by IDENT_RE)
    const numMatch = NUMBER_RE.exec(rest)
    if (numMatch && !(rest[0] === '.' && rest.length > 1 && !/\d/.test(rest[1]))) {
      pushToken(tokens, 'number', numMatch[0])
      i += numMatch[0].length
      continue
    }

    const identMatch = IDENT_RE.exec(rest)
    if (identMatch) {
      const word = identMatch[0]
      const type: PyToken['type'] = PYTHON_KEYWORDS.has(word)
        ? 'keyword'
        : PYTHON_BUILTINS.has(word)
          ? 'builtin'
          : 'ident'
      pushToken(tokens, type, word)
      i += word.length
      continue
    }

    const multiOp = MULTI_CHAR_OPERATORS.find((op) => rest.startsWith(op))
    if (multiOp) {
      pushToken(tokens, 'operator', multiOp)
      i += multiOp.length
      continue
    }

    if (SINGLE_CHAR_OPERATORS.has(rest[0])) {
      pushToken(tokens, 'operator', rest[0])
      i += 1
      continue
    }

    pushToken(tokens, 'plain', rest[0])
    i += 1
  }

  return tokens
}

function collectChildRefs(obj: TutorHeapObject): string[] {
  if (obj.type === 'list' || obj.type === 'tuple') {
    const refs: string[] = []
    for (const item of obj.items) {
      if (isTutorRef(item)) refs.push(item.ref)
    }
    return refs
  }
  if (obj.type === 'dict') {
    const refs: string[] = []
    for (const [k, v] of obj.entries) {
      if (isTutorRef(k)) refs.push(k.ref)
      if (isTutorRef(v)) refs.push(v.ref)
    }
    return refs
  }
  return []
}

function collectHeapBfs(
  frames: TutorFrame[],
  heap: Record<string, TutorHeapObject>,
): { id: string; obj: TutorHeapObject }[][] {
  const visited = new Set<string>()
  const columns: { id: string; obj: TutorHeapObject }[][] = []
  let frontier: string[] = []

  const enqueue = (val: TutorValue | undefined, target: string[]): void => {
    if (val === undefined || !isTutorRef(val)) return
    if (visited.has(val.ref) || !(val.ref in heap)) return
    visited.add(val.ref)
    target.push(val.ref)
  }

  for (const frame of frames) {
    for (const [, val] of frame.locals) {
      enqueue(val, frontier)
    }
    enqueue(frame.returnVal, frontier)
  }

  while (frontier.length > 0) {
    const column: { id: string; obj: TutorHeapObject }[] = []
    const nextFrontier: string[] = []

    for (const id of frontier) {
      const obj = heap[id]
      if (!obj) continue
      column.push({ id, obj })
      for (const childRef of collectChildRefs(obj)) {
        if (!visited.has(childRef) && childRef in heap) {
          visited.add(childRef)
          nextFrontier.push(childRef)
        }
      }
    }

    if (column.length > 0) {
      columns.push(column)
    }
    frontier = nextFrontier
  }

  return columns
}

export function getVisibleDiagramState(step: TutorStep, cumulative: boolean): VisibleDiagramState {
  if (cumulative) {
    return {
      frames: step.frames,
      columns: collectHeapBfs(step.frames, step.heap),
    }
  }

  const frameById = new Map<number, TutorFrame>()
  const visibleIds = new Set<number>()

  for (const frame of step.frames) {
    frameById.set(frame.id, frame)
    if (frame.id === 0 || frame.active) {
      visibleIds.add(frame.id)
    }
  }

  let changed = true
  while (changed) {
    changed = false
    const currentFrames = step.frames.filter((f) => visibleIds.has(f.id))

    for (const frame of currentFrames) {
      if (
        frame.parentId !== null &&
        frameById.has(frame.parentId) &&
        !visibleIds.has(frame.parentId)
      ) {
        visibleIds.add(frame.parentId)
        changed = true
      }
    }

    const columns = collectHeapBfs(currentFrames, step.heap)
    for (const column of columns) {
      for (const { obj } of column) {
        if (
          obj.type === 'function' &&
          obj.parentId !== null &&
          frameById.has(obj.parentId) &&
          !visibleIds.has(obj.parentId)
        ) {
          visibleIds.add(obj.parentId)
          changed = true
        }
      }
    }
  }

  const frames = step.frames.filter((f) => visibleIds.has(f.id))
  return {
    frames,
    columns: collectHeapBfs(frames, step.heap),
  }
}

export interface StepChanges {
  newFrames: Set<number>
  changedBindings: Set<string>
  newHeapObjs: Set<string>
  changedHeapCells: Set<string>
}

function tutorValuesEqual(a: TutorValue | undefined, b: TutorValue | undefined): boolean {
  if (a === b) return true
  if (a === undefined || b === undefined || a === null || b === null) return false
  if (typeof a !== 'object' || typeof b !== 'object') return false
  if ('ref' in a && 'ref' in b) return a.ref === b.ref
  if ('type' in a && 'type' in b) return a.type === b.type && a.value === b.value
  return false
}

function serializeKeyForDiff(val: TutorValue): string {
  if (isTutorRef(val)) return `ref:${val.ref}`
  if (val === null) return 'null'
  if (typeof val === 'object') return `repr:${val.value}`
  return `${typeof val}:${String(val)}`
}

export function computeStepChanges(prevStep: TutorStep | null, currStep: TutorStep): StepChanges {
  const newFrames = new Set<number>()
  const changedBindings = new Set<string>()
  const newHeapObjs = new Set<string>()
  const changedHeapCells = new Set<string>()

  if (!prevStep) {
    return { newFrames, changedBindings, newHeapObjs, changedHeapCells }
  }

  const prevFrameMap = new Map<number, TutorFrame>()
  for (const f of prevStep.frames) {
    prevFrameMap.set(f.id, f)
  }

  for (const frame of currStep.frames) {
    const prevFrame = prevFrameMap.get(frame.id)
    if (!prevFrame) {
      newFrames.add(frame.id)
      for (const [name] of frame.locals) {
        changedBindings.add(`${frame.id}:${name}`)
      }
      if (frame.returnVal !== undefined) {
        changedBindings.add(`${frame.id}:__return__`)
      }
      continue
    }

    const prevLocals = new Map<string, TutorValue>(prevFrame.locals)
    for (const [name, val] of frame.locals) {
      if (!prevLocals.has(name) || !tutorValuesEqual(prevLocals.get(name), val)) {
        changedBindings.add(`${frame.id}:${name}`)
      }
    }
    if (
      frame.returnVal !== undefined &&
      (prevFrame.returnVal === undefined || !tutorValuesEqual(prevFrame.returnVal, frame.returnVal))
    ) {
      changedBindings.add(`${frame.id}:__return__`)
    }
  }

  for (const [id, obj] of Object.entries(currStep.heap)) {
    const prevObj = prevStep.heap[id]
    if (!prevObj) {
      newHeapObjs.add(id)
      continue
    }
    if ((obj.type === 'list' || obj.type === 'tuple') && prevObj.type === obj.type) {
      obj.items.forEach((item, idx) => {
        if (idx >= prevObj.items.length || !tutorValuesEqual(prevObj.items[idx], item)) {
          changedHeapCells.add(`${id}:${idx}`)
        }
      })
    } else if (obj.type === 'dict' && prevObj.type === 'dict') {
      const prevDict = new Map<string, TutorValue>()
      for (const [k, v] of prevObj.entries) {
        prevDict.set(serializeKeyForDiff(k), v)
      }
      obj.entries.forEach(([k, v], rowIdx) => {
        const keySig = serializeKeyForDiff(k)
        if (!prevDict.has(keySig) || !tutorValuesEqual(prevDict.get(keySig), v)) {
          changedHeapCells.add(`${id}:row${rowIdx}`)
        }
      })
    }
  }

  return { newFrames, changedBindings, newHeapObjs, changedHeapCells }
}
