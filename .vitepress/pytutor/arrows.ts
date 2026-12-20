export interface ArrowSpec {
  srcKey: string
  targetId: string
  fromHighlightedFrame: boolean
  srcObjId: string | null
}

export interface ComputedArrow {
  key: string
  pathD: string
  headPoints: string
  highlighted: boolean
}

export function buildArrowHeadPoints(
  tx: number,
  ty: number,
  c2x: number,
  c2y: number,
): { points: string; lineEndX: number; lineEndY: number } {
  const angle = Math.atan2(ty - c2y, tx - c2x)
  const headLen = 7.5
  const wingHalf = 3.1
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  const w1x = tx - headLen * cos + wingHalf * sin
  const w1y = ty - headLen * sin - wingHalf * cos
  const w2x = tx - headLen * cos - wingHalf * sin
  const w2y = ty - headLen * sin + wingHalf * cos

  return {
    points: `${tx.toFixed(1)},${ty.toFixed(1)} ${w1x.toFixed(1)},${w1y.toFixed(1)} ${w2x.toFixed(1)},${w2y.toFixed(1)}`,
    lineEndX: tx - 5.2 * cos,
    lineEndY: ty - 5.2 * sin,
  }
}

export function computeStageArrows(
  stage: HTMLElement,
  specs: ArrowSpec[],
  isHighlighted: (spec: ArrowSpec) => boolean,
): ComputedArrow[] {
  if (specs.length === 0) return []

  const stageRect = stage.getBoundingClientRect()
  if (stageRect.width === 0 || stageRect.height === 0) return []

  const srcEls = new Map<string, HTMLElement>()
  stage.querySelectorAll<HTMLElement>('[data-pt-src]').forEach((el) => {
    const key = el.dataset.ptSrc
    if (key) srcEls.set(key, el)
  })

  const objEls = new Map<string, HTMLElement>()
  stage.querySelectorAll<HTMLElement>('[data-pt-obj]').forEach((el) => {
    const key = el.dataset.ptObj
    if (key) objEls.set(key, el)
  })

  const nextArrows: ComputedArrow[] = []

  for (const spec of specs) {
    const srcEl = srcEls.get(spec.srcKey)
    const objEl = objEls.get(spec.targetId)
    if (!srcEl || !objEl) continue

    const sRect = srcEl.getBoundingClientRect()
    const oRect = objEl.getBoundingClientRect()

    const sx = (sRect.left + sRect.right) / 2 - stageRect.left
    const sy = (sRect.top + sRect.bottom) / 2 - stageRect.top

    const objLeft = oRect.left - stageRect.left
    const objRight = oRect.right - stageRect.left
    const objTop = oRect.top - stageRect.top
    const objBottom = oRect.bottom - stageRect.top
    const objCy = (objTop + objBottom) / 2

    const srcCard = spec.srcObjId ? objEls.get(spec.srcObjId) : null
    const srcCardRect = srcCard?.getBoundingClientRect()
    const srcCardLeft = srcCardRect ? srcCardRect.left - stageRect.left : sx - 16
    const srcCardRight = srcCardRect ? srcCardRect.right - stageRect.left : sx + 16
    const srcCardTop = srcCardRect ? srcCardRect.top - stageRect.top : sy - 14
    const srcCardBottom = srcCardRect ? srcCardRect.bottom - stageRect.top : sy + 14

    let tx: number
    let ty: number
    let c1x: number
    let c1y: number
    let c2x: number
    let c2y: number

    if (spec.srcObjId === spec.targetId) {
      // Self-referential cycle (e.g. a[0] = a): loop cleanly below & into nearest side
      const closerLeft = sx - objLeft < objRight - sx
      if (closerLeft) {
        tx = objLeft - 1
        ty = objCy
        c1x = sx - 4
        c1y = objBottom + 24
        c2x = objLeft - 26
        c2y = objCy + 14
      } else {
        tx = objRight + 1
        ty = objCy
        c1x = sx + 4
        c1y = objBottom + 24
        c2x = objRight + 26
        c2y = objCy + 14
      }
    } else if (objLeft >= sx + 12) {
      // Standard forward pointer: left-to-right into left-middle edge
      tx = objLeft - 1
      ty = objCy
      const dx = Math.min(Math.max(24, (tx - sx) * 0.48), 96)
      c1x = sx + dx
      c1y = sy
      c2x = tx - dx
      c2y = ty
    } else if (objRight < srcCardLeft - 8) {
      // Backward pointer to an earlier column: enter right-middle edge cleanly
      tx = objRight + 1
      ty = objCy
      if (sx - srcCardLeft <= 44) {
        c1x = sx - 24
        c1y = sy
      } else {
        c1x = sx - 10
        c1y =
          objCy >= sy ? Math.max(sy + 20, srcCardBottom + 14) : Math.min(sy - 20, srcCardTop - 14)
      }
      c2x = tx + 30
      c2y = ty
    } else {
      // Same-column vertical pointer (e.g. nest[0] = suits): swing cleanly around nearest margin
      const closerLeft = sx - srcCardLeft <= srcCardRight - sx
      if (closerLeft) {
        tx = objLeft - 1
        ty = objCy
        const xRail = Math.min(objLeft, srcCardLeft) - 22
        if (sx - srcCardLeft <= 44) {
          c1x = xRail
          c1y = sy
        } else {
          c1x = sx - 6
          c1y = sy > objCy ? srcCardBottom + 16 : srcCardTop - 16
        }
        c2x = xRail
        c2y = ty
      } else {
        tx = objRight + 1
        ty = objCy
        const xRail = Math.max(objRight, srcCardRight) + 22
        if (srcCardRight - sx <= 44) {
          c1x = xRail
          c1y = sy
        } else {
          c1x = sx + 6
          c1y = sy > objCy ? srcCardBottom + 16 : srcCardTop - 16
        }
        c2x = xRail
        c2y = ty
      }
    }

    const { points, lineEndX, lineEndY } = buildArrowHeadPoints(tx, ty, c2x, c2y)
    const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${lineEndX.toFixed(1)} ${lineEndY.toFixed(1)}`

    nextArrows.push({
      key: `${spec.srcKey}->${spec.targetId}`,
      pathD,
      headPoints: points,
      highlighted: isHighlighted(spec),
    })
  }

  // Paint non-highlighted arrows first so highlighted arrows sit cleanly on top
  nextArrows.sort((a, b) => Number(a.highlighted) - Number(b.highlighted))
  return nextArrows
}
