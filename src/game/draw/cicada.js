import { roundRect } from './paths.js'
import { paintKeepsake } from './keepsake.js'

// Keep a vector fallback for offline cache misses and decoding errors.
const mascot = typeof Image === 'function' ? new Image() : null
if (mascot) mascot.src = new URL('../../assets/cicada.webp', import.meta.url).href

// 对局复用一张贴图，转动、放飞和缩放时不重新描画修补处。
let texture, paintedAge
function keepsake(years) {
  if (!years) return mascot
  if (texture && years === paintedAge) return texture
  if (!texture) {
    texture = document.createElement('canvas')
    texture.width = mascot.naturalWidth
    texture.height = mascot.naturalHeight
  }
  const ctx = texture.getContext('2d')
  if (!ctx) return mascot
  ctx.clearRect(0, 0, texture.width, texture.height)
  paintKeepsake(ctx, mascot, years)
  paintedAge = years
  return texture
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
  if (mascot?.complete && mascot.naturalWidth) {
    c.shadowColor = S.pinched ? '#abd5f0' : '#ffad48'
    c.shadowBlur = (S.fever || S.flight ? 16 : 8) * scale
    c.drawImage(keepsake(S.inheritance?.years), -32, -64 / 3, 64, 128 / 3)
    c.restore()
    return
  }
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

  // 竹筒下方的红色装饰结。
  c.translate(4, 13)
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(-1, -4.5)
  c.quadraticCurveTo(-1.6, -2, 0, 0)
  c.quadraticCurveTo(1.6, -2, 1, -4.5)
  for (const side of [-1, 1]) {
    c.moveTo(0, -3.8)
    c.bezierCurveTo(5 * side, -9, 6 * side, -1, 0, -3.8)
  }
  c.strokeStyle = '#782712'
  c.lineWidth = 1.75
  c.stroke()
  c.strokeStyle = '#ed5030'
  c.lineWidth = .98
  c.stroke()
  c.fillStyle = '#ffb956'
  c.beginPath()
  c.arc(0, -3.8, .83, 0, Math.PI * 2)
  c.fill()
  c.restore()
}
