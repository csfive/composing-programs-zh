export interface ArrowSpec {
  srcKey: string
  targetId: string
  fromHighlightedFrame: boolean
  srcObjId: string | null
}

export interface ArrowGeometry {
  key: string
  spec: ArrowSpec
  pathD: string
  headPoints: string
}

export interface ComputedArrow {
  key: string
  pathD: string
  headPoints: string
  highlighted: boolean
}

type ArrowKind = 'self' | 'forward' | 'backward' | 'same-col'
type EntrySide = 'left' | 'right'

interface MeasuredArrow {
  spec: ArrowSpec
  sx: number
  sy: number
  objLeft: number
  objRight: number
  objTop: number
  objBottom: number
  objCy: number
  srcCardLeft: number
  srcCardRight: number
  srcCardTop: number
  srcCardBottom: number
  kind: ArrowKind
  side: EntrySide
}

export function computeTargetOffsets(count: number, availableSpan: number, maxStep = 14): number[] {
  if (count <= 1) return [0]
  const safeSpan = Math.max(0, availableSpan)
  const step = Math.min(maxStep, safeSpan / (count - 1))
  const mid = (count - 1) / 2
  return Array.from({ length: count }, (_, idx) => (idx - mid) * step)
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

export function computeStageArrowGeometries(
  stage: HTMLElement,
  specs: ArrowSpec[],
): ArrowGeometry[] {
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

  const measured: MeasuredArrow[] = []
  const portGroups = new Map<string, MeasuredArrow[]>()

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

    let kind: ArrowKind
    let side: EntrySide

    if (spec.srcObjId === spec.targetId) {
      kind = 'self'
      side = sx - objLeft < objRight - sx ? 'left' : 'right'
    } else if (objLeft >= sx + 12) {
      kind = 'forward'
      side = 'left'
    } else if (objRight < srcCardLeft - 8) {
      kind = 'backward'
      side = 'right'
    } else {
      kind = 'same-col'
      side = sx - srcCardLeft <= srcCardRight - sx ? 'left' : 'right'
    }

    const item: MeasuredArrow = {
      spec,
      sx,
      sy,
      objLeft,
      objRight,
      objTop,
      objBottom,
      objCy,
      srcCardLeft,
      srcCardRight,
      srcCardTop,
      srcCardBottom,
      kind,
      side,
    }
    measured.push(item)

    const portKey = `${spec.targetId}:${side}`
    const group = portGroups.get(portKey)
    if (group) group.push(item)
    else portGroups.set(portKey, [item])
  }

  // Spread arrival Y coordinates when multiple pointers enter the same side of one heap object
  const targetYMap = new Map<MeasuredArrow, number>()
  for (const group of portGroups.values()) {
    group.sort((a, b) => a.sy - b.sy)
    const first = group[0]
    const span = Math.max(0, first.objBottom - first.objTop - 26)
    const offsets = computeTargetOffsets(group.length, span, 14)
    group.forEach((item, idx) => {
      targetYMap.set(item, item.objCy + (offsets[idx] ?? 0))
    })
  }

  const geometries: ArrowGeometry[] = []

  for (const item of measured) {
    const {
      spec,
      sx,
      sy,
      objLeft,
      objRight,
      objBottom,
      objCy,
      srcCardLeft,
      srcCardRight,
      srcCardTop,
      srcCardBottom,
      kind,
      side,
    } = item
    const ty = targetYMap.get(item) ?? objCy

    let tx: number
    let c1x: number
    let c1y: number
    let c2x: number
    let c2y: number

    if (kind === 'self') {
      // Self-referential cycle (e.g. a[0] = a): loop cleanly below & into nearest side
      if (side === 'left') {
        tx = objLeft - 1
        c1x = sx - 4
        c1y = objBottom + 24
        c2x = objLeft - 26
        c2y = ty + 14
      } else {
        tx = objRight + 1
        c1x = sx + 4
        c1y = objBottom + 24
        c2x = objRight + 26
        c2y = ty + 14
      }
    } else if (kind === 'forward') {
      // Standard forward pointer: left-to-right into left edge
      tx = objLeft - 1
      const dx = Math.min(Math.max(24, (tx - sx) * 0.48), 96)
      c1x = sx + dx
      c1y = sy
      c2x = tx - dx
      c2y = ty
    } else if (kind === 'backward') {
      // Backward pointer to an earlier column: enter right edge cleanly
      tx = objRight + 1
      if (sx - srcCardLeft <= 44) {
        c1x = sx - 24
        c1y = sy
      } else {
        c1x = sx - 10
        c1y = ty >= sy ? Math.max(sy + 20, srcCardBottom + 14) : Math.min(sy - 20, srcCardTop - 14)
      }
      c2x = tx + 30
      c2y = ty
    } else {
      // Same-column vertical pointer (e.g. nest[0] = suits): swing cleanly around nearest margin
      if (side === 'left') {
        tx = objLeft - 1
        const xRail = Math.min(objLeft, srcCardLeft) - 22
        if (sx - srcCardLeft <= 44) {
          c1x = xRail
          c1y = sy
        } else {
          c1x = sx - 6
          c1y = sy > ty ? srcCardBottom + 16 : srcCardTop - 16
        }
        c2x = xRail
        c2y = ty
      } else {
        tx = objRight + 1
        const xRail = Math.max(objRight, srcCardRight) + 22
        if (srcCardRight - sx <= 44) {
          c1x = xRail
          c1y = sy
        } else {
          c1x = sx + 6
          c1y = sy > ty ? srcCardBottom + 16 : srcCardTop - 16
        }
        c2x = xRail
        c2y = ty
      }
    }

    const { points, lineEndX, lineEndY } = buildArrowHeadPoints(tx, ty, c2x, c2y)
    const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${lineEndX.toFixed(1)} ${lineEndY.toFixed(1)}`

    geometries.push({
      key: `${spec.srcKey}->${spec.targetId}`,
      spec,
      pathD,
      headPoints: points,
    })
  }

  return geometries
}

export function applyArrowHighlights(
  geometries: ArrowGeometry[],
  isHighlighted: (spec: ArrowSpec) => boolean,
): ComputedArrow[] {
  const nextArrows = geometries.map((geom) => ({
    key: geom.key,
    pathD: geom.pathD,
    headPoints: geom.headPoints,
    highlighted: isHighlighted(geom.spec),
  }))
  // Paint non-highlighted arrows first so highlighted arrows sit cleanly on top
  nextArrows.sort((a, b) => Number(a.highlighted) - Number(b.highlighted))
  return nextArrows
}
