export type TutorRef = { ref: string }
export type TutorRepr = { type: 'repr'; value: string }
export type TutorValue = null | boolean | number | string | TutorRef | TutorRepr
export type TutorHeapObject =
  | { type: 'function'; name: string; params: string; parentId: number | null; builtin: boolean }
  | { type: 'list'; items: TutorValue[] }
  | { type: 'tuple'; items: TutorValue[] }
  | { type: 'dict'; entries: [TutorValue, TutorValue][] }

export interface TutorFrame {
  id: number
  name: string
  parentId: number | null
  active: boolean
  highlighted: boolean
  locals: [string, TutorValue][]
  returnVal?: TutorValue
}

export interface TutorStep {
  line: number
  prevLine: number | null
  event: 'line' | 'return' | 'exception'
  frames: TutorFrame[]
  heap: Record<string, TutorHeapObject>
  exception?: { type: string; message: string }
}

export interface TutorTrace {
  code: string
  steps: TutorStep[]
}

export type TutorTraceMap = Record<string, TutorTrace>

export interface PyToken {
  type: 'keyword' | 'builtin' | 'string' | 'number' | 'comment' | 'operator' | 'ident' | 'plain'
  text: string
}

export interface VisibleDiagramState {
  frames: TutorFrame[]
  columns: { id: string; obj: TutorHeapObject }[][]
}
