import { mixColor } from './color.js'
import { line, oval } from './ink.js'

// 桥洞外缘半径 46，水线在 0。补石靠内侧，旧墙上方的石缝跟着桥面收窄。
export function drawBridgeStone(c, { night, snow, stones, season = 'summer' }) {
  const shadow = night ? '#15233a' : '#575545'
  const rock = night ? '#50637a' : '#b3a48d'
  const pale = night ? '#9ca6aa' : '#fff0cb'
  const patch = night ? '#738293' : '#dfcfad'
  const moss = night ? '#203b43' : '#445d39'
  const tips = night ? '#527368' : snow ? '#96a486' : '#91a859'
  const grass = season === 'spring' ? (night ? '#3d6b52' : '#7fb957')
    : season === 'autumn' ? (night ? '#6a583b' : '#c69948')
      : season === 'winter' ? (snow ? '#d8e8f5' : (night ? '#5a6e82' : '#9a9f94'))
        : (night ? '#274d44' : '#4d8d50')
  c.save()
  c.lineJoin = 'round'
  for (const [index, { fresh, moss: growth, pattern }] of stones.entries()) {
    const x = index < 2 ? 48 : 78
    const height = index < 2 ? 13 : 9
    c.save()
    if (index % 2) c.scale(-1, 1)
    // 同一条缝的石色日渐暗下来，水线边先返青，再沿竖缝向上爬。
    c.globalAlpha = .52 + .46 * fresh
    c.fillStyle = mixColor(rock, patch, fresh)
    c.fillRect(x, -height, 29, height)
    line(c, shadow, 1.4, x, 0, x + 1, -height, x + 30, -height, x + 29, 0)
    line(c, pale, 1, x + 2, -height + 1.2, x + 27, -height + 1.2)
    if (x === 48) {
      line(c, shadow, 1, 38, -21, 80, -21)
      line(c, shadow, 1, 62, -height, 62, -21)
    }
    c.globalAlpha *= .55
    line(c, shadow, 1, x + 4, -3, x + 14, -3.6)
    line(c, pale, 1, x + 17, -height + 4, x + 22, -height + 4.4)
    c.globalAlpha = growth * (snow ? .55 : .95)
    for (let j = 0; j < 8; j++) {
      const depth = 1 + ((pattern >>> (j * 3)) & 7) * .54
      const u = x + 2 + j * 4
      const v = -growth * (depth + (j === 0 ? height * .46 : 0))
      oval(c, u, v / 2, 3.3, 1 - v / 2, moss)
      oval(c, u, v, 2.2, 1.1, tips)
    }
    // 旧石缝在春夏抽细草、秋转枯黄、冬挂微霜。
    if (growth > .28) {
      c.globalAlpha = Math.min(1, (growth - .25) * 1.2) * (season === 'winter' ? .65 : .88)
      const blade = season === 'spring' ? 4.2 : season === 'summer' ? 5.6 : 3.6
      const gx = x + 6 + (pattern % 12)
      line(c, grass, 1, gx, -height, gx - 2, -height - blade)
      line(c, grass, 1, gx + 1, -height, gx + 2.4, -height - blade * .85)
    }
    c.restore()
  }
  c.restore()
}
