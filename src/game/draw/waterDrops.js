import { ease } from '../environment/time.js'

const tau = Math.PI * 2

export function glint(c, x, y, radius, light) {
  if (light <= .02) return
  c.save()
  c.globalAlpha *= light
  c.fillStyle = '#fffde6'
  c.beginPath()
  c.moveTo(x, y - radius)
  c.quadraticCurveTo(x, y, x + radius * .75, y)
  c.quadraticCurveTo(x, y, x, y + radius)
  c.quadraticCurveTo(x, y, x - radius * .75, y)
  c.quadraticCurveTo(x, y, x, y - radius)
  c.fill()
  c.restore()
}

export function bead(c, x, y, radius, pulse) {
  if (radius < .4) return
  c.beginPath()
  c.arc(x, y, radius, 0, tau)
  c.fillStyle = '#9fe8ffe0'
  c.fill()
  c.lineWidth = Math.max(.72, .15 * radius)
  c.strokeStyle = '#ecffff'
  c.stroke()
  c.beginPath()
  c.arc(x, y + radius * .11, radius * .76, 0, Math.PI)
  c.fillStyle = '#236889a0'
  c.fill()
  c.beginPath()
  c.arc(x - radius * .32, y - radius * .33, radius * .31, 0, tau)
  c.fillStyle = '#ffffff'
  c.fill()
  glint(c, x - radius * .32, y - radius * .33, radius * 2.25, Math.max(0, pulse) ** 12)
}

// 一颗露珠在荷心与小水珠汇合，重量压低左缘。离开叶沿后按抛物线落水。
export function wetPad(c, pad, x, y, r, tilt, colors, t, alpha) {
  const age = (t + 1.35) % 5.4
  const release = age - 3.3
  const slide = ease((age - 1.55) / 1.75)
  const load = release < 0 ? ease(age / 2) * (.36 + slide * .64)
    : Math.exp(-5 * release) * Math.cos(17 * release)
  const angle = tilt - .22 * load * alpha
  const pressed = y + 6 * load * alpha
  pad(c, x, pressed, r, angle, colors)
  c.save()
  c.globalAlpha *= alpha
  if (release <= 0) {
    c.translate(x, pressed)
    c.rotate(angle)
    const u = (.21 * (1 - ease(age)) - slide) * r
    const size = 9 * ease(age / 1.4)
    bead(c, u, -size * .72, size, Math.cos(6 * age))
    if (age < 1.1) bead(c, (-.42 + ease(age / 1.1) * .42) * r, -2, size * .6, 0)
  } else {
    const end = x - r - 12
    const impact = release - .3
    const level = y + 57
    if (impact < 0) {
      const v = release / .3
      bead(c, end + 13 * (1 - v), level - 45 * (1 - v * v), 8, .7)
    } else if (impact < 1.3) {
      const width = 5 + impact * 38
      c.globalAlpha *= 1 - impact / 1.3
      c.strokeStyle = '#dcffff'
      c.lineWidth = 1.5
      c.beginPath()
      c.ellipse(end, level, width, width * .23, 0, 0, tau)
      c.stroke()
      if (impact < .32) {
        const v = impact / .32
        for (const side of [-1, 1]) bead(c, end + side * v * 16, level - 59 * v * (1 - v), 3 - v, .7)
      }
    }
  }
  c.restore()
}

// 房屋烘在缓存层，檐口锚点随同屋顶生成，流动的水另外绘制。
export function drawEaves(c, scene, t) {
  const { eaves, waterside, detailAlpha = 1, darkness } = scene
  const ice = waterside === 'icicles'
  const rain = scene.rain ?? 0
  const rainDrip = scene.titleScreen && !ice && (rain > .15 || scene.afterRain)
    ? Math.min(1, Math.max(rain * 1.15, scene.afterRain ? .58 : 0)) : 0
  if (!eaves?.length || !(ice || waterside === 'eaveDrips' || rainDrip > 0)) return
  const baseAlpha = ice || waterside === 'eaveDrips' ? Math.max(detailAlpha, rainDrip) : rainDrip
  const extraDrip = !ice && rain > .3 ? ease((rain - .3) / .35) : 0
  const step = ice ? 1 : extraDrip > .02 ? 2 : 4
  c.save()
  c.globalAlpha *= baseAlpha
  c.lineCap = 'round'
  for (const { x, y, size } of eaves) {
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    for (let j = -8; j <= 8; j += step) {
      const u = j * 5.4, v = 4 - 12 * (j / 10) ** 4
      const offset = j * 7.83 + x * .08
      const d = ice ? 11 + Math.sin(offset) * 7 + 6 * Math.cos(offset * .43) : 0
      if (ice) {
        c.beginPath()
        c.moveTo(u - 2.6, v)
        c.lineTo(u - 1.2, v + d * .67)
        c.lineTo(u, v + d)
        c.lineTo(u + 2.7, v)
        c.fillStyle = '#91cff5ce'
        c.fill()
        c.strokeStyle = '#e8ffff'
        c.lineWidth = .94
        c.stroke()
        glint(c, u, v + d * .65, 6.3, (1 - darkness) * Math.max(0, Math.cos(2 * t + offset)) ** 30)
        if (j % 4 !== 0) continue
      }
      const dropAlpha = !ice && j % 4 !== 0 ? extraDrip : 1
      const cycle = (t / (ice ? 3.9 : 1.95) + 100 + offset) % 1
      c.save()
      c.globalAlpha *= dropAlpha
      if (cycle < .76) {
        bead(c, u, v + d + 1, cycle * 2.65, 0)
      } else {
        const q = (cycle - .76) / .24
        const bottom = v + d + (63 - v - d) * q * q
        c.beginPath()
        c.moveTo(u, bottom - 7 * q)
        c.lineTo(u, bottom)
        c.lineWidth = 2
        c.strokeStyle = '#d8f6ffdb'
        c.stroke()
      }
      c.restore()
    }
    c.restore()
  }
  c.restore()
}
