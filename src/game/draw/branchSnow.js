import { ease } from '../environment/time.js'
import { glint } from './waterDrops.js'

// 一根竹枝的周期包含积雪、滑落与阻尼回弹。左右岸错峰，避免成排抖动。
export function snowLoad(t, index, { side, shedding, sunlit }) {
  if (!shedding || (index !== 1 && index !== 2)) return null
  const period = sunlit ? 16 : 10
  const elapsed = (t + (index - 1) * period * .5 + (side < 0 ? period * .25 : 0) + period * .92) % period
  const weight = ease((elapsed - 1.3) / (period - 1.3))
  const rebound = Math.exp(-4.4 * elapsed) * Math.cos(15 * elapsed)
  const lift = (weight + rebound) * (sunlit ? 10 : 24) * shedding
  return { elapsed, weight, lift }
}

// 雪团在枝梢脱落后自由下坠，小片粉雪飘得较慢，把横向动量逐渐交给风。
export function snowFall(c, reach, rise, bend, load, { snow, shedding, sunlit }, breeze) {
  if (load.elapsed > 1.85) return
  c.save()
  c.fillStyle = snow
  c.globalAlpha *= shedding
  const start = rise - load.lift + (sunlit ? 10 : 24) * shedding
  for (let i = 0; i < 25; i++) {
    const age = load.elapsed - (i % 6) * .016
    if (age < 0) continue
    const p = i * 5.2
    const clump = !sunlit && i % 5 === 0
    const u = .61 + .39 * (i * .618 % 1)
    const x = reach * u + age * (Math.sin(p * 3) * 66 + breeze * (clump ? 22 : 94))
    const y = u * start + 2 * u * (1 - u) * bend
      + (clump ? 488 : 195 + 68 * Math.cos(p)) * age * age + Math.sin(p) * 42 * age
    const size = (clump ? 8 : 2.8) + 1.4 * Math.cos(p)
    c.save()
    c.globalAlpha *= ease(1.85 - age)
    c.beginPath()
    c.ellipse(x, y, size * 1.35, size * .78, age * 5 + p, 0, Math.PI * 2)
    c.fill()
    if (sunlit) glint(c, x, y, 8, Math.max(0, Math.sin(p + age * 6)) ** 6)
    c.restore()
  }
  c.restore()
}

// 细冰晶沿枝的迎风面附着，和枝梢共用局部坐标。
export function frostTwig(c, length, { rime, snow }) {
  c.save()
  c.globalAlpha *= rime
  c.lineWidth = 2.4
  c.strokeStyle = snow
  c.beginPath()
  c.moveTo(0, -2)
  c.quadraticCurveTo(length * .38, -9, length, -2)
  for (let j = 1; j <= 8; j++) {
    const u = j / 8
    const x = length * u
    const y = -14 * u * (1 - u) - 1
    const tip = y - 3 - 2 * Math.cos(j * 4)
    c.moveTo(x - 1, y)
    c.lineTo(x + 3, tip)
    c.lineTo(x + 7, tip - 2)
    c.moveTo(x + 3, tip)
    c.lineTo(x + 2, tip - 3)
  }
  c.stroke()
  c.restore()
}
