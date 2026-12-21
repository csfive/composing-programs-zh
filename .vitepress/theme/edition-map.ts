import { normalizeRoutePath } from './composables/useReadingHistory'

/**
 * 1-to-1 corresponding chapters between Classic and 3rd Edition.
 * Tuple format: [classicRoute, thirdEditionRoute]
 */
export const EDITION_CHAPTER_PAIRS: readonly (readonly [string, string])[] = [
  ['/1/1', '/3ed/getting-started'],
  ['/1/2', '/3ed/elements-of-programming'],
  ['/1/3', '/3ed/defining-new-functions'],
  ['/1/4', '/3ed/designing-functions'],
  ['/1/5', '/3ed/control'],
  ['/1/6', '/3ed/higher-order-functions'],
  ['/1/7', '/3ed/recursive-functions'],
  ['/2/1', '/3ed/data'],
  ['/2/3', '/3ed/sequences'],
  ['/2/4', '/3ed/mutable-data'],
  ['/2/5', '/3ed/object-oriented-programming'],
  ['/2/6', '/3ed/implementing-classes-and-objects'],
  ['/2/7', '/3ed/object-abstraction'],
  ['/2/8', '/3ed/efficiency'],
  ['/3/1', '/3ed/interpreting-computer-programs'],
  ['/3/2', '/3ed/functional-programming'],
]

const classicTo3ed = new Map<string, string>()
const ed3ToClassic = new Map<string, string>()

for (const [classicPath, ed3Path] of EDITION_CHAPTER_PAIRS) {
  classicTo3ed.set(classicPath, ed3Path)
  ed3ToClassic.set(ed3Path, classicPath)
}

export interface EditionCounterpart {
  edition: 'classic' | '3ed'
  path: string
  label: string
}

export function getEditionCounterpart(routePath: string): EditionCounterpart | null {
  const norm = normalizeRoutePath(routePath)
  const to3ed = classicTo3ed.get(norm)
  if (to3ed) {
    return { edition: '3ed', path: to3ed, label: '第三版对应节' }
  }
  const toClassic = ed3ToClassic.get(norm)
  if (toClassic) {
    return { edition: 'classic', path: toClassic, label: '经典版对应节' }
  }
  return null
}

export function getOppositeEditionTarget(routePath: string): {
  edition: 'classic' | '3ed'
  path: string
  shortLabel: string
  ariaLabel: string
} {
  const norm = normalizeRoutePath(routePath)
  const is3ed = norm === '/3ed' || norm.startsWith('/3ed/')
  const counterpart = getEditionCounterpart(norm)

  if (is3ed) {
    return {
      edition: 'classic',
      path: counterpart?.path ?? '/',
      shortLabel: '经典版',
      ariaLabel: counterpart ? '切换到经典版对应节' : '切换到经典版',
    }
  }

  return {
    edition: '3ed',
    path: counterpart?.path ?? '/3ed/',
    shortLabel: '3ed',
    ariaLabel: counterpart ? '切换到第三版对应节' : '切换到第三版 3ed',
  }
}
