import { fileURLToPath } from 'node:url'
import footnotePlugin from 'markdown-it-footnote'
import { createMarkdownRenderer } from 'vitepress'
import { describe, expect, it } from 'bun:test'
import { codeTitlePlugin, extractFenceTitle } from './code-title'
import { imageDimensionsPlugin, readLocalImageDimensions } from './image-dimensions'
import {
  buildPythonTutorUrl,
  buildPythonTutorViewUrl,
  parseTutorFlags,
  pytutorFencePlugin,
} from './pytutor-fence'
import { schemeFencePlugin } from './scheme-fence'
import { extractYouTubeId, parseVideoBlockquote, videoEmbedPlugin } from './video-embed'

interface MockToken {
  info: string
  content: string
}

type MockFenceRule = (
  tokens: MockToken[],
  idx: number,
  options: Record<string, unknown>,
  env: Record<string, unknown>,
  self: Record<string, unknown>,
) => string

function createMockMd() {
  const defaultFence: MockFenceRule = (tokens, idx) =>
    `DEFAULT:${tokens[idx].info}:${tokens[idx].content}`

  const md = {
    renderer: {
      rules: {
        fence: defaultFence,
      },
    },
  }
  return md
}

describe('schemeFencePlugin', () => {
  it('leaves plain scheme blocks as default fences', () => {
    const md = createMockMd()
    schemeFencePlugin(md as never)
    const out = md.renderer.rules.fence([{ info: 'scheme', content: '(+ 1 2)\n' }], 0, {}, {}, {})
    expect(out).toBe('DEFAULT:scheme:(+ 1 2)\n')
  })

  it('renders scheme run blocks and increments page block index', () => {
    const md = createMockMd()
    schemeFencePlugin(md as never)
    const env: Record<string, unknown> = {}

    const first = md.renderer.rules.fence(
      [{ info: 'scheme run', content: '(define x 1)\n' }],
      0,
      {},
      env,
      {},
    )
    const second = md.renderer.rules.fence(
      [{ info: 'scheme run', content: '(+ x 2)\n' }],
      0,
      {},
      env,
      {},
    )

    expect(first).toBe(
      '<ClientOnly><SchemeRunBlock :index="0" :code=\'"(define x 1)"\' /></ClientOnly>\n',
    )
    expect(second).toBe(
      '<ClientOnly><SchemeRunBlock :index="1" :code=\'"(+ x 2)"\' /></ClientOnly>\n',
    )
  })
})

describe('pytutorFencePlugin', () => {
  it('leaves plain python blocks as default fences', () => {
    const md = createMockMd()
    pytutorFencePlugin(md as never)
    const out = md.renderer.rules.fence([{ info: 'py', content: 'x = 1\n' }], 0, {}, {}, {})
    expect(out).toBe('DEFAULT:py:x = 1\n')
  })

  it('parses flags and normalizes negative steps', () => {
    expect(parseTutorFlags(['tutor', 'step=3', 'cumulative=false', 'height=500'], 'x = 1')).toEqual(
      {
        step: 3,
        cumulative: false,
        height: 500,
      },
    )
    expect(parseTutorFlags(['tutor', 'step=-1'], 'x = 1')).toEqual({
      step: 0,
      cumulative: true,
      height: 380,
    })
  })

  it('builds valid Python Tutor embed and full-view URLs with dynamic code dimensions', () => {
    const shortUrl = buildPythonTutorUrl({ code: "print('hi')", step: -1, cumulative: false })
    expect(shortUrl).toContain('curInstr=0')
    expect(shortUrl).toContain('cumulative=false')
    expect(shortUrl).toContain('codeDivWidth=240')
    expect(shortUrl).toContain('codeDivHeight=220')
    expect(shortUrl).toContain(encodeURIComponent("print('hi')"))

    const longCode = Array.from(
      { length: 22 },
      (_, i) => `very_long_variable_name_${i} = '01234567890123456789'`,
    ).join('\n')
    const longUrl = buildPythonTutorUrl({ code: longCode, step: 5, cumulative: true })
    expect(longUrl).toContain('curInstr=5')
    expect(longUrl).toContain('codeDivWidth=340')
    expect(longUrl).toContain('codeDivHeight=440')

    const viewUrl = buildPythonTutorViewUrl({ code: "print('hi')", step: 2, cumulative: false })
    expect(viewUrl).toStartWith('https://pythontutor.com/visualize.html#')
    expect(viewUrl).toContain('mode=display')
    expect(viewUrl).toContain('curInstr=2')
    expect(viewUrl).toContain('cumulative=false')
    expect(viewUrl).toContain(encodeURIComponent("print('hi')"))
  })

  it('renders PythonTutorBlock and escapes single quotes', () => {
    const md = createMockMd()
    pytutorFencePlugin(md as never)
    const out = md.renderer.rules.fence(
      [{ info: 'py tutor step=2 cumulative=false height=500', content: "s = 'hi'\n" }],
      0,
      {},
      {},
      {},
    )
    expect(out).toBe(
      '<ClientOnly><PythonTutorBlock :code=\'"s = &#39;hi&#39;"\' :step="2" :height="500" :cumulative="false" /></ClientOnly>\n',
    )
  })
})

describe('markdown-it-footnote', () => {
  it('renders footnote references and definitions', async () => {
    const md = await createMarkdownRenderer('.', {
      config(instance) {
        instance.use(footnotePlugin)
      },
    })

    const html = md.render('正文示例[^1]。\n\n[^1]: 此处说明与英文原版的差异。\n')

    expect(html).toContain('<sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup>')
    expect(html).toContain('<hr class="footnotes-sep">')
    expect(html).toContain('<section class="footnotes">')
    expect(html).toContain('<li id="fn1" class="footnote-item">')
    expect(html).toContain('此处说明与英文原版的差异。')
    expect(html).toContain('<a href="#fnref1" class="footnote-backref">')
  })
})

describe('videoEmbedPlugin', () => {
  it('extracts YouTube IDs from standard, short, and embed URLs', () => {
    expect(extractYouTubeId('https://www.youtube.com/watch?v=j3uTRrPBrKk')).toBe('j3uTRrPBrKk')
    expect(extractYouTubeId('https://youtu.be/UlXvz-34Me0?t=12')).toBe('UlXvz-34Me0')
    expect(extractYouTubeId('https://www.youtube-nocookie.com/embed/dijoBZH44kU')).toBe(
      'dijoBZH44kU',
    )
    expect(extractYouTubeId('https://example.com/watch?v=j3uTRrPBrKk')).toBeNull()
  })

  it('parses standalone video blockquotes and renders VideoEmbed component', async () => {
    expect(
      parseVideoBlockquote('视频：[定义函数](https://www.youtube.com/watch?v=j3uTRrPBrKk)'),
    ).toEqual({
      videoId: 'j3uTRrPBrKk',
      title: '定义函数',
      url: 'https://www.youtube.com/watch?v=j3uTRrPBrKk',
    })

    const md = await createMarkdownRenderer('./docs')
    videoEmbedPlugin(md)

    const videoHtml = md.render('> 视频：[定义函数](https://www.youtube.com/watch?v=j3uTRrPBrKk)\n')
    expect(videoHtml).toContain(
      '<VideoEmbed video-id="j3uTRrPBrKk" title="定义函数" url="https://www.youtube.com/watch?v=j3uTRrPBrKk" />',
    )

    const normalQuoteHtml = md.render('> 一门语言与其说是用来学的，不如说是用来融入的。\n')
    expect(normalQuoteHtml).toContain('<blockquote>')
    expect(normalQuoteHtml).not.toContain('VideoEmbed')
  })
})

describe('imageDimensionsPlugin', () => {
  const publicDir = fileURLToPath(new URL('../../docs/public', import.meta.url))

  it('reads intrinsic dimensions from local WebP, PNG, and SVG assets', () => {
    expect(readLocalImageDimensions('/img/fib.webp', publicDir)).toEqual({
      width: 773,
      height: 423,
    })
    expect(readLocalImageDimensions('/og-image.png', publicDir)).toEqual({
      width: 1200,
      height: 630,
    })
    expect(
      readLocalImageDimensions('/3ed/img/77605507bb76b3d77497f09be992e175.svg', publicDir),
    ).not.toBeNull()
    expect(readLocalImageDimensions('https://example.com/a.png', publicDir)).toBeNull()
    expect(readLocalImageDimensions('/img/../secret.png', publicDir)).toBeNull()
  })

  it('injects width, height, and decoding="async" onto local markdown images', async () => {
    const md = await createMarkdownRenderer('./docs')
    imageDimensionsPlugin(md, publicDir)

    const html = md.render('![fib](/img/fib.webp)\n')
    expect(html).toContain('width="773"')
    expect(html).toContain('height="423"')
    expect(html).toContain('decoding="async"')
  })
})

describe('codeTitlePlugin', () => {
  it('extracts filename titles from fence info strings', () => {
    expect(extractFenceTitle('python [tree.py]')).toBe('tree.py')
    expect(extractFenceTitle('text [haiku.txt]')).toBe('haiku.txt')
    expect(extractFenceTitle('python')).toBeNull()
    expect(extractFenceTitle('python []')).toBeNull()
  })

  it('wraps standalone titled code fences with a file header in real VitePress renderer', async () => {
    const md = await createMarkdownRenderer('./docs')
    codeTitlePlugin(md)

    const plain = md.render('```python\nx = 1\n```\n')
    expect(plain).not.toContain('cp-code-block')

    const titled = md.render('```python [tree.py]\nx = 1\n```\n')
    expect(titled).toContain('<div class="cp-code-block">')
    expect(titled).toContain('cp-code-block__icon--python')
    expect(titled).toContain('<span class="cp-code-block__title">tree.py</span>')
    expect(titled).toContain('language-python')

    const textTitled = md.render('```text [haiku.txt]\nhello\n```\n')
    expect(textTitled).toContain('<span class="cp-code-block__title">haiku.txt</span>')
    expect(textTitled).not.toContain('cp-code-block__icon--python')
  })
})
