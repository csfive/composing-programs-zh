import { describe, expect, it } from 'bun:test'
import {
  cleanSearchHtml,
  extractContextSnippet,
  highlightQuerySpans,
  processSearchTerm,
  tokenizeCjkAware,
} from './tokenize'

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

  it('drops grammatical Chinese stop terms while keeping technical single-char terms', () => {
    expect(processSearchTerm('的')).toBeNull()
    expect(processSearchTerm('了')).toBeNull()
    expect(processSearchTerm('树')).toBe('树')
    expect(processSearchTerm('帧')).toBe('帧')
    expect(processSearchTerm('Python')).toBe('python')
  })

  it('strips MathJax containers and code fence chrome from search HTML', () => {
    const html =
      '<p>递归<mjx-container class="MathJax"><svg><path d="M0 0"/></svg></mjx-container>函数</p>' +
      '<div class="language-python"><button class="copy"></button><span class="lang">python</span><pre><code>def fib(n): pass</code></pre></div>'
    const cleaned = cleanSearchHtml(html)
    expect(cleaned).not.toContain('mjx-container')
    expect(cleaned).not.toContain('class="lang"')
    expect(cleaned).not.toContain('class="copy"')
    expect(cleaned).toContain('def fib(n): pass')
    expect(cleaned).toContain('递归')
    expect(cleaned).toContain('函数')
  })
})
