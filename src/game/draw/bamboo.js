import { BEAT_TICKS } from '../constants.js'
import { inZone } from '../physics.js'
import { rodPose } from '../rod.js'
import { GRIP, GRIP_ANGLE } from '../grip.js'
import { roundRect } from './paths.js'

const TAU = Math.PI * 2
const hand = typeof Image === 'function' ? new Image() : null
if (hand) hand.src = new URL('../../assets/hand.webp', import.meta.url).href

// 从拇指上方裁开，余下的杆身由 shaft 按实时弯曲量绘制。
const cut = 755
function drawGrip(ctx, scale, darkness) {
  ctx.save()
  ctx.scale(-scale, scale)
  ctx.rotate(-GRIP_ANGLE)
  if (darkness > 0) ctx.filter = `brightness(${1 - .22 * darkness}) saturate(${1 - .16 * darkness})`
  const w = hand.naturalWidth, h = hand.naturalHeight - cut
  ctx.drawImage(hand, 0, cut, w, h, -GRIP.x, cut - GRIP.y, w, h)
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
  const { length, restLength, baseX, baseY, angle, flex, gripScale } = rodPose(S)
  const held = hand?.complete && hand.naturalWidth
  const handle = held ? (GRIP.y - cut) * gripScale : 19
  const end = length - handle
  ctx.translate(baseX, baseY)
  ctx.rotate(angle)
  if (held) drawGrip(ctx, gripScale, S.environment.darkness)
  ctx.translate(0, -length)
  ctx.save()
  const width = held ? 2.15 * gripScale : 1
  ctx.scale(width, 1)
  shaft(ctx, end, restLength - handle, flex / width)
  ctx.restore()

  const red = finish(ctx, 8, ['#751609', '#cd321b', '#ff7244', '#bc210c', '#70160e', '#d53714'])
  ctx.fillStyle = red
  ctx.lineWidth = 1.2
  ctx.strokeStyle = '#661a09'
  if (!held) {
    roundRect(ctx, -8, length - 22, 16, 23, 4)
    ctx.fill()
    ctx.stroke()
  }
  // 杆梢缠线和节拍光圈跟着铜环一起走。
  ctx.translate(flex, -8)
  ctx.rotate(Math.atan(2 * flex / (end + 8)))
  ctx.translate(0, 8)
  for (let i = 0; i < 6; i++) {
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
