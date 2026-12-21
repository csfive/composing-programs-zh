import { fileURLToPath } from 'node:url'
import footnotePlugin from 'markdown-it-footnote'
import { defineConfig, type DefaultTheme } from 'vitepress'
import { codeTitlePlugin } from './markdown/code-title'
import { imageDimensionsPlugin } from './markdown/image-dimensions'
import { pytutorFencePlugin } from './markdown/pytutor-fence'
import { schemeFencePlugin } from './markdown/scheme-fence'
import { sourceSubtitlePlugin } from './markdown/source-subtitle'
import { videoEmbedPlugin } from './markdown/video-embed'
import { cleanSearchHtml, processSearchTerm, tokenizeCjkAware } from './search/tokenize'

const HOST = 'https://composingprograms.csfive.org'
const PUBLIC_DIR = fileURLToPath(new URL('../docs/public', import.meta.url))

export default defineConfig({
  title: 'CS Five',
  titleTemplate: ':title',
  lang: 'zh-Hans',
  description: 'UCB CS61A 教材 Composing Programs 中文翻译，含经典版与面向 AI 时代的第三版',
  lastUpdated: true,
  cleanUrls: true,
  srcDir: './docs',
  rewrites: {
    'classic/:chapter/:page.md': ':chapter/:page.md',
    '3ed/:section/:page.md': '3ed/:page.md',
  },

  head: [
    ['link', { rel: 'icon', href: '/logo.svg' }],
    [
      'script',
      {},
      "if (/^\\/3ed(\\/|$)/.test(location.pathname)) document.documentElement.dataset.edition = '3ed';",
    ],
    [
      'script',
      {
        defer: '',
        src: 'https://a.mancuoj.me/script.js',
        'data-website-id': 'e0195d42-7171-4c22-a03e-4a6534773318',
      },
    ],
    [
      'meta',
      {
        name: 'keywords',
        content: 'SICP, Python, Scheme, Gleam, SQL, CS61A, Composing Programs, 3ed, 中文, 翻译',
      },
    ],
    ['meta', { name: 'author', content: 'CS Five' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'CS Five' }],
    [
      'meta',
      {
        property: 'og:description',
        content: 'UCB CS61A 教材 Composing Programs 中文翻译，含经典版与面向 AI 时代的第三版',
      },
    ],
    ['meta', { property: 'og:image', content: `${HOST}/og-image.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: `${HOST}/og-image.png` }],
  ],

  sitemap: {
    hostname: HOST,
  },

  transformPageData(pageData) {
    if (pageData.relativePath.startsWith('3ed/') && pageData.relativePath !== '3ed/index.md') {
      pageData.titleTemplate = ':title · 第三版'
    }
  },

  // 每页的 og:title / og:url 与 canonical，避免与 head 里的重复
  transformHead({ pageData }) {
    const path = pageData.relativePath.replace(/index\.md$/, '').replace(/\.md$/, '')
    const url = `${HOST}/${path}`
    const is3edChapter =
      pageData.relativePath.startsWith('3ed/') && pageData.relativePath !== '3ed/index.md'
    const baseTitle = pageData.title || 'Composing Programs 中文译本'
    const ogTitle = is3edChapter && pageData.title ? `${pageData.title} · 第三版` : baseTitle
    return [
      ['meta', { property: 'og:title', content: ogTitle }],
      ['meta', { property: 'og:url', content: url }],
      ['link', { rel: 'canonical', href: url }],
    ]
  },

  markdown: {
    theme: { light: 'vitesse-light', dark: 'vitesse-dark' },
    languageAlias: { logic: 'scheme' },
    math: true,
    image: {
      lazyLoading: true,
    },
    config(md) {
      md.use(footnotePlugin)
      imageDimensionsPlugin(md, PUBLIC_DIR)
      codeTitlePlugin(md)
      pytutorFencePlugin(md)
      schemeFencePlugin(md)
      sourceSubtitlePlugin(md)
      videoEmbedPlugin(md)
    },
  },

  vite: {
    build: {
      assetsInlineLimit: (filePath) => (filePath.endsWith('.woff2') ? false : undefined),
      rollupOptions: {
        output: {
          // Strip leading '@' (e.g. @localSearchIndexroot) so Cloudflare never 307-redirects to %40
          sanitizeFileName(name) {
            const stripped = name.replace(/^@/, '')
            let out = ''
            for (let i = 0; i < stripped.length; i += 1) {
              const code = stripped.charCodeAt(i)
              const ch = stripped[i]
              out += code <= 0x1f || code === 0x7f || '<>*#"{}|^[]`;?:&=+$,'.includes(ch) ? '_' : ch
            }
            return out.replace(/(^|\/)_+(?=[^/]*$)/, '$1')
          },
        },
      },
    },
    resolve: {
      alias: [
        {
          find: /^.*\/VPNavBarSearch\.vue$/,
          replacement: fileURLToPath(new URL('./theme/components/SearchBox.vue', import.meta.url)),
        },
        {
          find: /^.*\/VPNavBarMenuLink\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/NavMenuLink.vue', import.meta.url),
          ),
        },
      ],
      dedupe: [
        '@codemirror/commands',
        '@codemirror/language',
        '@codemirror/legacy-modes',
        '@codemirror/state',
        '@codemirror/view',
        '@lezer/common',
        '@lezer/highlight',
      ],
    },
  },

  themeConfig: {
    nav: [
      { text: '经典版', link: '/', activeMatch: '^/(?!3ed(?:/|$))' },
      { text: '第三版 3ed', link: '/3ed/', activeMatch: '^/3ed(?:/|$)' },
    ],
    sidebar: {
      '/3ed/': sidebar3ed(),
      '/': sidebarClassic(),
    },
    search: {
      provider: 'local',
      options: {
        _render(src, env, md) {
          const html = md.render(src, env)
          if (env.frontmatter?.search === false) return ''
          return cleanSearchHtml(html)
        },
        miniSearch: {
          options: {
            tokenize: tokenizeCjkAware,
            processTerm: processSearchTerm,
          },
          searchOptions: {
            combineWith: 'AND',
            fuzzy: 0.2,
            prefix: true,
            boost: { title: 4, text: 2, titles: 1 },
          },
        },
        translations: {
          button: {
            buttonText: '搜索',
            buttonAriaLabel: '搜索文档',
          },
          modal: {
            displayDetails: '显示详情',
            resetButtonTitle: '清除查询',
            backButtonTitle: '返回',
            noResultsText: '没有找到相关内容',
            footer: {
              selectText: '打开',
              navigateText: '切换',
              closeText: '关闭',
            },
          },
        },
      },
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/csfive/composing-programs-zh' }],

    logo: {
      src: '/logo.svg',
      width: 24,
      height: 24,
    },

    editLink: {
      pattern: 'https://github.com/csfive/composing-programs-zh/edit/main/docs/:path',
      text: '在 GitHub 上编辑此页面',
    },

    docFooter: {
      prev: '上一页',
      next: '下一页',
    },

    footer: {
      message: '基于 MIT 许可发布',
      copyright: `版权所有 © 2022-${new Date().getFullYear()} CS Five`,
    },

    outline: {
      label: '页面导航',
    },

    lastUpdated: {
      text: '最后更新于',
      formatOptions: {
        dateStyle: 'short',
        timeStyle: 'medium',
      },
    },

    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '菜单',
    darkModeSwitchLabel: '主题',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    notFound: {
      title: '页面未找到',
      quote: '这个页面可能已经移动或不存在，请检查链接或返回首页继续阅读。',
      linkLabel: '返回首页',
      linkText: '返回首页',
    },
  },
})

function sidebarClassic(): DefaultTheme.SidebarItem[] {
  return [
    { text: '简介', link: '/' },
    {
      text: '第一章：使用函数构建抽象',
      items: [
        { text: '1.1 开始', link: '/1/1' },
        { text: '1.2 编程要素', link: '/1/2' },
        { text: '1.3 定义新的函数', link: '/1/3' },
        { text: '1.4 设计函数', link: '/1/4' },
        { text: '1.5 控制', link: '/1/5' },
        { text: '1.6 高阶函数', link: '/1/6' },
        { text: '1.7 递归函数', link: '/1/7' },
      ],
    },
    {
      text: '第二章：使用数据构建抽象',
      items: [
        { text: '2.1 引言', link: '/2/1' },
        { text: '2.2 数据抽象', link: '/2/2' },
        { text: '2.3 序列', link: '/2/3' },
        { text: '2.4 可变数据', link: '/2/4' },
        { text: '2.5 面向对象编程', link: '/2/5' },
        { text: '2.6 实现类和对象', link: '/2/6' },
        { text: '2.7 对象抽象', link: '/2/7' },
        { text: '2.8 效率', link: '/2/8' },
        { text: '2.9 递归对象', link: '/2/9' },
      ],
    },
    {
      text: '第三章：计算机程序的解释',
      items: [
        { text: '3.1 引言', link: '/3/1' },
        { text: '3.2 函数式编程', link: '/3/2' },
        { text: '3.3 异常', link: '/3/3' },
        { text: '3.4 组合语言的解释器', link: '/3/4' },
        { text: '3.5 抽象语言的解释器', link: '/3/5' },
      ],
    },
    {
      text: '第四章：数据处理',
      items: [
        { text: '4.1 引言', link: '/4/1' },
        { text: '4.2 隐式序列', link: '/4/2' },
        { text: '4.3 声明式编程', link: '/4/3' },
        { text: '4.4 逻辑编程', link: '/4/4' },
        { text: '4.5 合一', link: '/4/5' },
        { text: '4.6 分布式计算', link: '/4/6' },
        { text: '4.7 分布式数据处理', link: '/4/7' },
        { text: '4.8 并行计算', link: '/4/8' },
      ],
    },
  ]
}

function sidebar3ed(): DefaultTheme.SidebarItem[] {
  return [
    { text: '第三版前言', link: '/3ed/' },
    {
      text: '第一章：函数',
      items: [
        { text: '1.1 入门', link: '/3ed/getting-started' },
        { text: '1.2 编程要素', link: '/3ed/elements-of-programming' },
        { text: '1.3 定义新函数', link: '/3ed/defining-new-functions' },
        { text: '1.4 设计函数', link: '/3ed/designing-functions' },
        { text: '1.5 控制', link: '/3ed/control' },
        { text: '1.6 高阶函数', link: '/3ed/higher-order-functions' },
        { text: '1.7 递归函数', link: '/3ed/recursive-functions' },
        { text: '函数参考', link: '/3ed/functions' },
      ],
    },
    {
      text: '第二章：数据',
      items: [
        { text: '2.1 引言', link: '/3ed/data' },
        { text: '2.2 序列', link: '/3ed/sequences' },
        { text: '2.3 复合数据', link: '/3ed/compound-data' },
        { text: '2.4 可变数据', link: '/3ed/mutable-data' },
        { text: '2.5 面向对象编程', link: '/3ed/object-oriented-programming' },
        { text: '2.6 实现类和对象', link: '/3ed/implementing-classes-and-objects' },
        { text: '2.7 对象抽象', link: '/3ed/object-abstraction' },
        { text: '2.8 惰性求值', link: '/3ed/lazy-evaluation' },
        { text: '2.9 效率', link: '/3ed/efficiency' },
      ],
    },
    {
      text: '第三章：计算机程序的解释',
      items: [
        { text: '3.1 引言', link: '/3ed/interpreting-computer-programs' },
        { text: '3.2 函数式编程', link: '/3ed/functional-programming' },
      ],
    },
    {
      text: '附录',
      items: [
        { text: '增长阶', link: '/3ed/orders-of-growth' },
        { text: 'Gleam 函数与控制', link: '/3ed/gleam-functions-and-control' },
        { text: 'Gleam 数据类型', link: '/3ed/gleam-lists-and-data' },
        { text: '示例', link: '/3ed/examples' },
      ],
    },
  ]
}
