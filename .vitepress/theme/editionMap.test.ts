import { describe, expect, it } from 'bun:test'
import { getCounterpartEdition, normalizeRoutePath } from './editionMap'

describe('editionMap', () => {
  it('normalizes trailing slashes, .html suffixes, and hashes', () => {
    expect(normalizeRoutePath('/1/6.html#section')).toBe('/1/6')
    expect(normalizeRoutePath('/3ed/higher-order-functions/')).toBe('/3ed/higher-order-functions')
    expect(normalizeRoutePath('/')).toBe('/')
  })

  it('maps shared classic and 3ed chapters bidirectionally', () => {
    expect(getCounterpartEdition('/1/6')).toEqual({
      label: '第三版 1.6 高阶函数',
      link: '/3ed/higher-order-functions',
    })
    expect(getCounterpartEdition('/3ed/higher-order-functions.html')).toEqual({
      label: '经典版 1.6 高阶函数',
      link: '/1/6',
    })
    expect(getCounterpartEdition('/4/2')).toEqual({
      label: '第三版 2.8 惰性求值',
      link: '/3ed/lazy-evaluation',
    })
    expect(getCounterpartEdition('/3ed/lazy-evaluation')).toEqual({
      label: '经典版 4.2 隐式序列',
      link: '/4/2',
    })
  })

  it('returns null for edition-specific or index pages', () => {
    expect(getCounterpartEdition('/')).toBeNull()
    expect(getCounterpartEdition('/3ed/')).toBeNull()
    expect(getCounterpartEdition('/4/8')).toBeNull()
    expect(getCounterpartEdition('/3ed/orders-of-growth')).toBeNull()
  })
})
