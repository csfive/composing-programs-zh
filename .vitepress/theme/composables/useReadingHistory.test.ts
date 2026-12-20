import { describe, expect, it } from 'bun:test'
import {
  cleanChapterTitle,
  detectEdition,
  isTrackableChapter,
  normalizeRoutePath,
} from './useReadingHistory'

describe('useReadingHistory helpers', () => {
  it('normalizes route paths consistently', () => {
    expect(normalizeRoutePath('/1/6.html#sec')).toBe('/1/6')
    expect(normalizeRoutePath('/3ed/index.html')).toBe('/3ed')
    expect(normalizeRoutePath('/3ed/')).toBe('/3ed')
    expect(normalizeRoutePath('/')).toBe('/')
  })

  it('detects edition and filters non-chapter landing pages', () => {
    expect(detectEdition('/1/6')).toBe('classic')
    expect(detectEdition('/3ed/higher-order-functions')).toBe('3ed')
    expect(isTrackableChapter('/')).toBe(false)
    expect(isTrackableChapter('/3ed/')).toBe(false)
    expect(isTrackableChapter('/glossary')).toBe(false)
    expect(isTrackableChapter('/1/6')).toBe(true)
    expect(isTrackableChapter('/3ed/higher-order-functions')).toBe(true)
  })

  it('strips 3ed title suffix cleanly', () => {
    expect(cleanChapterTitle('1.6 高阶函数 · 第三版')).toBe('1.6 高阶函数')
    expect(cleanChapterTitle('1.6 高阶函数')).toBe('1.6 高阶函数')
  })
})
