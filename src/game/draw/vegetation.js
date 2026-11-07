import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { glint } from './waterDrops.js'

const tau = Math.PI * 2

// 絮团从枝头散开，芦花随上升气流抬高，柳絮绕过河湾逐渐沉降。
export function driftTufts(c, t, breeze, phase, reed, alpha) {
  const progress = (t / (reed ? 6 : 9) + phase) % 1
  const drift = progress * (reed ? 287 : 403)
  const sway = Math.sin(t * 1.8 + phase * 24) * 16 + 42 * breeze
  const dx = drift + sway * progress
  const dy = reed ? -progress * 212 : -Math.sin(Math.PI * progress) * 82 + 84 * progress
  c.save()
  c.translate(dx, dy + sway * .5 * progress)
  c.globalAlpha *= alpha * ease(progress * 11) * ease(5 * (1 - progress))
  c.rotate(phase * 28 + t * 1.3)
  c.strokeStyle = reed ? '#fff6c7e6' : '#ffffffea'
  c.lineWidth = reed ? 1.65 : 1.15
  c.beginPath()
  for (let i = -2; i <= 2; i++) {
    c.moveTo(0, 2)
    c.quadraticCurveTo(2 * i, -2, 3.6 * i, i * i - (reed ? 9 : 6))
  }
  c.stroke()
  c.fillStyle = reed ? '#f2bf69' : '#ffffed'
  c.beginPath()
  c.ellipse(0, 3, 1.75, 3, 0, 0, tau)
  c.fill()
  c.restore()
}

function petalEddy(c, { w, h, shore, darkness }, t) {
  const size = Math.min(w * .11, 175)
  c.translate(w * .72, shore + (h - shore) * .32)
  const pink = mixColor('#ffabac', '#ee94ab', darkness)
  const ivory = mixColor('#fff8e9', '#f4d7ef', darkness)
  for (let i = 0; i < 41; i++) {
    const u = (i * .618 + t * .045) % 1
    const phase = 3.9 * Math.PI * u + .23 * Math.cos(i * 83) + t * .22
    const radius = size * (.19 + u * .85 + .21 * Math.sin(i * 26))
    const x = Math.cos(phase) * radius + 2 * Math.sin(t * 1.8 + i)
    const y = Math.sin(phase) * radius * .25 + 3 * Math.cos(1.6 * t + i)
    c.save()
    c.translate(x, y)
    c.globalAlpha *= ease(8 * u) * ease((1 - u) * 7)
    c.scale(.85 + i % 4 * .125, .44)
    c.rotate(t + i)
    c.fillStyle = i % 3 ? pink : ivory
    c.strokeStyle = '#bd456988'
    c.lineWidth = 1.25
    c.beginPath()
    c.moveTo(-7, 0)
    c.bezierCurveTo(-4, -6, 8, -5, 5.5, 0)
    c.bezierCurveTo(8, 4, -3, 6, -7, 0)
    c.fill()
    c.stroke()
    c.restore()
  }
}

function shoreIce(c, { w, h, shore, darkness }, t) {
  const edge = mixColor('#f9ffff', '#afddff', darkness)
  const blue = mixColor('#a3d3ee', '#31699f', darkness)
  const width = w * .29
  for (const side of [1, -1]) {
    c.save()
    c.translate(side === 1 ? 0 : w, shore)
    c.scale(side, 1)
    const depth = (h - shore) * (side === 1 ? .47 : .38)
    const shade = c.createLinearGradient(0, 0, width, depth * .5)
    shade.addColorStop(0, edge + 'ed')
    shade.addColorStop(1, blue + 'a6')
    c.fillStyle = shade
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(width, 0)
    for (let i = 1; i <= 34; i++) {
      const u = i / 34
      const x = width * (1 - u) * (1 + .12 * Math.sin(i * 31 + side))
      const y = depth * (u + .048 * Math.sin(i * 7.4))
      c.lineTo(x, y)
    }
    c.closePath()
    c.fill()
    c.strokeStyle = edge
    c.lineWidth = 2
    c.stroke()
    c.clip()
    for (let i = 1; i < 14; i++) {
      const x = width * (i * .41 % 1)
      const y = depth * (i * .74 % 1)
      c.beginPath()
      c.moveTo(x - 34, y - 12)
      c.lineTo(x, y)
      c.lineTo(x + 58, y - 7)
      c.moveTo(x, y)
      c.lineTo(x + 22, y + 15)
      c.strokeStyle = edge + 'ad'
      c.lineWidth = 1.2
      c.stroke()
      glint(c, x, y, 7, Math.max(0, Math.cos(t * 1.9 + i)) ** 18)
    }
    c.restore()
  }
}

const riverFeatures = { shoreIce, petalEddy }

export function drawWaterFeatures(c, scene, t) {
  const draw = riverFeatures[scene.waterside]
  if (!draw) return
  c.save()
  c.globalAlpha *= scene.detailAlpha ?? 1
  draw(c, scene, t)
  c.restore()
}
