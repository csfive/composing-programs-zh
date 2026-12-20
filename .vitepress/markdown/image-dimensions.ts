import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { MarkdownRenderer } from 'vitepress'

export interface ImageDimensions {
  width: number
  height: number
}

const dimensionCache = new Map<string, ImageDimensions | null>()

function parsePngDimensions(buf: Buffer): ImageDimensions | null {
  if (buf.length < 24) return null
  if (
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47 ||
    buf[4] !== 0x0d ||
    buf[5] !== 0x0a ||
    buf[6] !== 0x1a ||
    buf[7] !== 0x0a
  ) {
    return null
  }
  const width = buf.readUInt32BE(16)
  const height = buf.readUInt32BE(20)
  return width > 0 && height > 0 ? { width, height } : null
}

function parseSvgDimensions(text: string): ImageDimensions | null {
  const svgTag = text.match(/<svg\b[^>]*>/i)?.[0]
  if (!svgTag) return null

  const widthMatch = svgTag.match(/\bwidth\s*=\s*["']\s*([0-9.]+)(?:px)?\s*["']/i)
  const heightMatch = svgTag.match(/\bheight\s*=\s*["']\s*([0-9.]+)(?:px)?\s*["']/i)
  if (widthMatch && heightMatch) {
    const width = Math.round(Number(widthMatch[1]))
    const height = Math.round(Number(heightMatch[1]))
    if (width > 0 && height > 0) return { width, height }
  }

  const viewBoxMatch = svgTag.match(
    /\bviewBox\s*=\s*["']\s*[0-9.+-]+[\s,]+[0-9.+-]+[\s,]+([0-9.]+)[\s,]+([0-9.]+)\s*["']/i,
  )
  if (viewBoxMatch) {
    const width = Math.round(Number(viewBoxMatch[1]))
    const height = Math.round(Number(viewBoxMatch[2]))
    if (width > 0 && height > 0) return { width, height }
  }

  return null
}

export function readLocalImageDimensions(src: string, publicDir: string): ImageDimensions | null {
  if (!src.startsWith('/') || src.startsWith('//')) return null
  const cleanSrc = src.split(/[?#]/)[0] ?? ''
  if (!cleanSrc || cleanSrc.includes('..')) return null

  const filePath = resolve(publicDir, cleanSrc.slice(1))
  if (!filePath.startsWith(resolve(publicDir))) return null

  if (dimensionCache.has(filePath)) {
    return dimensionCache.get(filePath) ?? null
  }

  if (!existsSync(filePath)) {
    dimensionCache.set(filePath, null)
    return null
  }

  let dims: ImageDimensions | null = null
  const lower = filePath.toLowerCase()
  if (lower.endsWith('.png')) {
    dims = parsePngDimensions(readFileSync(filePath))
  } else if (lower.endsWith('.svg')) {
    dims = parseSvgDimensions(readFileSync(filePath, 'utf8'))
  }

  dimensionCache.set(filePath, dims)
  return dims
}

/**
 * Automatically inject intrinsic width/height and decoding="async" for local
 * public images so the browser reserves layout space and avoids CLS.
 */
export function imageDimensionsPlugin(md: MarkdownRenderer, publicDir: string): void {
  const defaultImage = md.renderer.rules.image

  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const src = token.attrGet('src')
    if (src) {
      if (!token.attrGet('decoding')) {
        token.attrSet('decoding', 'async')
      }
      if (!token.attrGet('width') && !token.attrGet('height')) {
        const dims = readLocalImageDimensions(src, publicDir)
        if (dims) {
          token.attrSet('width', String(dims.width))
          token.attrSet('height', String(dims.height))
        }
      }
    }
    return defaultImage
      ? defaultImage(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options)
  }
}
