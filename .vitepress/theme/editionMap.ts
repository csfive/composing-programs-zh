export interface EditionLink {
  label: string
  link: string
}

interface EditionPair {
  classic: EditionLink
  ed3: EditionLink
}

const EDITION_PAIRS: readonly EditionPair[] = [
  {
    classic: { label: '经典版 1.1 开始', link: '/1/1' },
    ed3: { label: '第三版 1.1 入门', link: '/3ed/getting-started' },
  },
  {
    classic: { label: '经典版 1.2 编程要素', link: '/1/2' },
    ed3: { label: '第三版 1.2 编程要素', link: '/3ed/elements-of-programming' },
  },
  {
    classic: { label: '经典版 1.3 定义新的函数', link: '/1/3' },
    ed3: { label: '第三版 1.3 定义新函数', link: '/3ed/defining-new-functions' },
  },
  {
    classic: { label: '经典版 1.4 设计函数', link: '/1/4' },
    ed3: { label: '第三版 1.4 设计函数', link: '/3ed/designing-functions' },
  },
  {
    classic: { label: '经典版 1.5 控制', link: '/1/5' },
    ed3: { label: '第三版 1.5 控制', link: '/3ed/control' },
  },
  {
    classic: { label: '经典版 1.6 高阶函数', link: '/1/6' },
    ed3: { label: '第三版 1.6 高阶函数', link: '/3ed/higher-order-functions' },
  },
  {
    classic: { label: '经典版 1.7 递归函数', link: '/1/7' },
    ed3: { label: '第三版 1.7 递归函数', link: '/3ed/recursive-functions' },
  },
  {
    classic: { label: '经典版 2.1 引言', link: '/2/1' },
    ed3: { label: '第三版 2.1 引言', link: '/3ed/data' },
  },
  {
    classic: { label: '经典版 2.2 数据抽象', link: '/2/2' },
    ed3: { label: '第三版 2.3 复合数据', link: '/3ed/compound-data' },
  },
  {
    classic: { label: '经典版 2.3 序列', link: '/2/3' },
    ed3: { label: '第三版 2.2 序列', link: '/3ed/sequences' },
  },
  {
    classic: { label: '经典版 2.4 可变数据', link: '/2/4' },
    ed3: { label: '第三版 2.4 可变数据', link: '/3ed/mutable-data' },
  },
  {
    classic: { label: '经典版 2.5 面向对象编程', link: '/2/5' },
    ed3: { label: '第三版 2.5 面向对象编程', link: '/3ed/object-oriented-programming' },
  },
  {
    classic: { label: '经典版 2.6 实现类和对象', link: '/2/6' },
    ed3: { label: '第三版 2.6 实现类和对象', link: '/3ed/implementing-classes-and-objects' },
  },
  {
    classic: { label: '经典版 2.7 对象抽象', link: '/2/7' },
    ed3: { label: '第三版 2.7 对象抽象', link: '/3ed/object-abstraction' },
  },
  {
    classic: { label: '经典版 2.8 效率', link: '/2/8' },
    ed3: { label: '第三版 2.9 效率', link: '/3ed/efficiency' },
  },
  {
    classic: { label: '经典版 3.1 引言', link: '/3/1' },
    ed3: { label: '第三版 3.1 引言', link: '/3ed/interpreting-computer-programs' },
  },
  {
    classic: { label: '经典版 3.2 函数式编程（Scheme）', link: '/3/2' },
    ed3: { label: '第三版 3.2 函数式编程（Gleam）', link: '/3ed/functional-programming' },
  },
  {
    classic: { label: '经典版 4.2 隐式序列', link: '/4/2' },
    ed3: { label: '第三版 2.8 惰性求值', link: '/3ed/lazy-evaluation' },
  },
]

const COUNTERPART_MAP = new Map<string, EditionLink>()
for (const pair of EDITION_PAIRS) {
  COUNTERPART_MAP.set(pair.classic.link, pair.ed3)
  COUNTERPART_MAP.set(pair.ed3.link, pair.classic)
}

export function normalizeRoutePath(path: string): string {
  const clean = path.split(/[?#]/, 1)[0].replace(/\.html$/, '')
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1)
  }
  return clean || '/'
}

export function getCounterpartEdition(routePath: string): EditionLink | null {
  return COUNTERPART_MAP.get(normalizeRoutePath(routePath)) ?? null
}
