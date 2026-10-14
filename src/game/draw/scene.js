import { GUIDE_FADE_TICKS, isLeisureSinging } from '../modes/leisure.js'
import { practicePinchReady } from '../modes/practice.js'
import { stepRope, ropePoints, ropeBead, toyPose } from './rope.js'
import { clamp } from '../utils.js'
import { inZone, breakThreshold, isQuietForNap, isScaringCat } from '../physics.js'
import { CAT_SCARE_LO, DUET_TARGET_TICKS, ROUND_TIME } from '../constants.js'

export function drawFrame(ctx, S) {
  const { w: W, h: H, cx: CX, cy: CY } = S.layout

  ctx.save()
  if (S.shake > 0 && !S.reducedMotion) {
    ctx.translate(S.shakeX || 0, S.shakeY || 0)
  }

  drawBackground(ctx, S, W, H)
  drawScenery(ctx, S, W, H)
  S.waves.forEach((wave) => {
    ctx.strokeStyle = `rgba(90,150,80,${clamp(wave.life / 40, 0, 1) * 0.5})`
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(CX, CY, wave.r, 0, Math.PI * 2)
    ctx.stroke()
  })
  drawEventNPC(ctx, S)
  if (S.mode === 'practice' && ((S.practice?.step === 0 && S.speed < .035) ||
    (S.practice?.step === 3 && !S.broken && !practicePinchReady(S)))) {
    drawSpinGuide(ctx, S, S.practice.reducedMotion)
  } else if (S.mode === 'leisure' && S.leisure.guide > 0) {
    drawSpinGuide(ctx, S, S.leisure.reducedMotion, S.leisure.guide / GUIDE_FADE_TICKS)
  }
  if (S.flight > 0) drawFlight(ctx, S)
  else drawToy(ctx, S)
  if (S.mode === 'leisure') {
    drawLeisureGauge(ctx, S, CX, H)
    drawLeisureEcho(ctx, S, W, H)
  } else {
    drawSpeedGauge(ctx, S, W, H, CX)
    drawCrowd(ctx, S, W, H)
  }

  if (S.flash > 0 && !S.reducedMotion) {
    ctx.fillStyle = `rgba(255,255,240,${clamp(S.flash * 0.55, 0, 0.7)})`
    ctx.fillRect(0, 0, W, H)
  }

  S.confetti.forEach((c) => {
    ctx.save()
    ctx.translate(c.x, c.y)
    ctx.rotate(c.rot)
    ctx.fillStyle = c.color
    ctx.fillRect(-3, -2, 6, 4)
    ctx.restore()
  })
  S.notes.forEach((n) => {
    ctx.globalAlpha = clamp(n.life / 30, 0, 1)
    ctx.font = `bold ${n.fever ? 18 : 16}px "ZCOOL XiaoWei", "PingFang SC", sans-serif`
    ctx.fillStyle = n.fever ? '#d9463e' : '#b8742e'
    ctx.textAlign = 'center'
    ctx.fillText(`+${n.s}`, n.x, n.y)
    ctx.globalAlpha = 1
  })
  S.toasts.forEach((t) => {
    ctx.globalAlpha = clamp(t.life / 40, 0, 1)
    ctx.font = `bold ${t.big ? 24 : 18}px "ZCOOL XiaoWei", "PingFang SC", sans-serif`
    ctx.textAlign = 'center'
    ctx.strokeStyle = 'rgba(40,28,12,0.4)'
    ctx.lineWidth = 4
    ctx.strokeText(t.text, CX, t.y)
    ctx.fillStyle = '#fff6e4'
    ctx.fillText(t.text, CX, t.y)
    ctx.globalAlpha = 1
  })

  ctx.restore()
}

// Independent visual randomness; drawing frequency must never change gameplay randomness.
function visualRand(S, a, b) {
  S.visualSeed = (Math.imul(S.visualSeed ?? 0x726564, 1664525) + 1013904223) >>> 0
  return a + (b - a) * S.visualSeed / 4294967296
}

export function stepScene(S) {
  const { w, h, cx, cy, radius } = S.layout
  const rand = (a, b) => visualRand(S, a, b)
  S.shakeX = S.shake > 0 ? rand(-S.shake / 2, S.shake / 2) : 0
  S.shakeY = S.shake > 0 ? rand(-S.shake / 2, S.shake / 2) : 0
  stepScenery(S, w, h)
  if (S.flight > 0) {
    const { fx, fy } = flightPosition(S)
    S.trail.push({ x: fx + rand(-3, 3), y: fy + 10 + rand(-3, 3), life: 26 })
    S.trail.forEach(t => t.life--)
    S.trail = S.trail.filter(t => t.life > 0)
  } else if (S.broken <= 0) {
    const bx = Math.cos(S.angle) * radius
    const by = Math.sin(S.angle) * radius * 0.55 + clamp(26 - S.speed * 70, 0, 26)
    S.cicPrevX = S.cicX
    S.cicPrevY = S.cicY
    S.cicVX = (S.cicVX + (bx - S.cicX) * 0.22) * 0.72
    S.cicVY = (S.cicVY + (by - S.cicY) * 0.22) * 0.72
    S.cicX += S.cicVX
    S.cicY += S.cicVY
  }
  stepRope(S)
  S.crowdFaces.forEach((f, i) => {
    f.x = 34 + i * ((w - 68) / 8)
    if (f.wa > 0) f.wa--
    if (f.jump > 0) f.jump *= 0.85
  })
}

function drawBackground(ctx, S, W, H) {
  const dark = !!S.mod?.dark
  const bg = S.mod?.bg
  const feverT = S.fever > 0 ? 0.5 + 0.5 * Math.sin(S.tick * 0.2) : 0
  const g = ctx.createLinearGradient(0, 0, 0, H)

  if (S.fever > 0) {
    g.addColorStop(0, S.reducedMotion ? '#f8d7a7' : `hsl(${(S.tick * 2) % 360}, 45%, 82%)`)
    g.addColorStop(1, '#e8d2a0')
  } else if (bg && S.mod?.bg2) {
    const prog =
      S.mode === 'endless'
        ? clamp(S.survived / (ROUND_TIME * 60 * 2), 0, 1)
        : 1 - clamp(S.timeLeft / (ROUND_TIME * 60), 0, 1)
    const mix = (a, b, t) => {
      const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16))
      const pb = b.match(/\w\w/g).map((h) => parseInt(h, 16))
      return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`
    }
    g.addColorStop(0, mix(bg.top.replace('#', ''), S.mod.bg2.top.replace('#', ''), prog))
    g.addColorStop(1, mix(bg.bottom.replace('#', ''), S.mod.bg2.bottom.replace('#', ''), prog))
  } else if (bg) {
    g.addColorStop(0, bg.top)
    g.addColorStop(1, bg.bottom)
  } else {
    g.addColorStop(0, '#f3e4c4')
    g.addColorStop(0.55, '#e8d2a0')
    g.addColorStop(1, '#d4c08a')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  drawMarketDepth(ctx, S, W, H)

  if (S.mod?.stars && S.fever <= 0) {
    for (let i = 0; i < 24; i++) {
      const sx = (i * 97 + 23) % W
      const sy = (i * 53 + 11) % 210
      ctx.fillStyle = `rgba(255,244,214,${0.2 + 0.3 * Math.abs(Math.sin(S.tick * 0.04 + i))})`
      ctx.fillRect(sx, sy, 2, 2)
    }
  }
  if (S.mod?.moon && S.fever <= 0) {
    const mx = W - 76
    const my = 64
    const halo = ctx.createRadialGradient(mx, my, 6, mx, my, 46)
    halo.addColorStop(0, 'rgba(255,244,214,0.35)')
    halo.addColorStop(1, 'rgba(255,244,214,0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(mx, my, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff6df'
    ctx.beginPath()
    ctx.arc(mx, my, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(210,195,150,0.4)'
    ctx.beginPath()
    ctx.arc(mx - 7, my - 5, 4, 0, Math.PI * 2)
    ctx.arc(mx + 6, my + 7, 3, 0, Math.PI * 2)
    ctx.fill()
  }

  const lanternOffset = S.mode === 'practice' ? (W / H < .7 ? 106 : 64) : S.mode === 'leisure' ? 44 : 28
  ctx.save()
  ctx.translate(0, lanternOffset)
  for (let i = 0; i < Math.ceil(W / 100); i++) {
    const lx = 40 + i * 110
    const sway = Math.sin(S.tick * (S.fever > 0 ? 0.12 : 0.02) + i) * (S.fever > 0 ? 9 : 4)
    if (dark) {
      const glow = ctx.createRadialGradient(lx + sway, 48, 4, lx + sway, 48, 42)
      glow.addColorStop(0, 'rgba(255,176,70,0.4)')
      glow.addColorStop(1, 'rgba(255,176,70,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(lx + sway, 48, 42, 0, Math.PI * 2)
      ctx.fill()
    }
    const size = i % 2 ? .87 : 1
    ctx.save()
    ctx.translate(lx + sway, 48)
    ctx.scale(size, size)
    ctx.strokeStyle = dark ? '#7d6440' : '#a8834f'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-sway / size, (-lanternOffset - 48) / size)
    ctx.quadraticCurveTo(-sway * .5, -31, 0, -20)
    ctx.stroke()
    const paper = ctx.createLinearGradient(-16, 0, 16, 0)
    if (feverT > 0) {
      const hue = S.reducedMotion ? 32 : (S.tick * 3 + i * 90) % 360
      paper.addColorStop(0, `hsl(${hue},58%,39%)`)
      paper.addColorStop(.4, `hsl(${hue},77%,62%)`)
      paper.addColorStop(1, `hsl(${hue},62%,37%)`)
    } else {
      paper.addColorStop(0, dark ? '#a8422c' : '#a53a2e')
      paper.addColorStop(.39, dark ? '#f8a25d' : '#e77c55')
      paper.addColorStop(.68, '#d75039')
      paper.addColorStop(1, '#943126')
    }
    ctx.fillStyle = paper
    ctx.strokeStyle = 'rgba(107,52,32,.44)'
    ctx.lineWidth = .7
    ctx.beginPath()
    ctx.ellipse(0, 0, 15.5, 18, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    // Faint bamboo ribs follow the curved paper instead of a flat circle.
    ctx.strokeStyle = 'rgba(118,45,24,.25)'
    for (const bend of [-11,-5,5,11]) {
      ctx.beginPath()
      ctx.moveTo(0, -17)
      ctx.bezierCurveTo(bend, -10, bend, 10, 0, 17)
      ctx.stroke()
    }
    ctx.fillStyle = dark ? '#d9a45a' : '#bb7b38'
    roundRect(ctx, -6.5, -21, 13, 4.5, 1)
    ctx.fill()
    roundRect(ctx, -5.5, 16.4, 11, 4, 1)
    ctx.fill()
    ctx.strokeStyle = dark ? '#d4a55c' : '#a77743'
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(0, 20)
    ctx.quadraticCurveTo(sway * .35, 25, sway * .4, 29)
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

// A light ink wash below the clear playing space: distant rooflines
// and paving meet at a low horizon, leaving the toy and speed gauge legible.
// The lower market scene depends only on layout and its light/dark palette.
// Keep one transparent, device-pixel layer per live canvas; animated layers
// and the full background gradient continue to be drawn every frame.
const marketCache = new WeakMap()
function drawMarketDepth(ctx, S, W, H) {
  const { width, height } = ctx.canvas ?? {}
  if (typeof OffscreenCanvas !== 'function' || !width || !height) {
    drawMarketPaths(ctx, S, W, H)
    return
  }
  const dark = !!S.mod?.dark
  let entry = marketCache.get(ctx)
  if (!entry || entry.width !== width || entry.height !== height ||
      entry.W !== W || entry.H !== H || entry.dark !== dark) {
    const sy = height / H
    const top = Math.max(0, Math.floor((H * .68 - 110) * sy))
    entry = { width, height, W, H, dark, sheet: null, y: top / sy, h: (height - top) / sy }
    marketCache.set(ctx, entry)
    try {
      const sheet = new OffscreenCanvas(width, height - top)
      const paint = sheet.getContext('2d')
      if (paint) {
        paint.setTransform(width / W, 0, 0, sy, 0, -top)
        drawMarketPaths(paint, S, W, H)
        entry.sheet = sheet
      }
    } catch {
      // Unavailable or memory-constrained canvas: retain the vector path.
    }
  }
  if (entry.sheet) ctx.drawImage(entry.sheet, 0, entry.y, W, entry.h)
  else drawMarketPaths(ctx, S, W, H)
}
function drawMarketPaths(ctx, S, W, H) {
  const dark = !!S.mod?.dark
  const horizon = H * .68
  const left = W * .24, right = W * .76
  const ink = dark ? 'rgba(19,23,25,.22)' : 'rgba(104,105,75,.12)'
  ctx.save()
  ctx.fillStyle = ink
  ctx.beginPath()
  ctx.moveTo(0, horizon - 46)
  ctx.bezierCurveTo(left * .25, horizon - 100, left * .75, horizon - 88, left, horizon - 49)
  ctx.bezierCurveTo(W * .37, horizon - 84, W * .45, horizon - 49, W * .56, horizon - 44)
  ctx.bezierCurveTo(W * .72, horizon - 95, W * .85, horizon - 77, W, horizon - 40)
  ctx.lineTo(W, horizon + 10)
  ctx.lineTo(0, horizon + 10)
  ctx.closePath()
  ctx.fill()
  const wash = ctx.createLinearGradient(0, horizon - 2, 0, H)
  wash.addColorStop(0, 'rgba(86,68,39,0)')
  wash.addColorStop(.38, dark ? 'rgba(15,18,23,.1)' : 'rgba(154,115,61,.06)')
  wash.addColorStop(1, dark ? 'rgba(14,17,20,.35)' : 'rgba(112,80,45,.18)')
  ctx.fillStyle = wash
  ctx.fillRect(0, horizon - 2, W, H - horizon + 2)

  // Receding eaves on the sides. Their contrast is deliberately lower
  // than foreground game elements and no painted shape acts as a target.
  const house = (x, base, width, height) => {
    ctx.fillStyle = dark ? 'rgba(15,19,23,.26)' : 'rgba(119,101,65,.13)'
    ctx.fillRect(x + width * .12, base - height * .65, width * .76, height * .65)
    ctx.fillStyle = dark ? 'rgba(9,16,20,.37)' : 'rgba(86,85,59,.22)'
    ctx.beginPath()
    ctx.moveTo(x - width * .08, base - height * .63)
    ctx.quadraticCurveTo(x + width * .24, base - height * .72, x + width * .5, base - height)
    ctx.quadraticCurveTo(x + width * .76, base - height * .72, x + width * 1.08, base - height * .63)
    ctx.quadraticCurveTo(x + width * .73, base - height * .55, x + width * .5, base - height * .61)
    ctx.quadraticCurveTo(x + width * .25, base - height * .55, x - width * .08, base - height * .63)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = dark ? 'rgba(199,164,106,.18)' : 'rgba(92,74,45,.18)'
    ctx.lineWidth = .85
    ctx.beginPath()
    ctx.moveTo(x + width * .14, base - height * .6)
    ctx.lineTo(x + width * .86, base - height * .6)
    ctx.moveTo(x + width * .26, base - height * .57)
    ctx.lineTo(x + width * .26, base)
    ctx.moveTo(x + width * .74, base - height * .57)
    ctx.lineTo(x + width * .74, base)
    ctx.stroke()
    ctx.fillStyle = dark ? 'rgba(236,173,79,.2)' : 'rgba(104,78,47,.13)'
    ctx.fillRect(x + width * .39, base - height * .43, width * .22, height * .23)
  }
  const unit = Math.min(96, W * .15)
  house(left * .55 - unit * .55, horizon + 2, unit * .9, 61)
  house(right - unit * .12, horizon + 2, unit, 60)
  house(-unit * .28, horizon + 16, unit * 1.3, 91)
  house(W - unit * .82, horizon + 16, unit * 1.25, 85)

  // Sparse paving seams in perspective, strongest at the bottom.
  ctx.strokeStyle = dark ? 'rgba(160,151,126,.07)' : 'rgba(101,80,49,.10)'
  ctx.lineWidth = .8
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath()
    ctx.moveTo(W * .5 + i * W * .037, horizon + 24)
    ctx.lineTo(W * .5 + i * W * .22, H)
    ctx.stroke()
  }
  for (const p of [.12,.27,.49,.8]) {
    const y = horizon + (H - horizon) * p
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }
  ctx.restore()
}

function stepScenery(S, W, H) {
  const rand = (a, b) => visualRand(S, a, b)
  const p = S.mod?.particle
  if (!p) return
  if (!S.scenery) S.scenery = []

  if (rand(0, 1) < p.rate * 0.6) {
    const kind = p.kind
    if (kind === 'firefly') {
      S.scenery.push({ kind, x: rand(0, W), y: rand(70, 380), ph: rand(0, 6), vx: rand(-0.25, 0.25), life: rand(300, 500) })
    } else if (kind === 'rain') {
      S.scenery.push({ kind, x: rand(-20, W + 20), y: -10, vy: rand(9, 14), len: rand(14, 22), life: 90 })
    } else if (kind === 'fogpuff') {
      S.scenery.push({ kind, x: rand(0, W), y: rand(40, 300), r: rand(50, 100), vx: rand(-0.15, 0.15), a: rand(0.05, 0.12), life: 500 })
    } else if (kind === 'wave') {
      S.scenery.push({ kind, x: rand(-30, W + 30), y: rand(H * 0.65, H * 0.92), vx: rand(0.3, 0.8), amp: rand(4, 10), w: rand(50, 100), life: rand(200, 320) })
    } else if (kind === 'star') {
      S.scenery.push({ kind, x: rand(0, W), y: rand(20, 300), ph: rand(0, 6), life: rand(300, 500) })
    } else if (kind === 'spark') {
      S.scenery.push({ kind, x: rand(0, W), y: rand(0, 150), vx: rand(-1, 1), vy: rand(1, 3), life: rand(18, 32) })
    } else {
      S.scenery.push({
        kind,
        x: rand(-10, W + 10),
        y: -10,
        vy: rand(0.6, 1.6),
        vx: rand(-0.4, 0.4),
        rot: rand(0, 6),
        vr: rand(-0.05, 0.05),
        life: 260,
      })
    }
  }

  S.scenery.forEach((s) => {
    s.life--
    if (s.kind === 'rain') s.y += s.vy
    else if (s.kind === 'firefly' || s.kind === 'fogpuff' || s.kind === 'wave') s.x += s.vx
    else if (s.kind === 'spark') {
      s.x += s.vx
      s.y += s.vy
    } else if (s.kind !== 'star') {
      s.y += s.vy
      s.x += s.vx
      s.rot = (s.rot || 0) + (s.vr || 0)
    }
  })
  S.scenery = S.scenery.filter((s) => s.life > 0 && s.y < H + 30)

}

function drawScenery(ctx, S, W, H) {
  const p = S.mod?.particle
  if (!p) return
  const col = p.color || '255,255,255'
  S.scenery.forEach((s) => {
    if (s.kind === 'rain') {
      ctx.strokeStyle = `rgba(${col},0.5)`
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(s.x - 2, s.y + s.len)
      ctx.stroke()
    } else if (s.kind === 'firefly') {
      const a = 0.35 + 0.35 * Math.sin(S.tick * 0.09 + s.ph * 2)
      ctx.fillStyle = `rgba(${col},${Math.max(0.08, a)})`
      ctx.beginPath()
      ctx.arc(s.x, s.y + Math.sin(S.tick * 0.03 + s.ph) * 18, 2.2, 0, Math.PI * 2)
      ctx.fill()
    } else if (s.kind === 'fogpuff') {
      ctx.fillStyle = `rgba(${col},${s.a})`
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fill()
    } else if (s.kind === 'wave') {
      ctx.strokeStyle = `rgba(${col},0.4)`
      ctx.lineWidth = 1.6
      ctx.beginPath()
      for (let i = 0; i <= s.w; i += 6) {
        ctx.lineTo(s.x + i, s.y + Math.sin((i + S.tick * 2) * 0.15) * s.amp)
      }
      ctx.stroke()
    } else if (s.kind === 'star') {
      const a = 0.3 + 0.5 * Math.abs(Math.sin(S.tick * 0.06 + s.ph))
      ctx.fillStyle = `rgba(${col},${a})`
      ctx.beginPath()
      ctx.arc(s.x, s.y, 1.6, 0, Math.PI * 2)
      ctx.fill()
    } else if (s.kind === 'spark') {
      ctx.strokeStyle = `rgba(${col},${clamp(s.life / 24, 0, 1)})`
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(s.x - s.vx * 3, s.y - s.vy * 3)
      ctx.stroke()
    } else {
      ctx.save()
      ctx.translate(s.x, s.y)
      ctx.rotate(s.rot || 0)
      ctx.fillStyle = `rgba(${col},0.85)`
      if (s.kind === 'confetti') ctx.fillRect(-3, -2, 6, 4)
      else {
        ctx.beginPath()
        ctx.ellipse(0, 0, 3.4, 2.2, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
  })
}

function drawEventNPC(ctx, S) {
  const ev = S.event
  if (!ev) return

  if (ev.type === 'nap') {
    const x = ev.x
    const y = 150
    ctx.strokeStyle = '#8a6a3c'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y + 22, 20, 0.2, Math.PI - 0.2)
    ctx.stroke()
    ctx.fillStyle = '#6b6b6b'
    ctx.beginPath()
    ctx.arc(x, y, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#eee'
    ctx.fillRect(x - 8, y + 4, 16, 3)
    ctx.fillStyle = '#5b7fa6'
    roundRect(ctx, x - 12, y + 10, 24, 20, 4)
    ctx.fill()
    const noisy = S.speed > 0.1 && !S.pinched
    ctx.font = 'bold 16px sans-serif'
    ctx.textAlign = 'center'
    if (noisy) {
      ctx.fillStyle = '#d9463e'
      ctx.fillText('!', x, y - 22 - Math.sin(S.tick * 0.3) * 3)
      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.fillRect(x - 24, y - 44, 48, 6)
      ctx.fillStyle = '#d9463e'
      ctx.fillRect(x - 24, y - 44, 48 * (ev.warn / 60), 6)
    } else {
      ctx.fillStyle = '#5b7fa6'
      ctx.fillText('Zzz', x + 14, y - 18 - (S.tick % 60) * 0.2)
    }
    ctx.fillStyle = 'rgba(0,0,0,0.15)'
    ctx.fillRect(x - 24, y + 38, 48, 5)
    ctx.fillStyle = '#5aaa5a'
    ctx.fillRect(x - 24, y + 38, 48 * (ev.t / 240), 5)
  } else if (ev.type === 'duet') {
    const x = ev.x
    const y = 130
    ctx.fillStyle = '#8a6a3c'
    ctx.fillRect(x - 4, y + 10, 8, 40)
    ctx.fillStyle = '#5f8a4a'
    ctx.beginPath()
    ctx.arc(x, y, 26, 0, Math.PI * 2)
    ctx.arc(x - 18, y + 12, 18, 0, Math.PI * 2)
    ctx.arc(x + 18, y + 12, 18, 0, Math.PI * 2)
    ctx.fill()
    const pulse = ev.pulse > 0 ? 1 + ev.pulse * 0.02 : 1
    ctx.save()
    ctx.translate(x + 6, y - 2)
    ctx.scale(pulse, pulse)
    ctx.fillStyle = '#4a3a2a'
    ctx.beginPath()
    ctx.ellipse(0, 0, 8, 5, 0.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    if (ev.pulse > 12) {
      ctx.font = 'bold 15px sans-serif'
      ctx.fillStyle = '#7a5a2a'
      ctx.textAlign = 'center'
      ctx.fillText('哇~', x + 26, y - 12)
    }
    if (ev.stage === 'answer') {
      ctx.fillStyle = 'rgba(0,0,0,0.15)'
      ctx.fillRect(x - 26, y + 56, 52, 6)
      const progress = clamp(ev.good / DUET_TARGET_TICKS, 0, 1)
      ctx.fillStyle = progress === 1 ? '#5aaa5a' : '#f2b632'
      ctx.fillRect(x - 26, y + 56, 52 * progress, 6)
    }
  } else if (ev.type === 'gust') {
    const { cx, cy } = S.layout
    ctx.save()
    ctx.globalAlpha = 0.35 + (ev.active ? 0.25 : 0)
    ctx.strokeStyle = '#7a9ab8'
    ctx.lineWidth = 3
    for (let i = 0; i < 5; i++) {
      const y = cy - 80 + i * 36 + Math.sin(S.tick * 0.2 + i) * 8
      ctx.beginPath()
      ctx.moveTo(cx - 100, y)
      ctx.bezierCurveTo(cx - 40, y - 12, cx + 40, y + 12, cx + 100, y)
      ctx.stroke()
    }
    ctx.restore()
    ctx.font = '14px "PingFang SC", sans-serif'
    ctx.fillStyle = '#4a6a88'
    ctx.textAlign = 'center'
    ctx.fillText(ev.active ? '阵风！' : '风势渐弱', cx, cy - 150)
  } else if (ev.type === 'rosin') {
    ctx.fillStyle = ev.got ? '#f2b632' : 'rgba(242,182,50,0.9)'
    ctx.beginPath()
    ctx.arc(ev.x, ev.y, 10 + Math.sin(S.tick * 0.15) * 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff6'
    ctx.beginPath()
    ctx.arc(ev.x - 3, ev.y - 3, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = '12px "PingFang SC", sans-serif'
    ctx.fillStyle = '#8a6a2a'
    ctx.textAlign = 'center'
    ctx.fillText('松香', ev.x, ev.y + 24)
  } else if (ev.type === 'cat') {
    const { cy } = S.layout
    const x = ev.px
    const y = cy + 128
    const dirC = ev.fromLeft ? 1 : -1
    const bob = Math.sin(S.tick * 0.25) * (ev.stage === 'flee' ? 4 : 1.5)
    ctx.save()
    ctx.translate(x, y + bob)
    ctx.scale(dirC, 1)
    ctx.strokeStyle = '#4c4c56'
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-16, -2)
    ctx.quadraticCurveTo(-30, -8 - Math.sin(S.tick * 0.15) * 6, -26, -20)
    ctx.stroke()
    ctx.fillStyle = '#565660'
    ctx.beginPath()
    ctx.ellipse(-4, -6, 16, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(12, -14, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(6, -20)
    ctx.lineTo(8, -28)
    ctx.lineTo(12, -21)
    ctx.closePath()
    ctx.moveTo(14, -21)
    ctx.lineTo(18, -28)
    ctx.lineTo(19, -19)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#ffd76b'
    ctx.beginPath()
    ctx.ellipse(10, -14, 2.2, 3, 0, 0, Math.PI * 2)
    ctx.ellipse(16, -13, 2.2, 3, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#222'
    ctx.fillRect(9.4, -16.5, 1.4, 5)
    ctx.fillRect(15.4, -15.5, 1.4, 5)
    ctx.restore()
    const scaring = ev.stage === 'stalk' && isScaringCat(S)
    ctx.font = 'bold 15px sans-serif'
    ctx.textAlign = 'center'
    if (ev.stage === 'flee') ctx.fillText('逃', x - dirC * 18, y - 34)
    else if (scaring) ctx.fillText('！', x, y - 36 - Math.sin(S.tick * 0.4) * 2)
    if (ev.stage === 'stalk') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(x - 22, y + 16, 44, 5)
      ctx.fillStyle = '#f2a232'
      ctx.fillRect(x - 22, y + 16, 44 * clamp(ev.scare / 80, 0, 1), 5)
    }
  } else if (ev.type === 'golden') {
    const { w } = S.layout
    const p = 1 - ev.t / 100
    const gx = ev.fromLeft ? -20 + p * (w + 40) : w + 20 - p * (w + 40)
    const gy = 96 + Math.sin(p * Math.PI) * 46
    const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, ev.caught ? 30 : 20)
    glow.addColorStop(0, `rgba(255,224,120,${ev.caught ? 0.5 : 0.9})`)
    glow.addColorStop(1, 'rgba(255,224,120,0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(gx, gy, ev.caught ? 30 : 20, 0, Math.PI * 2)
    ctx.fill()
    if (!ev.caught) {
      ctx.save()
      ctx.translate(gx, gy)
      ctx.rotate(Math.sin(S.tick * 0.5) * 0.3)
      ctx.fillStyle = '#ffd76b'
      ctx.beginPath()
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fff3c4'
      ctx.beginPath()
      ctx.ellipse(-(ev.fromLeft ? 1 : -1) * 10, 0, 5, 2.4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    } else {
      ctx.font = 'bold 16px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#f2b632'
      ctx.fillText('金', gx, gy - 22)
    }
  }
}

function drawSpinGuide(ctx, S, reducedMotion, alpha = 1) {
  const { cx, cy, radius } = S.layout
  const r = radius * .80
  const a = reducedMotion ? -.55 : -Math.PI / 2 + S.tick * .048
  ctx.save()
  ctx.globalAlpha = alpha
  const dark = !!S.mod?.dark
  const arrow = dark ? '#e8dda7' : '#567f54'
  ctx.strokeStyle = dark ? 'rgba(232,221,167,.40)' : 'rgba(61,107,69,.32)'
  ctx.lineWidth = 2
  ctx.setLineDash([5, 7])
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.strokeStyle = arrow
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(cx, cy, r, a - 1.05, a)
  ctx.stroke()
  const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a)
  ctx.translate(x, y)
  ctx.rotate(a + Math.PI / 2)
  ctx.fillStyle = arrow
  ctx.beginPath()
  ctx.moveTo(5, 0)
  ctx.lineTo(-7, -6)
  ctx.lineTo(-7, 6)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawLeisureGauge(ctx, S, x, H) {
  const y = H - 118
  const dark = !!S.mod?.dark
  const scale = clamp(S.speed / .42, 0, 1)
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(80,55,20,.14)'
  ctx.beginPath()
  ctx.arc(x, y, 49, Math.PI, 0)
  ctx.stroke()
  ctx.strokeStyle = dark ? '#b4c99b' : '#58855a'
  ctx.beginPath()
  ctx.arc(x, y, 49, Math.PI, Math.PI * (1 + scale))
  ctx.stroke()
  // The voice level, not a score or target. No red/green pressure.
  ctx.font = '13px "PingFang SC", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = dark ? '#dccda4' : '#6b5836'
  const message = S.broken ? '线断了，重新系上就好'
    : S.pinched ? '掐线，静下来'
    : S.leisure?.echo > 0 ? '听，树梢在回应'
    : S.leisure?.armed ? '放慢一点，听听树梢'
    : isLeisureSinging(S) ? '听，竹知了在鸣叫'
    : '绕着竹棒慢慢甩'
  ctx.fillText(message, x, y + 25)
}

function drawLeisureEcho(ctx, S, W, H) {
  const life = S.leisure?.echo || 0
  if (!life) return
  const progress = 1 - life / 100
  const x = W * .76
  const y = Math.min(H * .28, 190)
  const opacity = Math.min(1, life / 25, progress * 10)
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = opacity * .8
  const dark = !!S.mod?.dark
  ctx.lineCap = 'round'
  ctx.strokeStyle = dark ? '#c1b788' : '#8b7e50'
  ctx.lineWidth = 1.7
  ctx.beginPath()
  ctx.moveTo(-18, 13)
  ctx.quadraticCurveTo(6, 3, 25, -17)
  ctx.stroke()
  ctx.fillStyle = dark ? '#9eaf79' : '#688956'
  for (const [lx, ly, rot] of [[-7,3,-.6],[7,-3,.55],[16,-10,-.75]]) {
    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.ellipse(0, -5, 3, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = dark ? '#d7c5a0' : '#806b44'
  ctx.beginPath()
  ctx.ellipse(4, -10, 7, 3.6, -.45, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = dark ? '#c1cfa2' : '#6f925d'
  ctx.globalAlpha = opacity * .55 * (1 - progress)
  for (let i = 0; i < 2; i++) {
    ctx.beginPath()
    ctx.arc(4, -10, 8 + progress * 26 + i * 9, -Math.PI * .9, -.16)
    ctx.stroke()
  }
  ctx.globalAlpha = opacity
  ctx.font = '12px "PingFang SC", sans-serif'
  ctx.fillStyle = dark ? '#dccda4' : '#6b5836'
  ctx.textAlign = 'center'
  ctx.fillText('树梢回声', 4, 32)
  ctx.restore()
}

// Keep the current event's objective next to the meter players are watching.
function eventGaugeHint(S) {
  const ev = S.event
  if (!ev) return null
  const greenGoal = S.pinched ? '松开掐线，回绿区' : '稳住绿区'
  switch (ev.type) {
    case 'nap':
      return isQuietForNap(S) ? '老爷爷打盹 · 保持安静' : '打盹中 · 放慢或按住掐线'
    case 'duet':
      return ev.stage === 'call' ? '野蝉起调 · 等轮到你' : `轮到你 · ${greenGoal}`
    case 'gust':
      return ev.active ? (S.pinched ? '阵风中 · 保持掐线' : '阵风来了 · 按住掐线') : null
    case 'rosin':
      return !ev.got ? `松香出现 · ${greenGoal}` : null
    case 'golden':
      return !ev.caught ? `金蝉飞过 · ${greenGoal}` : null
    case 'cat':
      if (ev.stage !== 'stalk') return null
      return S.pinched ? '松开掐线，甩进橙区' : '冲进橙区吓走野猫！'
    default:
      return null
  }
}

function speedGaugeMessage(S, flyFull, widen) {
  const challenge = S.mode === 'classic' || S.mode === 'endless'
  const tooFast = S.speed > breakThreshold(S)
  if (S.flight > 0 && (!challenge || (!tooFast && !S.broken))) return '飞天表演中——哇！'
  if (S.broken > 0) return '线断了，正在重新系线'
  if (challenge && tooFast) return '太快了，线要断！'
  if (challenge) {
    const hint = eventGaugeHint(S)
    if (hint) return hint
  }
  if (S.pinched) return '掐线中 · 蝉哑了'
  if (tooFast) return '太快了，线要断！'
  if (flyFull) return '满弦！点放飞'
  if (inZone(S)) return S.fever > 0 ? '狂欢 ×2 · 保持绿区' : '完美节奏！保持住'
  if (S.speed > S.zone.hi + widen) return '稍慢一点，回到绿区'
  return S.speed > .035 ? '再加快一点，进入绿区' : '绕竹棒画圈甩起来'
}

function drawSpeedGauge(ctx, S, W, H, CX) {
  const dark = !!S.mod?.dark
  const gx = CX
  const gy = H - 118
  const r = 78
  ctx.lineWidth = 14
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)'
  ctx.beginPath()
  ctx.arc(gx, gy, r, Math.PI, 0)
  ctx.stroke()
  const toA = (v) => Math.PI + clamp(v / 0.5, 0, 1) * Math.PI
  const widen = (S.fever > 0 ? 0.05 : 0) + (S.rosinBoost > 0 ? 0.04 : 0)
  ctx.strokeStyle = 'rgba(90,170,90,0.85)'
  ctx.beginPath()
  ctx.arc(gx, gy, r, toA(S.zone.lo - widen), toA(S.zone.hi + widen))
  ctx.stroke()
  if (S.mode === 'practice' && S.practice?.step === 2 && !S.practice.faster) {
    ctx.strokeStyle = 'rgba(222,151,56,.9)'
    ctx.beginPath()
    ctx.arc(gx, gy, r, toA(S.zone.hi + .035), toA(breakThreshold(S)))
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(217,70,62,0.7)'
  ctx.beginPath()
  ctx.arc(gx, gy, r, toA(breakThreshold(S)), toA(0.5))
  ctx.stroke()
  if (S.event?.type === 'cat' && S.event.stage === 'stalk') {
    ctx.strokeStyle = `rgba(242,150,50,${0.65 + 0.3 * Math.sin(S.tick * 0.25)})`
    ctx.beginPath()
    ctx.arc(gx, gy, r, toA(CAT_SCARE_LO), toA(breakThreshold(S)))
    ctx.stroke()
  }
  ctx.lineWidth = 8
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.09)'
  ctx.beginPath()
  ctx.arc(gx, gy, 56, Math.PI, 0)
  ctx.stroke()
  const flyFull = S.flyCharge >= 100
  ctx.strokeStyle = flyFull
    ? `rgba(255,190,60,${0.7 + 0.3 * Math.sin(S.tick * 0.3)})`
    : 'rgba(242,166,50,0.75)'
  ctx.beginPath()
  ctx.arc(gx, gy, 56, Math.PI, Math.PI + (clamp(S.flyCharge, 0, 100) / 100) * Math.PI)
  ctx.stroke()
  const na = toA(S.speed)
  ctx.strokeStyle = dark ? '#ece0c2' : '#333'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(gx, gy)
  ctx.lineTo(gx + Math.cos(na) * (r - 4), gy + Math.sin(na) * (r - 4))
  ctx.stroke()
  ctx.fillStyle = dark ? '#ece0c2' : '#333'
  ctx.beginPath()
  ctx.arc(gx, gy, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.font = '13px "PingFang SC", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = dark ? '#dccda4' : '#6b5836'
  const msg = speedGaugeMessage(S, flyFull, widen)
  ctx.fillText(msg, gx, gy + 26)
}

export function drawCicada(c, S, x, y, rot, alpha, opts = {}) {
  const scale = opts.scale ?? 1
  const pitch = opts.pitch ?? 1
  const depth = opts.depth ?? 0
  const near = (depth + 1) * .5

  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.scale(scale, scale * pitch)
  c.globalAlpha = alpha
  const flut = S.speed > .1 && !S.pinched && S.flight === 0 ? Math.sin(S.tick * 1.2) * .18 : 0

  // The two translucent bamboo-paper fins occupy different planes;
  // the far fin is foreshortened, its attachment hidden behind the tube.
  const wing = (side, front) => {
    c.save()
    c.rotate(side * (.34 + flut * side))
    c.scale(1, front ? 1 : .72 + near * .12)
    const wg = c.createLinearGradient(-2, 0, -46, side * 9)
    wg.addColorStop(0, front ? 'rgba(214,187,132,.83)' : 'rgba(190,169,124,.54)')
    wg.addColorStop(.48, front ? 'rgba(247,230,187,.78)' : 'rgba(235,218,174,.57)')
    wg.addColorStop(1, 'rgba(191,163,111,.25)')
    c.fillStyle = wg
    c.strokeStyle = 'rgba(122,94,55,.62)'
    c.lineWidth = .85
    c.beginPath()
    c.moveTo(-3, side * 2)
    c.bezierCurveTo(-17, side * 13, -42, side * 13, -48, side * 7)
    c.bezierCurveTo(-43, side * .5, -15, side * -.8, -3, side * 2)
    c.closePath()
    c.fill()
    c.stroke()
    c.strokeStyle = 'rgba(128,99,60,.36)'
    c.lineWidth = .65
    c.beginPath()
    c.moveTo(-5, side * 3)
    c.quadraticCurveTo(-25, side * 8, -45, side * 7)
    c.moveTo(-14, side * 5)
    c.quadraticCurveTo(-23, side * 11, -31, side * 10)
    c.moveTo(-20, side * 5)
    c.quadraticCurveTo(-26, side * 1, -34, side * 2)
    c.stroke()
    c.strokeStyle = 'rgba(255,246,209,.58)'
    c.beginPath()
    c.moveTo(-12, side * 1.5)
    c.quadraticCurveTo(-31, side * 1.8, -42, side * 5)
    c.stroke()
    c.restore()
  }
  wing(-1, false)
  wing(1, true)

  // Cylindrical bamboo skin, not a flat rectangular block.
  const bg = c.createLinearGradient(0, -10, 0, 10)
  bg.addColorStop(0, '#986d37')
  bg.addColorStop(.19, '#d7b475')
  bg.addColorStop(.36, '#f4e0a9')
  bg.addColorStop(.57, '#dfbd78')
  bg.addColorStop(.82, '#b38b49')
  bg.addColorStop(1, '#805c31')
  c.fillStyle = bg
  c.strokeStyle = '#8a6837'
  c.lineWidth = .85
  c.beginPath()
  c.moveTo(-15, -7.4)
  c.quadraticCurveTo(-14.5, -9, -10, -9)
  c.lineTo(10, -9)
  c.quadraticCurveTo(13, 0, 10, 9)
  c.lineTo(-10, 9)
  c.quadraticCurveTo(-14.5, 9, -15, 7.4)
  c.quadraticCurveTo(-18, 0, -15, -7.4)
  c.closePath()
  c.fill()
  c.stroke()

  c.save()
  c.globalAlpha *= .50
  c.lineWidth = .55
  for (const [y, x0, bend] of [[-6,-13,.25],[-3.7,-11,-.4],[-.8,-15,.35],[2,-12,.55],[5,-13,-.35],[6.8,-10,.5]]) {
    c.strokeStyle = y < 1 ? '#9c773f' : '#f3dca0'
    c.beginPath()
    c.moveTo(x0, y)
    c.quadraticCurveTo(-3, y + bend, 8, y)
    c.stroke()
  }
  c.restore()
  // A pale raised node-ring around the rear and a little binding where
  // the fins meet the bamboo. Both follow the rounded cross-section.
  c.strokeStyle = '#79592e'
  c.lineWidth = .85
  c.beginPath()
  c.ellipse(-12, 0, 2.7, 8.2, 0, -Math.PI / 2, Math.PI / 2)
  c.stroke()
  c.strokeStyle = '#e6c994'
  c.beginPath()
  c.ellipse(-11, -.1, 2.5, 7.9, 0, -Math.PI / 2, Math.PI / 2)
  c.stroke()
  c.strokeStyle = 'rgba(114,79,43,.7)'
  c.lineWidth = 1.1
  c.beginPath()
  c.ellipse(-4.5, 0, 2, 8.6, 0, -Math.PI / 2, Math.PI / 2)
  c.stroke()
  c.strokeStyle = 'rgba(245,225,174,.85)'
  c.lineWidth = .65
  c.beginPath()
  c.ellipse(-4.0, 0, 2, 8.6, 0, -Math.PI / 2, Math.PI / 2)
  c.stroke()

  // Carved red rim, visible end-grain and the hollow bamboo bore.
  const rimWidth = 3.3 + near * 1.5
  const mouth = c.createLinearGradient(8, -9, 14, 9)
  mouth.addColorStop(0, '#ec7960')
  mouth.addColorStop(.42, '#c34837')
  mouth.addColorStop(1, '#842f25')
  c.fillStyle = mouth
  roundRect(c, 8, -9, 5.8, 18, [0, 3.5, 3.5, 0])
  c.fill()
  c.fillStyle = '#e5b47c'
  c.strokeStyle = '#8c3f2a'
  c.lineWidth = .7
  c.beginPath()
  c.ellipse(13.4, 0, rimWidth, 8.7, 0, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  const bore = c.createRadialGradient(14.5, -1.7, .4, 13.4, 0, 7)
  bore.addColorStop(0, '#402724')
  bore.addColorStop(.63, '#67412d')
  bore.addColorStop(1, '#9b6e42')
  c.fillStyle = bore
  c.beginPath()
  c.ellipse(13.6, 0, rimWidth * .62, 6.5, 0, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = 'rgba(255,224,167,.62)'
  c.lineWidth = .7
  c.beginPath()
  c.ellipse(13.1, -.1, rimWidth * .86, 8, 0, Math.PI * 1.05, Math.PI * 1.87)
  c.stroke()

  // Hand-painted eyes, a familiar face on the folk toy.
  for (const [ex, ey, r] of [[8.6,-7.2,2.85],[8.6,7.2,2.85]]) {
    c.fillStyle = '#372920'
    c.beginPath()
    c.arc(ex, ey, r, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = 'rgba(255,248,222,.87)'
    c.beginPath()
    c.arc(ex - .65, ey - .75, .9, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

function drawCicadaShadow(ctx, x, y, scale, depth) {
  const near = (depth + 1) * .5
  ctx.save()
  ctx.translate(x + 4 * scale, y + 13 * scale + (1 - near) * 5)
  ctx.scale(1, .32 + near * .07)
  const radius = 29 * scale * (1.02 + (1 - near) * .12)
  const shadow = ctx.createRadialGradient(0, 0, radius * .15, 0, 0, radius)
  shadow.addColorStop(0, `rgba(52,37,20,${.17 + near * .16})`)
  shadow.addColorStop(.72, 'rgba(52,37,20,.09)')
  shadow.addColorStop(1, 'rgba(52,37,20,0)')
  ctx.fillStyle = shadow
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawToy(ctx, S) {
  const { cx: CX, cy: CY, radius: R } = S.layout
  ctx.save()
  ctx.translate(CX, CY)

  ctx.save()
  ctx.rotate(0.35)
  const hg = ctx.createLinearGradient(-4, 0, 5, 0)
  hg.addColorStop(0, '#a88855')
  hg.addColorStop(0.35, '#e8d4a8')
  hg.addColorStop(0.7, '#c8ab74')
  hg.addColorStop(1, '#8a6a3c')
  ctx.fillStyle = hg
  roundRect(ctx, -3.5, -12, 7, 78, 3)
  ctx.fill()
  ctx.strokeStyle = 'rgba(119,81,40,.38)'
  ctx.lineWidth = .55
  ctx.beginPath()
  ctx.moveTo(-1.8, 4)
  ctx.quadraticCurveTo(-2.2, 30, -1.5, 61)
  ctx.moveTo(.45, 7)
  ctx.quadraticCurveTo(.1, 31, .7, 58)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,231,167,.7)'
  ctx.beginPath()
  ctx.moveTo(-1.15, 20)
  ctx.lineTo(2.2, 20)
  ctx.stroke()
  ctx.fillStyle = 'rgba(60,40,15,0.25)'
  roundRect(ctx, 1.5, -10, 2.2, 74, 1)
  ctx.fill()
  const ros = ctx.createLinearGradient(-3, -12, 4, 6)
  ros.addColorStop(0, 'rgba(255,240,160,0.95)')
  ros.addColorStop(0.5, 'rgba(255,210,90,0.85)')
  ros.addColorStop(1, 'rgba(200,140,40,0.5)')
  ctx.fillStyle = ros
  roundRect(ctx, -3.5, -12, 7, 16, 3)
  ctx.fill()
  ctx.restore()

  const { depth, scale, pitch, rotation } = toyPose(S)

  if (S.broken > 0) {
    const t = 1 - S.broken / 70
    const ox = S.cicX
    const oy = S.cicY
    const fx = ox * (1 + t * 3)
    const fy = oy * (1 + t * 3) + t * t * 160
    drawCicadaShadow(ctx, fx, fy, scale * (1 - t * 0.3), depth)
    drawCicada(ctx, S, fx, fy, S.angle + t * 10, 1 - t * 0.4, {
      scale: scale * (1 - t * 0.15),
      pitch,
      depth,
    })
    const remaining = ropePoints(S).slice(0, 14).map((p, i) => ({
      ...p, y: p.y + t * (i / 13) ** 2 * 32,
    }))
    drawString(ctx, S, remaining, false)
  } else {
    const points = ropePoints(S)
    drawString(ctx, S, points, true)

    if (S.pinched) {
      ctx.fillStyle = '#f2d1a9'
      ctx.beginPath()
      ctx.arc(ropeBead(points, .18).x, ropeBead(points, .18).y - 4, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(ropeBead(points, .18).x + 6, ropeBead(points, .18).y + 2, 6, 0, Math.PI * 2)
      ctx.fill()
    }

    drawCicadaShadow(ctx, S.cicX, S.cicY, scale, depth)

    if (S.shield) {
      ctx.strokeStyle = 'rgba(91,127,166,0.55)'
      ctx.lineWidth = 3 * scale
      ctx.beginPath()
      ctx.arc(S.cicX, S.cicY, 28 * scale, 0, Math.PI * 2)
      ctx.stroke()
    }

    drawCicada(ctx, S, S.cicX, S.cicY, rotation, 1, {
      scale,
      pitch,
      depth,
    })
    // A tiny tied loop on the real edge of the wooden whistle.
    const { tie } = toyPose(S)
    ctx.fillStyle = '#b49a71'
    ctx.strokeStyle = '#856443'
    ctx.lineWidth = .6
    ctx.beginPath()
    ctx.ellipse(tie.x, tie.y, 2.2 * scale, 1.4 * scale, rotation, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

function drawString(ctx, S, points, beads) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const tension = clamp(S.tension, 0, 1)
  const path = (offsetX = 0, offsetY = 0) => {
    ctx.beginPath()
    points.forEach((p, i) => i ? ctx.lineTo(p.x + offsetX, p.y + offsetY) : ctx.moveTo(p.x + offsetX, p.y + offsetY))
  }
  // Soft contact shadow, then a single matte cotton strand.
  ctx.strokeStyle = 'rgba(82,55,26,.14)'
  ctx.lineWidth = 2.4
  path(.8, 1.2)
  ctx.stroke()
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const depth = (a.z + b.z) / 2
    const near = (depth + 1) / 2
    ctx.strokeStyle = `rgba(${Math.round(137 + tension * 51)},${Math.round(110 - tension * 24)},${Math.round(75 - tension * 24)},${.77 + near * .19})`
    ctx.lineWidth = 1.15 + near * .7 + tension * .24
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(255,241,198,.32)'
  ctx.lineWidth = .55
  path(-.22, -.27)
  ctx.stroke()
  if (beads) {
    // The bead centres sit on the same path (not a separate sag formula).
    ;[.31, .46].forEach((u, i) => {
      const p = ropeBead(points, u)
      const radius = (4.3 - i * .6) * (1 + p.z * .12)
      const g = ctx.createRadialGradient(p.x - radius * .37, p.y - radius * .45, radius * .08, p.x, p.y, radius)
      g.addColorStop(0, '#ffb9a4')
      g.addColorStop(.33, '#eb6958')
      g.addColorStop(.72, '#b93e35')
      g.addColorStop(1, '#772f28')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  ctx.restore()
}

function flightPosition(S) {
  const { cx: CX, cy: CY } = S.layout
  const p = 1 - S.flight / 170
  const arc = 4 * p * (1 - p)
  return { p, fx: CX + Math.sin(p * 14) * 70 * (1 - p * 0.75), fy: CY + 30 - arc * 300 }
}

function drawFlight(ctx, S) {
  const { p, fx, fy } = flightPosition(S)
  const rot = Math.sin(p * 14) * 0.6 - 0.2 + (p - 0.5) * 0.5
  S.trail.forEach((t) => {
    ctx.globalAlpha = clamp(t.life / 26, 0, 1) * 0.8
    ctx.fillStyle = '#ffd966'
    ctx.beginPath()
    ctx.arc(t.x, t.y, 2 + (26 - t.life) * 0.08, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.globalAlpha = 1
  if (fy > -40) {
    drawCicada(ctx, S, fx, fy, rot, 1, { scale: 1.05, pitch: 1, depth: 0.4 })
  }
  if (p < 0.25) {
    ctx.globalAlpha = Math.max(0, 1 - p * 4)
    ctx.font = 'bold 22px "ZCOOL XiaoWei", "PingFang SC", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#d9463e'
    ctx.fillText('嘎哇——！', fx, fy - 26)
    ctx.globalAlpha = 1
  }
}

function drawCrowd(ctx, S, W, H) {
  const dark = !!S.mod?.dark
  const gy = H - 42
  const apron = ctx.createLinearGradient(0, gy - 14, 0, H)
  apron.addColorStop(0, dark ? '#4e4234' : '#d9c49a')
  apron.addColorStop(1, dark ? '#393126' : '#cbb180')
  ctx.fillStyle = apron
  ctx.fillRect(0, gy - 14, W, 60)
  // Distant heads form a second row, quieter than the interactive crowd.
  ctx.fillStyle = dark ? 'rgba(156,135,95,.26)' : 'rgba(126,108,71,.24)'
  for (let i = 0; i < 10; i++) {
    const x = 12 + (W - 24) * i / 9
    const y = gy - 21 - (i % 3) * 2
    ctx.beginPath()
    ctx.arc(x, y, 5.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(x, y + 7, 9, 6, 0, Math.PI, 0)
    ctx.fill()
  }
  S.crowdFaces.forEach((f) => {
    const jy = gy - f.jump
    const idx = Math.floor(f.x / 51) % 4
    ctx.fillStyle = ['#c46a4f', '#5b7fa6', '#7a9a5b', '#a67ab0'][idx]
    ctx.beginPath()
    ctx.arc(f.x, jy, 13, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#f2d1a9'
    ctx.beginPath()
    ctx.arc(f.x, jy - 18, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = ['#493b30','#605144','#4c4438','#635248'][idx]
    ctx.beginPath()
    ctx.ellipse(f.x, jy - 21, 8.8, 6, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(247,224,178,.68)'
    ctx.lineWidth = .9
    ctx.beginPath()
    ctx.moveTo(f.x - 4, jy - 9)
    ctx.lineTo(f.x, jy - 4)
    ctx.lineTo(f.x + 4, jy - 9)
    ctx.stroke()
    if (f.wa > 0) {
      ctx.fillStyle = '#7a3030'
      ctx.beginPath()
      ctx.ellipse(f.x, jy - 15, 3, 4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.font = 'bold 13px sans-serif'
      ctx.fillStyle = `rgba(200,80,60,${clamp(f.wa / 30, 0, 1)})`
      ctx.fillText('哇', f.x + 10, jy - 30 - (30 - f.wa) * 0.8)
    } else {
      ctx.fillStyle = '#7a3030'
      ctx.fillRect(f.x - 2, jy - 15, 4, 1.5)
    }
  })
  ctx.fillStyle = 'rgba(0,0,0,0.15)'
  ctx.fillRect(20, gy + 22, W - 40, 10)
  const grd = ctx.createLinearGradient(20, 0, W - 20, 0)
  grd.addColorStop(0, '#f2b632')
  grd.addColorStop(1, '#d9463e')
  ctx.fillStyle = grd
  ctx.fillRect(20, gy + 22, (S.crowd / 100) * (W - 40), 10)
  ctx.font = '12px "PingFang SC", sans-serif'
  ctx.fillStyle = dark ? '#dccda4' : '#6b5836'
  ctx.textAlign = 'left'
  ctx.fillText(S.fever > 0 ? `狂欢 ${Math.ceil(S.fever / 60)}s` : '观众欢呼度', 20, gy + 18)
}

function roundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    return
  }
  const radii = Array.isArray(r) ? r : [r, r, r, r]
  const [tl, tr, br, bl] = radii
  ctx.beginPath()
  ctx.moveTo(x + tl, y)
  ctx.lineTo(x + w - tr, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr)
  ctx.lineTo(x + w, y + h - br)
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h)
  ctx.lineTo(x + bl, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl)
  ctx.lineTo(x, y + tl)
  ctx.quadraticCurveTo(x, y, x + tl, y)
  ctx.closePath()
}
