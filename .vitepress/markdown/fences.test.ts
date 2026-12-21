import { fileURLToPath } from 'node:url'
import { createMarkdownRenderer } from 'vitepress'
import { describe, expect, it } from 'bun:test'
import { codeTitlePlugin } from './code-title'
import { imageDimensionsPlugin, readLocalImageDimensions } from './image-dimensions'
import { buildPythonTutorUrl, parseTutorFlags, pytutorFencePlugin } from './pytutor-fence'
import { schemeFencePlugin } from './scheme-fence'
import { sourceSubtitlePlugin } from './source-subtitle'
import { extractYouTubeId, videoEmbedPlugin } from './video-embed'

function createMockMd() {
  return {
    renderer: {
      rules: {
        fence: (tokens: { info: string; content: string }[], idx: number) =>
          `DEFAULT:${tokens[idx].info}:${tokens[idx].content}`,
      },
    },
  }
}

describe('custom markdown plugins', () => {
  it('renders scheme run blocks with incrementing page indices and leaves plain fences alone', () => {
    const md = createMockMd()
    schemeFencePlugin(md as never)
    const env: Record<string, unknown> = {}

    expect(md.renderer.rules.fence([{ info: 'scheme', content: '(+ 1 2)\n' }], 0)).toBe(
      'DEFAULT:scheme:(+ 1 2)\n',
    )
    expect(
      (md.renderer.rules.fence as (...args: unknown[]) => string)(
        [{ info: 'scheme run', content: '(define x 1)\n' }],
        0,
        {},
        env,
        {},
      ),
    ).toBe('<ClientOnly><SchemeRunBlock :index="0" :code=\'"(define x 1)"\' /></ClientOnly>\n')
    expect(
      (md.renderer.rules.fence as (...args: unknown[]) => string)(
        [{ info: 'scheme run', content: '(+ x 2)\n' }],
        0,
        {},
        env,
        {},
      ),
    ).toBe('<ClientOnly><SchemeRunBlock :index="1" :code=\'"(+ x 2)"\' /></ClientOnly>\n')
  })

  it('parses py tutor flags, escapes quotes, and builds valid embed URLs', () => {
    expect(parseTutorFlags(['tutor', 'step=-1', 'cumulative=false'], 'x = 1')).toEqual({
      step: 0,
      cumulative: false,
      height: 380,
    })
    expect(buildPythonTutorUrl({ code: "print('hi')", step: 2, cumulative: false })).toContain(
      'curInstr=2',
    )

    const md = createMockMd()
    pytutorFencePlugin(md as never)
    const out = (md.renderer.rules.fence as (...args: unknown[]) => string)(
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

  it('transforms video blockquotes into VideoEmbed and keeps normal blockquotes', async () => {
    expect(extractYouTubeId('https://youtu.be/UlXvz-34Me0?t=12')).toBe('UlXvz-34Me0')
    expect(extractYouTubeId('https://example.com/watch?v=j3uTRrPBrKk')).toBeNull()

    const md = await createMarkdownRenderer('./docs')
    videoEmbedPlugin(md)

    expect(
      md.render('> 视频：[定义函数](https://www.youtube.com/watch?v=j3uTRrPBrKk)\n'),
    ).toContain(
      '<VideoEmbed video-id="j3uTRrPBrKk" title="定义函数" url="https://www.youtube.com/watch?v=j3uTRrPBrKk" />',
    )
    expect(md.render('> 普通引用\n')).toContain('<blockquote>')
  })

  it('wraps titled code fences with filename header and language icon in VitePress renderer', async () => {
    const md = await createMarkdownRenderer('./docs')
    codeTitlePlugin(md)

    expect(md.render('```python\nx = 1\n```\n')).not.toContain('cp-code-block')

    const titled = md.render('```python [tree.py]\nx = 1\n```\n')
    expect(titled).toContain('<div class="cp-code-block">')
    expect(titled).toContain('cp-code-block__icon--python')
    expect(titled).toContain('<span class="cp-code-block__title">tree.py</span>')
  })

  it('injects width/height on local images and rejects remote or traversal paths', async () => {
    const publicDir = fileURLToPath(new URL('../../docs/public', import.meta.url))
    expect(readLocalImageDimensions('https://example.com/a.png', publicDir)).toBeNull()
    expect(readLocalImageDimensions('/img/../secret.png', publicDir)).toBeNull()

    const md = await createMarkdownRenderer('./docs')
    imageDimensionsPlugin(md, publicDir)
    const html = md.render('![fib](/img/fib.webp)\n')
    expect(html).toMatch(/width="\d+"/)
    expect(html).toMatch(/height="\d+"/)
    expect(html).toContain('decoding="async"')
  })

  it('injects an SSR source subtitle right beneath the first H1 when frontmatter.source is set', async () => {
    const md = await createMarkdownRenderer('./docs')
    sourceSubtitlePlugin(md)

    const withSource = md.render('# 1.6 高阶函数\n\n正文', {
      frontmatter: {
        source: 'https://composingprograms.com/pages/16-higher-order-functions.html',
        sourceTitle: '1.6 Higher-Order Functions',
      },
    })
    expect(withSource).toContain('</h1>\n<p class="cp-source-subtitle">')
    expect(withSource).toContain('1.6 Higher-Order Functions')

    const withoutSource = md.render('# Composing Programs\n\n简介', { frontmatter: {} })
    expect(withoutSource).not.toContain('cp-source-subtitle')
  })
})
