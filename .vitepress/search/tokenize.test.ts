import { describe, expect, it } from 'bun:test'
import { extractContextSnippet, highlightQuerySpans, tokenizeCjkAware } from './tokenize'

describe('CJK-aware search tokenization and snippet highlighting', () => {
  it('tokenizes Chinese phrases into words and preserves Latin identifiers', () => {
    const tokens = tokenizeCjkAware('高阶函数与 Python 环境图 make_withdraw')
    expect(tokens).toContain('Python')
    expect(tokens).toContain('make_withdraw')
    expect(tokens).toContain('高阶')
    expect(tokens).toContain('函数')
    expect(tokens).toContain('环境')
  })

  it('prefers exact query phrase highlighting over noisy sub-tokens when present', () => {
    const spans = highlightQuerySpans('高阶函数可以把函数作为返回值', '高阶函数')
    expect(spans.map((s) => s.text).join('')).toBe('高阶函数可以把函数作为返回值')
    expect(spans.filter((s) => s.matched).map((s) => s.text)).toEqual(['高阶函数'])

    // Falls back to segmented sub-tokens when exact phrase is absent
    const fallback = highlightQuerySpans('1.6.9 函数装饰器', '高阶函数')
    expect(fallback.filter((s) => s.matched).map((s) => s.text)).toEqual(['函数'])
  })

  it('extracts a centered context snippet around the matched query', () => {
    const body =
      '在本节中，我们介绍高阶函数的概念，它可以接收函数作为参数，也可以将函数作为返回值返回给调用者，这是构建强大抽象的核心手段。'
    const snippet = extractContextSnippet(body, '高阶函数', 44)
    expect(snippet).not.toBeNull()
    expect(snippet!.some((s) => s.matched && s.text === '高阶函数')).toBe(true)
    expect(extractContextSnippet(body, '完全不存在的词')).toBeNull()
  })
})
