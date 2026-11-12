// 月面受光面积同时控制明暗交界线、月晕和水中反光。
export const moonLight = { new: 0, crescent: .18, half: .5, gibbous: .76, full: 1 }

export function moonFace(ctx, scene) {
  const phase = scene.moonPhase ?? 'full'
  if (phase === 'full') {
    ctx.arc(0, 0, 1, 0, Math.PI * 2)
    return
  }
  const bend = 1 - 2 * moonLight[phase]
  ctx.save()
  if (scene.waning ?? scene.hour < 6) ctx.scale(-1, 1)
  ctx.rotate(.28)
  ctx.arc(0, 0, 1, -Math.PI / 2, Math.PI / 2)
  if (bend) ctx.ellipse(0, 0, Math.abs(bend), 1, 0, Math.PI / 2, -Math.PI / 2, bend > 0)
  ctx.closePath()
  ctx.restore()
}

function moonHalo(ctx, { sun, w, h }, t) {
  const r = Math.min(w, h) * .18
  const halo = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, r)
  halo.addColorStop(0, '#e2f4ff90')
  halo.addColorStop(.56, '#a4d1ff10')
  halo.addColorStop(.68, '#eeb88946')
  halo.addColorStop(.73, '#f1f7eb9c')
  halo.addColorStop(.79, '#abd5ff68')
  halo.addColorStop(1, '#9bcfff00')
  ctx.globalAlpha *= sun.visibility * sun.light * (.84 + .16 * Math.sin(t * .47))
  ctx.fillStyle = halo
  ctx.fillRect(sun.x - r, sun.y - r, 2 * r, 2 * r)
}

// 各条轨迹反向延伸到同一辐射点。尾迹随流星飞行拉长，燃尽时渐隐。
function meteors(ctx, { w, shore, skyEvent }, t) {
  const shower = skyEvent === 'meteorShower'
  const cycle = shower ? 8 : 13
  const size = Math.min(shore, w)
  for (const delay of shower ? [0, .38, .9, 2.1, 2.38, 4.65, 6.1] : [0]) {
    const elapsed = t - delay - .55
    const pass = Math.floor(elapsed / cycle)
    const seed = Math.sin(pass * 73 + delay * 52 + .7)
    const p = (elapsed - pass * cycle) / (.92 + seed * .24)
    if (p >= 1) continue
    const angle = 2.59 + seed * .29
    const travel = size * (.15 + .23 * Math.cos(delay * 11 + pass) ** 2 + p * .44)
    const x = .84 * w + Math.cos(angle) * travel
    const y = .08 * shore + Math.sin(angle) * travel
    const trail = Math.min(.39, p) * size * .44
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.globalAlpha *= Math.sin(Math.PI * p) ** .7
    const fire = ctx.createLinearGradient(-trail, 0, 0, 0)
    fire.addColorStop(0, '#80c5ff00')
    fire.addColorStop(.74, '#a8daffaa')
    fire.addColorStop(1, '#fff6dc')
    ctx.fillStyle = fire
    ctx.beginPath()
    ctx.moveTo(-trail, 0)
    ctx.lineTo(0, -1.8)
    ctx.lineTo(0, 1.8)
    ctx.fill()
    const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, 12)
    flare.addColorStop(0, '#fffff3')
    flare.addColorStop(.26, '#fff5bbda')
    flare.addColorStop(1, '#82defe00')
    ctx.fillStyle = flare
    ctx.fillRect(-12, -12, 24, 24)
    ctx.restore()
  }
}

const skyEvents = { moonHalo, meteor: meteors, meteorShower: meteors }

export function drawAstronomy(ctx, scene, t) {
  const paint = skyEvents[scene.skyEvent]
  if (!paint || !scene.sun.night) return
  ctx.save()
  ctx.globalAlpha *= scene.detailAlpha ?? 1
  paint(ctx, scene, t)
  ctx.restore()
}
