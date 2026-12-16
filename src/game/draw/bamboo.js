import { BEAT_TICKS } from '../constants.js'
import { inZone } from '../physics.js'
import { gripPose } from '../rod.js'
import { openingGrip } from '../environment/inheritance.js'
import { roundRect } from './paths.js'
import { drawGripArt } from './gripPortrait.js'

const TAU = Math.PI * 2
const hand = typeof Image === 'function' ? new Image() : null
if (hand) hand.src = new URL('../../assets/hand.webp', import.meta.url).href

// 将原画沿竿轴转正一次，掌心在 (104, 952)，竿顶和拇指上方的直段分别距掌心 944、176 像素。
const palm = { x: 104, y: 952 }
const tip = 944, handle = 176
const textures = new WeakMap()

function rodTexture(darkness, owner) {
  if (!hand?.complete || !hand.naturalWidth) return null
  // 交接时两手各用一张纹理，避免每帧重画掌纹和暗部。
  const key = owner ?? hand
  const cached = textures.get(key)
  if (cached && cached.darkness === darkness) return cached.canvas
  const canvas = cached?.canvas ?? document.createElement('canvas')
  canvas.width = 576
  canvas.height = 1984
  const ink = canvas.getContext('2d')
  if (!ink) return null
  ink.translate(palm.x, palm.y)
  ink.scale(-1, 1)
  if (darkness > 0) ink.filter = `brightness(${1 - .22 * darkness}) saturate(${1 - .16 * darkness})`
  drawGripArt(ink, hand, owner, true)
  textures.set(key, { canvas, darkness })
  return canvas
}

function paintedGrip(ctx, image, handleLength, turn) {
  const base = palm.y - handleLength
  // 竿尾在掌心下方 265 像素处结束。只在腕部以下抵消转腕，保留手指和握柄的形状。
  const wrist = 270
  const rows = handleLength + wrist + 3
  ctx.drawImage(image, 0, base, image.width, rows, -palm.x, -handleLength, image.width, rows)
  const sleeve = image.height - palm.y - wrist
  ctx.save()
  ctx.transform(1, 0, Math.tan(turn), 1, 0, wrist)
  ctx.drawImage(image, 0, palm.y + wrist, image.width, sleeve, -palm.x, 0, image.width, sleeve)
  ctx.restore()
}

function paintedRod(ctx, image, scale, length, flex, turn) {
  // 手掌到拇指固定。上段按原画的纵坐标分段，竹节、红线和高光始终跟随同一处竹纹。
  const parts = 8
  const sourceStep = (tip - handle) / parts
  const reach = (length + 3) / scale
  const step = (reach - handle) / parts
  const offset = i => flex / scale * (1 - i / parts) ** 2
  ctx.save()
  ctx.scale(scale, scale)
  paintedGrip(ctx, image, handle, turn)
  // 相邻区段沿同一条抛物线相接，多采样几行相同的纹理，防止旋转时出现透明细缝。
  for (let i = 0; i < parts; i++) {
    const x = offset(i)
    ctx.save()
    ctx.transform(1, 0, (offset(i + 1) - x) / sourceStep, step / sourceStep, x, i * step - reach)
    const rows = sourceStep + 6
    ctx.drawImage(image, palm.x - 24, palm.y - tip + i * sourceStep, 48, rows, -24, 0, 48, rows)
    ctx.restore()
  }
  ctx.restore()
}

function eyeletBeat(ctx, S) {
  if ((S.mode !== 'classic' && S.mode !== 'endless') || S.broken || S.flight) return

  if (S.inZoneFrames > 0) {
    const sweep = S.direction * TAU * 2 / 3
    const start = -Math.PI / 2 - sweep / 2
    ctx.beginPath()
    ctx.arc(0, -8, 13, start, start + sweep * S.inZoneFrames / BEAT_TICKS, sweep < 0)
    ctx.lineCap = 'round'
    ctx.globalAlpha = inZone(S) ? 1 : .48
    ctx.strokeStyle = '#064833'
    ctx.lineWidth = 4.5
    ctx.stroke()
    ctx.strokeStyle = '#83ffbf'
    ctx.lineWidth = 2.5
    ctx.stroke()
  }

  const last = S.notes.at(-1)
  if (S.combo && !S.reducedMotion && last?.life > 37) {
    ctx.beginPath()
    ctx.arc(0, -8, 6, 0, TAU)
    ctx.globalAlpha = (last.life - 37) / 13
    ctx.strokeStyle = '#fffdd6'
    ctx.lineWidth = 4
    ctx.shadowOffsetY = 0
    ctx.shadowColor = '#ffb318'
    ctx.shadowBlur = 7
    ctx.stroke()
  }
}

function finish(ctx, radius, colors) {
  const gradient = ctx.createLinearGradient(-radius, 0, radius, 0)
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  return gradient
}

function shaft(ctx, end, restEnd, flex) {
  // 从握柄向上逐渐弯曲，杆身、竹节和纤维共用同一条抛物线。
  const top = -8
  const middle = (top + end) / 2
  const strip = (left, right, fill) => {
    ctx.beginPath()
    ctx.moveTo(flex + 4.5 * left, top)
    ctx.quadraticCurveTo(6.25 * left, middle, 8 * left, end)
    ctx.lineTo(8 * right, end)
    ctx.quadraticCurveTo(6.25 * right, middle, flex + 4.5 * right, top)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }

  strip(-1, 1, '#e6a234')
  ctx.strokeStyle = '#673212'
  ctx.lineWidth = 1.6
  ctx.stroke()
  strip(-.97, -.76, '#bd671e')
  strip(-.65, .16, '#ffce64')
  strip(-.49, -.24, '#fff1ad')
  strip(.39, .94, '#cd781d')
  strip(.69, .88, '#974615')
  strip(.89, .97, '#ffdd89')

  ctx.save()
  ctx.lineWidth = .72
  ctx.setLineDash([17, 4, 32, 10, 7, 3])
  for (const u of [-.68, -.16, .13, .48]) {
    ctx.beginPath()
    ctx.moveTo(flex + 4.5 * u, top)
    ctx.quadraticCurveTo(6.25 * u, middle, 8 * u, end)
    ctx.lineDashOffset = u * 79
    ctx.strokeStyle = u < 0 ? '#914b0b80' : '#ffefab9c'
    ctx.stroke()
  }
  ctx.restore()

  const ring = finish(ctx, 9, ['#a45b22', '#fff0ac', '#edb44d', '#93501b', '#ffd278'])
  for (let y = 66; y < restEnd - 8; y += 62) {
    const t = (y - top) / (restEnd - top)
    const r = 6.4 + 3 * t
    ctx.save()
    ctx.translate(flex * (1 - t) ** 2, top + t * (end - top))
    ctx.rotate(Math.atan(2 * flex * (1 - t) / (end - top)))
    roundRect(ctx, -r, -2.5, 2 * r, 5.5, 2)
    ctx.fillStyle = ring
    ctx.fill()
    ctx.strokeStyle = '#754118'
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-r + 1, -1)
    ctx.quadraticCurveTo(0, -3, r - 1, -1)
    ctx.strokeStyle = '#fff5bf'
    ctx.stroke()
    ctx.restore()
  }
}

export function drawBamboo(ctx, S) {
  ctx.save()
  const hold = openingGrip(S.inheritance, S.tick, S.reducedMotion)
  const owner = hold?.main ?? S.inheritance
  const { length, restLength, baseX, baseY, angle, turn, flex, gripScale } = gripPose(S, owner?.size)
  const image = rodTexture(S.environment.darkness, owner)
  const scale = gripScale * (owner?.size ?? 1)
  const reach = gripScale * (hold?.reach ?? 0)
  ctx.translate(baseX, baseY)
  ctx.rotate(angle)
  if (image) {
    // 握点沿竹柄滑动，补偿到竿梢的距离，让铜环和棉线始终相接。
    ctx.save()
    ctx.translate(0, reach)
    paintedRod(ctx, image, scale, length + reach, flex, turn)
    ctx.restore()
    if (hold?.alpha) {
      const other = rodTexture(S.environment.darkness, hold.other)
      const size = gripScale * hold.other.size
      if (other) {
        ctx.save()
        ctx.globalAlpha *= hold.alpha
        ctx.translate(hold.other.old ? -13 * gripScale : 0, hold.offset * gripScale)
        ctx.scale(size, size)
        paintedGrip(ctx, other, 158, turn)
        ctx.restore()
      }
    }
  }
  ctx.translate(0, -length)
  if (!image) {
    // 原画加载中或画布不可用时保留矢量竿。
    ctx.save()
    shaft(ctx, length - 19, restLength - 19, flex)
    ctx.restore()
    ctx.fillStyle = finish(ctx, 8, ['#751609', '#cd321b', '#ff7244', '#bc210c', '#70160e', '#d53714'])
    ctx.lineWidth = 1.2
    ctx.strokeStyle = '#661a09'
    roundRect(ctx, -8, length - 22, 16, 23, 4)
    ctx.fill()
    ctx.stroke()
  }
  // 杆梢缠线和节拍光圈跟着铜环一起走。
  ctx.translate(flex, -8)
  const span = image ? length + reach + 3 - handle * scale : length - 11
  ctx.rotate(Math.atan(2 * flex / span))
  ctx.translate(0, 8)
  if (!image) for (let i = 0; i < 6; i++) {
    roundRect(ctx, -6.6, 8 + i * 3.65, 13.2, 4, 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, -8, 6, 0, TAU)
  ctx.strokeStyle = '#653110'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.strokeStyle = finish(ctx, 8, ['#86430c', '#f2a828', '#fff2a2', '#db8415', '#ffe277'])
  ctx.lineWidth = 4.5
  ctx.stroke()
  ctx.strokeStyle = '#fffad1'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, -8, 7.5, Math.PI, 1.95 * Math.PI)
  ctx.stroke()
  eyeletBeat(ctx, S)
  ctx.restore()
}
