import { clamp, visualRand } from '../utils.js'

export function drawBackground(ctx, S, W, H, illustrated) {
  // 水乡画布已有实时天光和月亮，前景只叠加狂欢反馈。
  if (illustrated && !S.fever) return
  const bg = S.mod?.bg
  const g = ctx.createLinearGradient(0, 0, 0, H)

  if (S.fever > 0) {
    g.addColorStop(0, S.reducedMotion ? '#f8d7a7' : `hsl(${(S.tick * 2) % 360}, 45%, 82%)`)
    g.addColorStop(1, '#e8d2a0')
  } else if (bg) {
    g.addColorStop(0, bg.top)
    g.addColorStop(1, bg.bottom)
  } else {
    g.addColorStop(0, '#f3e4c4')
    g.addColorStop(0.55, '#e8d2a0')
    g.addColorStop(1, '#d4c08a')
  }
  ctx.save()
  if (illustrated) {
    // 狂欢时保留远处村落和水面。
    ctx.globalAlpha = .17
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
  if (illustrated) return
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
    halo.addColorStop(0, 'rgba(157,206,255,0.35)')
    halo.addColorStop(1, 'rgba(157,206,255,0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(mx, my, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e1f1ff'
    ctx.beginPath()
    ctx.arc(mx, my, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(73,124,175,0.28)'
    ctx.beginPath()
    ctx.arc(mx - 7, my - 5, 4, 0, Math.PI * 2)
    ctx.arc(mx + 6, my + 7, 3, 0, Math.PI * 2)
    ctx.fill()
  }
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

export function stepScenery(S, W, H) {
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
    else if (s.kind === 'firefly' || s.kind === 'fogpuff') s.x += s.vx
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

export function drawScenery(ctx, S, illustrated) {
  const p = S.mod?.particle
  if (!p) return
  // 雨、雾、萤火和落叶由水乡层随时节绘制，旧粒子只在画布不可用时兜底。
  if (illustrated && p.kind !== 'confetti' && !(p.kind === 'spark' && S.environment.rain > .5)) return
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
