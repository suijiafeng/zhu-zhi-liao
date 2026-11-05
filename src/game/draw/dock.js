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

function post(c, x, y, r, night, aspect, t) {
  const dark = night ? '#11192d' : '#613e2a'
  const light = night ? '#af855d' : '#ffd48b'
  c.save()
  c.scale(1, aspect)
  y /= aspect
  const wood = wash(c, x - r, 0, x + r, 0, dark, night ? '#493d43' : '#985935', dark, light)
  const foot = y + r * 7 / aspect
  oval(c, x, foot, r * 1.65, r * .28, '#05233570')
  oval(c, x, foot, r, r * .19, dark)
  c.fillStyle = wood
  c.fillRect(x - r, y, r * 2, foot - y)
  // 水线在木桩上缓慢起落，暗倒影被绕桩而过的水纹截断。
  const wave = t * 2.9 + x
  c.fillStyle = night ? '#090f21a1' : '#12444477'
  for (let i = 0; i < 8; i++) {
    const shift = Math.sin(wave + i * 2.5)
    c.fillRect(x - r + shift * i, foot + i * 3, r * (1.7 + .3 * shift), 2.6)
  }
  for (let i = 0; i < 3; i++) {
    const crest = Math.sin(wave + i * 3)
    c.beginPath()
    c.ellipse(x, foot + i * 7 + 2 * crest, r * (1.4 + .42 * i + .18 * crest), r * .26,
      0, .3 + .4 * crest, 2.9 + .2 * crest)
    stroke(c, night ? '#89dbfd78' : '#e5ffe4ae', 1.9)
  }
  for (let i = -3; i <= 3; i++) {
    c.fillStyle = i % 2 ? '#1d0d1b60' : '#ffdf9428'
    c.fillRect(x + i * r * .26, y, 1.7, r * (4 + i * .53) / aspect)
  }
  oval(c, x, y, r, r * .22, light)
  oval(c, x - 1, y, r * .72, r * .14, dark + '88')
  oval(c, x - 2, y, r * .4, r * .09, light)
  // 麻绳在桩身上叠两匝。
  for (const j of [1.15, 1.47]) {
    c.beginPath()
    c.moveTo(x - r, y + r * j)
    c.quadraticCurveTo(x, y + r * (j + .5), x + r, y + r * (j - .12))
    stroke(c, dark, r * .44)
    stroke(c, light, r * .27)
    c.setLineDash([1.5, 4])
    stroke(c, dark, r * .26)
    c.setLineDash([])
  }
  c.restore()
}

function jetty(c, night, breeze, aspect, t) {
  const deep = night ? '#12172c' : '#513327'
  const rim = night ? '#e2a567' : '#ffdd92'
  oval(c, 236, 130, 280, 32, '#09212f42', -.16)
  post(c, 187, 51, 18, night, aspect, t)
  post(c, 387, 16, 18, night, aspect, t)
  post(c, 148, -94, 15, night, aspect, t)
  const boards = wash(c, 0, 40, 490, -8, ...(night
    ? ['#382939', '#925243', '#433343', '#c8834d']
    : ['#88522f', '#dc9957', '#bd7943', '#ffda90']))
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
  }
  if (!night) {
    for (let i = 1; i < 29; i++) {
      const x = (i * 83) % 345 + breeze * 12
      oval(c, x, 23 - i * 37 % 59, 6 + i % 10, 3.5, '#ffefac70', -.18)
    }
  }
  post(c, 462, -34, 21, night, aspect, t)
}

function tabby(c, t, breeze, alert, night) {
  const dark = night ? '#652e29' : '#a64215'
  const white = night ? '#ffdb9d' : '#fff7dc'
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

function pad(c, x, y, r, tilt, night) {
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.scale(r, r * .28)
  c.beginPath()
  c.moveTo(.08, .05)
  c.arc(0, 0, 1, .78, tau + .47)
  c.closePath()
  fill(c, night ? wash(c, 0, -1, .3, 1, '#669585', '#14534d', '#0c343f')
    : wash(c, 0, -1, .3, 1, '#dbee72', '#76a328', '#21744a'))
  stroke(c, night ? '#a5d09793' : '#ffffa8cc', .05)
  c.beginPath()
  for (let i = 1; i <= 8; i++) {
    c.moveTo(.07, .04)
    c.lineTo(Math.cos(i * .75 + .2) * .88, Math.sin(i * .75 + .2) * .88)
  }
  stroke(c, '#f5ffbc66', .021)
  oval(c, -.28, .31, .073, .13, '#ffffffc0')
  c.restore()
}

function lotus(c, x, y, size, t, breeze, night) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  const bend = breeze * 12 + 2 * Math.sin(t + x)
  c.beginPath()
  c.moveTo(10, 0)
  c.quadraticCurveTo(9, -40, bend, -82)
  stroke(c, night ? '#184a44' : '#39682e', 5)
  stroke(c, '#e0d37173', 1.6)
  c.translate(bend, -82)
  c.rotate(bend * .011)
  const rose = wash(c, 0, -53, 0, 0, night ? '#fd8297' : '#ee4673', '#fff0dc', '#ee757e')
  for (const i of [0, -1, 1, -2, 2, -3, 3]) {
    if (i === -2) oval(c, 0, -20, 13, 7, '#ffb716')
    c.save()
    c.rotate(i * .46)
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

function reeds(c, x, y, t, breeze, night) {
  c.save()
  c.translate(x, y)
  const grass = night ? ['#0c3441', '#135252', '#48704f'] : ['#13523c', '#2c782f', '#83a62e']
  for (let i = 0; i < 22; i++) {
    const base = Math.sin(i * 31) * 86
    const tip = base * 1.45 + breeze * 18 + Math.sin(t * 2 + i) * 3
    const rise = 43 + (i * 29) % 75
    c.beginPath()
    c.moveTo(base - 8, 0)
    c.quadraticCurveTo(base, -rise, tip, -rise)
    c.quadraticCurveTo(base + 5, -rise * .75, base + 8, 0)
    fill(c, grass[i % 3])
    stroke(c, '#fff39052', 1.1)
    if (i % 5 === 0) {
      for (let j = 0; j < 5; j++) {
        const a = tau * j / 5
        oval(c, tip + Math.cos(a) * 6, -rise + Math.sin(a) * 6, 5, 3, '#ffe36a', a)
      }
      oval(c, tip, -rise, 3.5, 3, '#da810e')
    }
  }
  c.restore()
}

export function drawDock(ctx, { w, h, shore, night }, t, wind, alert) {
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  const water = h - shore
  const base = shore + water * (h > w ? .42 : .37)
  const width = Math.min(.32 * w, 635)
  const deckScale = Math.min(1.36, water / 235)
  const breeze = wind(width * .65)
  ctx.save()
  ctx.translate(0, base)
  ctx.scale(width / 500, deckScale)
  jetty(ctx, night, breeze, Math.min(1, width / (500 * deckScale)), t)
  ctx.restore()
  ctx.save()
  ctx.translate(width * (h > w ? .49 : .68), base - water * .029)
  const size = Math.min(1.35, width / 343, water / 215)
  ctx.scale(size, size)
  tabby(ctx, t, breeze, alert, night)
  ctx.restore()

  const scale = Math.min(1.32, w / 1170, water / 220)
  ctx.translate(w, h)
  ctx.scale(scale, scale)
  const air = wind(w)
  for (let i = 0; i < 13; i++) {
    const x = -36 - (i * 127 % 473) + 3 * Math.sin(t + i)
    const y = -24 - (i * 53 % 82) + 2 * Math.sin(2 * t + i)
    const r = 20 + (i * 43 % 25)
    oval(ctx, x, y + 4, r, r * .27, '#07374177')
    pad(ctx, x, y, r, Math.sin(t + i) * .06, night)
  }
  lotus(ctx, -289, -52, .68, t, wind(w - 289 * scale), night)
  lotus(ctx, -106, -60, 1.15, t, air, night)
  for (let i = 0; i < 8; i++) {
    const x = -i * 44 + air * 6
    const y = -15 - (i * 61 % 42) + Math.sin(t * 1.8 + i) * 3
    pad(ctx, x, y, 66 + i % 3 * 9, Math.sin(i) * .33 + .08 * air, night)
  }
  reeds(ctx, -44, 17, t, air, night)
  reeds(ctx, -w / scale + 81, 13, t, wind(0), night)
  ctx.restore()
}
