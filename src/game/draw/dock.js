import { mixColor, mixPalette } from './color.js'
import { drawSeasonLayers } from './foliage.js'

const tau = Math.PI * 2

function wash(c, x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x, y, u, v)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function stroke(c, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

function fill(c, color) {
  c.fillStyle = color
  c.fill()
}

function oval(c, x, y, rx, ry, color, tilt = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, tau)
  fill(c, color)
}

function post(c, x, y, r, light, aspect, t) {
  const { darkWood, paleWood, midWood, reflection, glint, snow, winter } = light
  c.save()
  c.scale(1, aspect)
  y /= aspect
  const wood = wash(c, x - r, 0, x + r, 0, darkWood, midWood, darkWood, paleWood)
  const foot = y + r * 7 / aspect
  oval(c, x, foot, r * 1.65, r * .28, '#05233570')
  oval(c, x, foot, r, r * .19, darkWood)
  c.fillStyle = wood
  c.fillRect(x - r, y, r * 2, foot - y)
  // 水线在木桩上缓慢起落，暗倒影被绕桩而过的水纹截断。
  const wave = t * 2.9 + x
  c.fillStyle = reflection
  for (let i = 0; i < 8; i++) {
    const shift = Math.sin(wave + i * 2.5)
    c.fillRect(x - r + shift * i, foot + i * 3, r * (1.7 + .3 * shift), 2.6)
  }
  for (let i = 0; i < 3; i++) {
    const crest = Math.sin(wave + i * 3)
    c.beginPath()
    c.ellipse(x, foot + i * 7 + 2 * crest, r * (1.4 + .42 * i + .18 * crest), r * .26,
      0, .3 + .4 * crest, 2.9 + .2 * crest)
    stroke(c, glint, 1.9)
  }
  for (let i = -3; i <= 3; i++) {
    c.fillStyle = i % 2 ? '#1d0d1b60' : '#ffdf9428'
    c.fillRect(x + i * r * .26, y, 1.7, r * (4 + i * .53) / aspect)
  }
  oval(c, x, y, r, r * .22, paleWood)
  oval(c, x - 1, y, r * .72, r * .14, darkWood + '88')
  oval(c, x - 2, y, r * .4, r * .09, paleWood)
  if (winter) {
    c.save()
    c.globalAlpha *= winter
    oval(c, x, y, r * 1.1, r * .36, '#83abcd')
    oval(c, x - 1, y - 3, r * 1.09, r * .39, snow)
    c.restore()
  }
  // 麻绳在桩身上叠两匝。
  for (const j of [1.15, 1.47]) {
    c.beginPath()
    c.moveTo(x - r, y + r * j)
    c.quadraticCurveTo(x, y + r * (j + .5), x + r, y + r * (j - .12))
    stroke(c, darkWood, r * .44)
    stroke(c, paleWood, r * .27)
    c.setLineDash([1.5, 4])
    stroke(c, darkWood, r * .26)
    c.setLineDash([])
  }
  c.restore()
}

function jetty(c, light, breeze, aspect, t) {
  const { darkness, winter, snow } = light
  const deep = mixColor('#513327', '#12172c', darkness)
  const rim = mixColor('#ffdd92', '#e2a567', darkness)
  oval(c, 236, 130, 280, 32, '#09212f42', -.16)
  post(c, 187, 51, 18, light, aspect, t)
  post(c, 387, 16, 18, light, aspect, t)
  post(c, 148, -94, 15, light, aspect, t)
  const boards = wash(c, 0, 40, 490, -8, ...mixPalette(
    ['#88522f', '#dc9957', '#bd7943', '#ffda90'], ['#382939', '#925243', '#433343', '#c8834d'], darkness))
  // 靠近岸边的一头在画面左下方，外端收窄。
  for (let i = 9; i >= 0; i--) {
    const x = 500 - 56 * i
    const y = 6 + i * 10
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x, y + 20)
    c.lineTo(x - 57, y + 31)
    c.lineTo(x - 58, y + 10)
    fill(c, deep)
    stroke(c, '#23191d', 2)
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x - 57, y + 10)
    c.lineTo(100 - 44 * i, -58 + i * 5)
    c.lineTo(145 - 44 * i, -63 + i * 5)
    c.closePath()
    fill(c, boards)
    stroke(c, deep, 1.7)
    c.beginPath()
    c.moveTo(x - 55, y + 7)
    c.lineTo(x - 1, y - 2)
    c.lineTo(146 - 44 * i, -63 + i * 5)
    stroke(c, rim, 1.6)
    for (let j = 0; j < 3; j++) {
      const u = x - 16 * j - 9
      const v = y + 3 * j - 5
      c.beginPath()
      c.moveTo(u - 14, v)
      c.quadraticCurveTo(u - 68, v - 8, u - 136 - j * 39, v - (130 + j * 39) * (.196 + i * .013))
      stroke(c, j === 1 ? '#ffefb857' : '#54181050', 1.5)
    }
    oval(c, x - 45, y - 1, 3.4, 1.6, deep)
    oval(c, x - 44, y - 2, 1.8, .65, rim)
    if (winter) {
      c.save()
      c.globalAlpha *= winter
      oval(c, x - 31, y, 36, 4 + i % 3, snow, -.17)
      oval(c, x - 51, y, 16, 4, snow)
      c.restore()
    }
  }
  if (darkness < 1) {
    c.save()
    c.globalAlpha *= 1 - darkness
    for (let i = 1; i < 29; i++) {
      const x = (i * 83) % 345 + breeze * 12
      oval(c, x, 23 - i * 37 % 59, 6 + i % 10, 3.5, '#ffefac70', -.18)
    }
    c.restore()
  }
  post(c, 462, -34, 21, light, aspect, t)
}

function tabby(c, t, breeze, alert, darkness) {
  const dark = mixColor('#a64215', '#652e29', darkness)
  const white = mixColor('#fff7dc', '#ffdb9d', darkness)
  const coat = wash(c, -31, -11, 21, -28, dark, '#ed822a', '#ffb841', white)
  const flick = Math.max(0, Math.sin(t * 1.65 - .7)) ** 4
  const lift = -5 - 21 * flick - 13 * alert
  const tip = 40 + Math.sin(2.3 * t) * 6
  oval(c, -8, 0, 53, 8, '#38192657')
  c.beginPath()
  c.moveTo(-25, -9)
  c.bezierCurveTo(-41, -64, -5, -47, -14, -73 - alert * 5)
  c.lineTo(16, -78)
  c.bezierCurveTo(31, -42, 14, -25, 24, -6)
  c.quadraticCurveTo(1, 4, -25, -9)
  fill(c, coat)
  stroke(c, dark, 1.4)
  oval(c, 16, -37, 8, 26, white, .06)
  oval(c, -11, -21, 18, 17, coat)
  for (const i of [0, 1, 2]) {
    oval(c, -18 + i * 3, -30 - i * 9, 10 - i, 2.8, dark, -.31)
    oval(c, 4 + i * 10, -4, 8, 4, white)
  }
  c.beginPath()
  c.moveTo(-20, -9)
  c.bezierCurveTo(-11, 4, tip + 7, 6, tip, lift)
  stroke(c, dark, 15)
  stroke(c, '#f7a337', 12)
  c.setLineDash([4, 10])
  stroke(c, dark, 11)
  c.setLineDash([])
  oval(c, tip, lift, 6.4, 7.3, white)

  // 抬头听蝉，耳尖和胡须比脑袋动得快。
  c.translate(2, -78 - alert * 5 + Math.sin(t * 2.5))
  c.rotate(-.13 - alert * .28 + Math.sin(t * 1.25) * .085)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(side * 14, -12)
    c.rotate(side * (.33 - .28 * alert + .37 * Math.max(0, Math.cos(2.4 * t + side)) ** 20) + breeze * .09)
    c.beginPath()
    c.moveTo(-11, 7)
    c.quadraticCurveTo(-5, -14, 2, -20)
    c.quadraticCurveTo(9, -11, 10, 7)
    fill(c, '#ff9f31')
    stroke(c, white, 2)
    oval(c, 1, -4, 4.6, 10, '#cc5b37')
    c.restore()
  }
  oval(c, 0, 0, 26, 22, coat)
  oval(c, -18, -1, 7, 2.4, dark, .24)
  oval(c, -18, 6, 6, 1.9, dark, -.18)
  for (const i of [-1, 0, 1]) oval(c, 3 + i * 7, -16, 2.1, 6 - Math.abs(i), dark, -.2)
  oval(c, 14, 11, 14, 9, white, -.4)
  oval(c, 27, 5, 3, 2, '#873923')
  const eye = 1 - Math.max(0, Math.cos(t * 1.43 - 2)) ** 110
  oval(c, 16, -2, 3.7, 1 + eye * (4 + alert), '#361c20')
  oval(c, 17.4, -3.5, 1.25, 1.4 * eye, '#fff')
  for (let i = -1; i < 2; i++) {
    c.beginPath()
    c.moveTo(13, 8 + i * 2)
    c.quadraticCurveTo(28, 6, 39 + i * 3, 8 + i * 6 + breeze * 2)
    stroke(c, white, 1.2)
  }
}

function pad(c, x, y, r, tilt, colors) {
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.scale(r, r * .28)
  c.beginPath()
  c.moveTo(.08, .05)
  c.arc(0, 0, 1, .78, tau + .47)
  c.closePath()
  fill(c, wash(c, 0, -1, .3, 1, ...colors.pad))
  stroke(c, colors.rim, .05)
  c.beginPath()
  for (let i = 1; i <= 8; i++) {
    c.moveTo(.07, .04)
    c.lineTo(Math.cos(i * .75 + .2) * .88, Math.sin(i * .75 + .2) * .88)
  }
  stroke(c, '#f5ffbc66', .021)
  oval(c, -.28, .31, .073, .13, '#ffffffc0')
  c.restore()
}

function seedHead(c, winter, snow) {
  c.rotate(winter ? -.72 : -.24)
  c.beginPath()
  c.moveTo(-5, 1)
  c.lineTo(-25, -23)
  c.lineTo(25, -23)
  c.lineTo(5, 1)
  fill(c, wash(c, -23, 0, 23, 0, '#69402c', '#d09a49', '#854625'))
  oval(c, 0, -23, 25, 10, '#ffdf86')
  oval(c, 0, -23, 23, 8, '#bc873a')
  for (let i = 0; i < 6; i++) {
    oval(c, Math.cos(i * tau / 6) * 16, -23 + Math.sin(i * tau / 6) * 4, 3.2, 2, '#543326')
  }
  if (winter) oval(c, -6, -27, 20, 6, snow, -.06)
}

function lotus(c, x, y, size, t, breeze, colors) {
  const { spring, winter, dry, darkness } = colors
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  const bend = breeze * 12 + 2 * Math.sin(t + x)
  c.beginPath()
  c.moveTo(10, 0)
  c.quadraticCurveTo(9, -40, bend, -82)
  stroke(c, colors.stem, 5)
  stroke(c, '#e0d37173', 1.6)
  c.translate(bend, -82)
  c.rotate(bend * .011)
  if (dry) {
    seedHead(c, winter, colors.snow)
    c.restore()
    return
  }
  // 春日的花苞尚未展开，夏日天色暗下来时外层花瓣稍稍收拢。
  const rose = wash(c, 0, -53, 0, 0, mixColor('#ee4673', '#fd8297', darkness), '#fff0dc', '#ee757e')
  for (const i of [0, -1, 1, -2, 2, -3, 3]) {
    if (spring && Math.abs(i) > 1) break
    if (i === -2) oval(c, 0, -20, 13, 7, '#ffb716')
    c.save()
    c.rotate(i * (spring ? .16 : .46 - darkness * .09))
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-19, -9, -16, -33, 0, -52)
    c.bezierCurveTo(13, -34, 24, -12, 0, 0)
    fill(c, rose)
    stroke(c, '#ffb4ad', 1.4)
    c.beginPath()
    c.moveTo(0, -3)
    c.quadraticCurveTo(-6, -23, 0, -49)
    stroke(c, '#f06c9269', 1.6)
    c.restore()
  }
  c.restore()
}

function reeds(c, x, y, t, breeze, { dry, winter, grass, tuft }) {
  c.save()
  c.translate(x, y)
  for (let i = 0; i < (winter ? 14 : 22); i++) {
    const base = Math.sin(i * 31) * 86
    const tip = base * 1.45 + breeze * 18 + Math.sin(t * 2 + i) * 3
    const rise = 43 + (i * 29) % 75
    c.beginPath()
    c.moveTo(base - 8, 0)
    c.quadraticCurveTo(base, -rise, tip, -rise)
    c.quadraticCurveTo(base + 5, -rise * .75, base + 8, 0)
    fill(c, grass[i % 3])
    stroke(c, '#fff39052', 1.1)
    if (dry && i % 3 === 0) {
      c.save()
      c.translate(tip, -rise)
      c.rotate((tip - base) * .009 + breeze * .22)
      oval(c, 0, -19, 5, 23, tuft)
      for (let j = 0; j < 5; j++) {
        const side = j % 2 ? -1 : 1
        oval(c, side * 4, -8 - j * 6, 2.5, 10, tuft, side * .53)
      }
      c.restore()
    } else if (!dry && i % 5 === 0) {
      for (let j = 0; j < 5; j++) {
        const a = tau * j / 5
        oval(c, tip + Math.cos(a) * 6, -rise + Math.sin(a) * 6, 5, 3, '#ffe36a', a)
      }
      oval(c, tip, -rise, 3.5, 3, '#da810e')
    }
  }
  c.restore()
}

function pond(ctx, season, light, t, wind, w, scale) {
  const { darkness, snow } = light
  const spring = season === 'spring', winter = season === 'winter'
  const dry = winter || season === 'autumn'
  const colors = {
    spring, winter, dry, darkness, snow,
    pad: dry ? mixPalette(['#f4d679', '#c4832a', '#89512b'], ['#b9844a', '#754222', '#3a3046'], darkness)
      : mixPalette(['#dbee72', '#76a328', '#21744a'], ['#669585', '#14534d', '#0c343f'], darkness),
    grass: dry ? mixPalette(['#794826', '#ac722b', '#d6a455'], ['#432e36', '#815439', '#ae824c'], darkness)
      : mixPalette(['#13523c', '#2c782f', '#83a62e'], ['#0c3441', '#135252', '#48704f'], darkness),
    rim: mixColor('#ffffa8', '#a5d097', darkness) + 'ad',
    stem: dry ? mixColor('#815220', '#563a2d', darkness) : mixColor('#39682e', '#184a44', darkness),
    tuft: winter ? snow : mixColor('#ffedb4', '#edc787', darkness),
  }
  const air = wind(w)
  const count = winter ? 0 : dry ? 6 : spring ? 9 : 13
  for (let i = 0; i < count; i++) {
    const x = -36 - (i * 127 % 473) + 3 * Math.sin(t + i)
    const y = -24 - (i * 53 % 82) + 2 * Math.sin(2 * t + i)
    const r = 20 + (i * 43 % 25)
    oval(ctx, x, y + 4, r, r * .27, '#07374177')
    pad(ctx, x, y, r, Math.sin(t + i) * .06, colors)
  }
  if (!winter) lotus(ctx, -289, -52, .68, t, wind(w - 289 * scale), colors)
  lotus(ctx, -106, -60, spring || winter ? .85 : 1.15, t, air, colors)
  for (let i = 0; i < Math.min(8, count); i++) {
    const x = -i * 44 + air * 6
    const y = -15 - (i * 61 % 42) + Math.sin(t * 1.8 + i) * 3
    pad(ctx, x, y, 66 + i % 3 * 9, Math.sin(i) * .33 + .08 * air, colors)
  }
  reeds(ctx, -44, 17, t, air, colors)
  reeds(ctx, -w / scale + 81, 13, t, wind(0), colors)
}

// 板面和荷塘既是绘制边界，也是冰雹落地与入水的分界。
export function dockLayout(w, h, shore) {
  const water = h - shore
  return {
    water, base: shore + water * (h > w ? .42 : .37),
    width: Math.min(.32 * w, 635), deckScale: Math.min(1.36, water / 235),
    pondScale: Math.min(1.32, w / 1170, water / 220),
  }
}

export function drawDock(ctx, scene, t, wind, alert) {
  const { w, h, darkness, seasonMix } = scene
  const light = {
    darkness,
    winter: (scene.season === 'winter' ? 1 - seasonMix : 0) + (scene.nextSeason === 'winter' ? seasonMix : 0),
    snow: mixColor('#fcffff', '#c1d8ee', darkness),
    darkWood: mixColor('#613e2a', '#11192d', darkness),
    paleWood: mixColor('#ffd48b', '#af855d', darkness),
    midWood: mixColor('#985935', '#493d43', darkness),
    reflection: mixColor('#124444', '#090f21', darkness) + '88',
    glint: mixColor('#e5ffe4', '#89dbfd', darkness) + '99',
  }
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  const { water, base, width, deckScale, pondScale } = scene.dock
  const breeze = wind(width * .65)
  ctx.save()
  ctx.translate(0, base)
  ctx.scale(width / 500, deckScale)
  jetty(ctx, light, breeze, Math.min(1, width / (500 * deckScale)), t)
  ctx.restore()
  const shelter = Math.max(scene.hail, 0, (scene.rain - .6) / .4)
  if (shelter < 1) {
    ctx.save()
    ctx.globalAlpha *= 1 - shelter
    ctx.translate(width * (h > w ? .49 : .68), base - water * .029)
    const size = Math.min(1.35, width / 343, water / 215)
    ctx.scale(size, size)
    tabby(ctx, t, breeze, alert, darkness)
    ctx.restore()
  }

  ctx.translate(w, h)
  ctx.scale(pondScale, pondScale)
  drawSeasonLayers(ctx, scene, season => pond(ctx, season, light, t, wind, w, pondScale))
  ctx.restore()
}
