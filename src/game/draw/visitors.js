import { DUET_TARGET_TICKS } from '../constants.js'
import { isSevereWeather } from '../environment/weather.js'
import { isQuietForNap } from '../physics.js'
import { clamp } from '../utils.js'
import { drawCat } from './cat.js'
import { visitorBadge } from './visitorBadge.js'

const ink = '#4a2b22'
const ivory = '#fff6d6'

function stroke(ctx, color, width = 1.5) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function paint(ctx, color, edge) {
  ctx.fillStyle = color
  ctx.fill()
  if (edge) stroke(ctx, edge)
}

function oval(ctx, x, y, rx, ry, color, edge, angle = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  paint(ctx, color, edge)
}

function meter(ctx, x, y, w, h, fraction, color) {
  ctx.fillStyle = '#271909a8'
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2)
  ctx.fillStyle = color
  ctx.fillRect(x - w / 2, y, w * clamp(fraction, 0, 1), h)
}

function drawSleeper(ctx, S, ev) {
  const noisy = !isQuietForNap(S)
  const breath = S.reducedMotion || noisy ? 0 : Math.sin(ev.t * .072)
  const alert = noisy ? clamp(1 - ev.warn / 60, 0, 1) : 0
  visitorBadge(ctx, ev.x, 184, ev.t / 240, '#8cd475')
  ctx.save()
  ctx.translate(ev.x, 150)
  ctx.rotate(breath * .06)
  // 两道弯木和扶手随椅身一起摇，进度条固定。
  ctx.beginPath()
  ctx.moveTo(-31, 22)
  ctx.quadraticCurveTo(-4, 42, 30, 23)
  ctx.moveTo(-16, 29)
  ctx.lineTo(-11, 18)
  ctx.lineTo(16, 18)
  ctx.lineTo(25, -15)
  ctx.moveTo(10, 18)
  ctx.lineTo(16, 29)
  stroke(ctx, ink, 6)
  stroke(ctx, '#de9b47', 3.2)
  oval(ctx, -21, 17, 9, 5, '#303747', ivory, .5)
  oval(ctx, -3, 8, 19, 12, '#326185', ink, -.2)
  oval(ctx, 9, 6, 7, 12, '#548cb1', ink, .65)
  oval(ctx, 2, 12, 5, 4, '#ffcc90', ink)
  ctx.beginPath()
  ctx.moveTo(-3, 16)
  ctx.lineTo(20, 12)
  stroke(ctx, ink, 6)
  stroke(ctx, '#ecac5c', 3)
  ctx.translate(3 - 4 * alert, -11 + breath)
  ctx.rotate(.18 - alert * .32)
  oval(ctx, 1, -1, 17, 15, ivory, ink)
  oval(ctx, -2, -1, 14, 14, '#ffc283', ink)
  oval(ctx, 12, 3, 4, 5, '#f9a274', ink)
  oval(ctx, 10, -5, 4, 8, ivory, null, -.4)
  ctx.beginPath()
  ctx.moveTo(-15, 4)
  ctx.quadraticCurveTo(-7, 8, 8, 3)
  ctx.quadraticCurveTo(6, 19, -13, 21)
  ctx.quadraticCurveTo(-10, 17, -15, 4)
  paint(ctx, ivory, ink)
  oval(ctx, -6, 10, 3, noisy ? 1 : 2.5 + breath, '#a84b36')
  for (const side of [-1, 1]) {
    const x = -5 + side * 5.6
    oval(ctx, x, -5 - alert * 2, 4, 1.9, ivory, null, side * -.26)
    if (noisy) oval(ctx, x, 0, 1.7, 1 + 1.8 * alert, ink)
    else {
      ctx.beginPath()
      ctx.moveTo(x - 2.4, -.5)
      ctx.quadraticCurveTo(x, 2, x + 2.4, -.5)
      stroke(ctx, ink, 1.8)
    }
    oval(ctx, x, 6, 6.7, 2.8, '#fffdfa', '#b88255', side * .27)
  }
  oval(ctx, -6, 2.5, 3.8, 2.9, '#ec885b')
  ctx.restore()
  if (noisy) meter(ctx, ev.x, 106, 48, 6, ev.warn / 60, '#ef5534')
}

function leaf(ctx, x, y, rotation, fill, scale = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.scale(scale, scale)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(7, -10, 26, -3)
  ctx.quadraticCurveTo(16, -4, 9, 1)
  ctx.quadraticCurveTo(5, 3, 0, 0)
  paint(ctx, fill, '#385430')
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(9, -5, 21, -4)
  stroke(ctx, '#ebef9f', 1)
  ctx.restore()
}

// 野蝉收翅伏枝，金蝉展开薄翅。两侧的翅脉随翅根转动。
function cicada(ctx, golden, spread) {
  const body = golden ? '#f6a014' : '#53402b'
  const rim = golden ? '#874412' : '#291f19'
  oval(ctx, -4, 0, 12, 5.5, body, rim)
  for (const x of [-11, -7, -3]) {
    ctx.beginPath()
    ctx.moveTo(x, -4)
    ctx.quadraticCurveTo(x - 2.5, 0, x, 4)
    stroke(ctx, golden ? '#fff297' : '#d39844', 1.4)
  }
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(5, side * 2)
    ctx.scale(1, side)
    ctx.rotate(-spread)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-7, 10, -25, 9, -28, 4)
    ctx.quadraticCurveTo(-25, -2, 0, 0)
    paint(ctx, golden ? '#ffed8edb' : '#d5e4aca6', golden ? '#fff9c8' : '#ffdf88')
    ctx.beginPath()
    ctx.moveTo(-1, 1)
    ctx.lineTo(-15, 3)
    ctx.lineTo(-26, 4)
    ctx.moveTo(-15, 3)
    ctx.lineTo(-20, 7)
    stroke(ctx, golden ? '#c97812' : '#544126', 1)
    ctx.restore()
  }
  oval(ctx, 5, 0, 6, 6.5, body, rim)
  oval(ctx, 10, 0, 5, 5, golden ? '#ffe378' : '#b58237', rim)
  for (const side of [-1, 1]) {
    oval(ctx, 11, side * 4, 2.7, 2.7, '#28170f', '#ffdf77')
    oval(ctx, 12, side * 4 - .7, .9, .9, ivory)
  }
}

function drawPerch(ctx, S, x, y, pulse, facing) {
  const night = S.environment.night
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(facing, 1)
  ctx.beginPath()
  ctx.moveTo(-65, 27)
  ctx.quadraticCurveTo(-24, 20, 30, -2)
  ctx.moveTo(-27, 17)
  ctx.lineTo(-39, -5)
  stroke(ctx, ink, 6)
  stroke(ctx, night ? '#e8ba6b' : '#af733c', 3.4)
  leaf(ctx, -38, -4, -1.95, '#6eac53')
  leaf(ctx, -38, -4, -2.78, '#aac34b')
  leaf(ctx, -22, 15, 2.7, '#7ca83b')
  leaf(ctx, 21, 2, .55, '#a3c950')
  leaf(ctx, 25, 1, -.15, '#62a34b', .82)
  ctx.rotate(-.32)
  cicada(ctx, false, S.reducedMotion ? .1 : .08 + pulse * .21)
  if (pulse > 0) {
    const reach = S.reducedMotion ? 11 : 8 + 10 * (1 - pulse)
    for (const r of [reach, reach + 6]) {
      ctx.beginPath()
      ctx.arc(13, -2, r, -1.2, .45)
      stroke(ctx, '#69461f', 3.8)
      stroke(ctx, night ? '#fff5aa' : '#ffe980', 2.2)
    }
  }
  ctx.restore()
}

function drawGust(ctx, S, ev) {
  const { cx, cy, orbitX } = S.layout
  const t = S.reducedMotion ? .2 : 1 - ev.t / 150
  const drift = 1 - (1 - t) ** 2
  const strength = ev.active ? .92 : .65 * ev.t / 90
  for (let i = 0; i < 4; i++) {
    const p = (drift * 1.45 + i * .38) % 1
    ctx.globalAlpha = strength * Math.min(1, p * 9, (1 - p) * 9)
    const curl = p * Math.PI * 2 + i
    const x = cx + (p - .5) * orbitX * 2.7
    const y = cy - 84 + i * 52 + Math.sin(curl) * 14
    leaf(ctx, x, y, Math.sin(curl * 2) * .7, i % 2 ? '#87b43a' : '#e7bf45', .65 + i * .09)
  }
}

function drawRosin(ctx, S, ev) {
  ctx.translate(ev.x, ev.y)
  if (!S.reducedMotion) ctx.rotate(Math.sin(ev.t * .07) * .13)
  ctx.beginPath()
  ctx.moveTo(-17, 2)
  ctx.lineTo(-10, -12)
  ctx.lineTo(5, -15)
  ctx.lineTo(17, -3)
  ctx.lineTo(11, 12)
  ctx.lineTo(-6, 15)
  ctx.closePath()
  paint(ctx, '#d56c0c', '#71360d')
  ctx.beginPath()
  ctx.moveTo(-17, 2)
  ctx.lineTo(-10, -12)
  ctx.lineTo(5, -15)
  ctx.lineTo(8, -5)
  ctx.lineTo(-7, 2)
  paint(ctx, '#ffdf67')
  ctx.beginPath()
  ctx.moveTo(-7, 2)
  ctx.lineTo(8, -5)
  ctx.lineTo(11, 12)
  ctx.lineTo(-6, 15)
  paint(ctx, '#ffa213')
  ctx.beginPath()
  ctx.moveTo(-14, 1)
  ctx.lineTo(-9, -9)
  ctx.lineTo(1, -12)
  stroke(ctx, ivory, 2.5)
  oval(ctx, 4, 5, 2, 2.8, '#ffed93')
  oval(ctx, 0, 8, 1.2, 1.2, ivory)
}

function drawGolden(ctx, S, ev) {
  const { w } = S.layout
  const p = S.reducedMotion ? .28 : 1 - ev.t / 100
  const x = -25 + p * (w + 50)
  ctx.translate(ev.fromLeft ? x : w - x, 110 + Math.sin(Math.PI * p) * 42)
  ctx.scale(ev.fromLeft ? 1 : -1, 1)
  ctx.rotate(.25 * Math.cos(Math.PI * p))
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 37)
  glow.addColorStop(0, '#fff5ae')
  glow.addColorStop(.45, '#ffd44bab')
  glow.addColorStop(1, '#ffda4d00')
  oval(ctx, 0, 0, 37, 37, glow)
  if (ev.caught) {
    for (let i = 0; i < 4; i++) {
      oval(ctx, 0, 0, 2, i % 2 ? 9 : 16, ivory)
      ctx.rotate(Math.PI / 4)
    }
  } else {
    cicada(ctx, true, S.reducedMotion ? .62 : .64 + .28 * Math.sin(ev.t * .7))
  }
}

// 竖屏让出顶部分数和连击数，横屏利用轨道两边的留白。
function perchHeight({ w, h, cy, orbitY }) {
  return w < h ? cy + orbitY : cy + 12
}

export function drawEventNPC(ctx, S) {
  const ev = S.event ?? S.catStrike
  if (!ev) return
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  switch (ev.type) {
    case 'nap':
      ctx.translate(0, perchHeight(S.layout) - 150)
      drawSleeper(ctx, S, ev)
      break
    case 'duet':
      ctx.translate(0, perchHeight(S.layout) - 147)
      drawPerch(ctx, S, ev.x, 147, (ev.pulse || 0) / 20, 1)
      if (ev.stage === 'answer') {
        const progress = ev.good / DUET_TARGET_TICKS
        meter(ctx, ev.x, 186, 52, 6, progress, progress >= 1 ? '#5aaa5a' : '#f2b632')
      }
      break
    case 'gust': drawGust(ctx, S, ev); break
    case 'rosin': drawRosin(ctx, S, ev); break
    case 'cat': drawCat(ctx, S, ev); break
    case 'golden': drawGolden(ctx, S, ev); break
  }
  ctx.restore()
}

export function drawLeisureEcho(ctx, S, W, H) {
  const life = S.leisure?.echo
  if (!life) return
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.globalAlpha = Math.min(1, life / 25, (100 - life) / 10)
  const y = perchHeight(S.layout)
  if (isSevereWeather(S.environment.weather)) {
    const reach = S.reducedMotion ? 18 : 8 + 32 * (1 - life / 100)
    for (const radius of [reach, reach + 9, reach + 18]) {
      ctx.beginPath()
      ctx.arc(W - 32, y, radius, Math.PI - .7, Math.PI + .7)
      stroke(ctx, '#164655', 4)
      stroke(ctx, '#dffff8', 2)
    }
  } else {
    drawPerch(ctx, S, W - 60, y, life / 100, -1)
  }
  ctx.restore()
}
