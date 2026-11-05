// 河岸以水线为原点。窄屏减少两岸的房屋数，保留桥、塔和近处的柳树。
function scaleFor({ w, h }) {
  return Math.min(h / 1000, .58 + w / 4000)
}

function randomStream() {
  let seed = 832
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function wash(ctx, top, bottom, light, shade) {
  const g = ctx.createLinearGradient(0, top, 0, bottom)
  g.addColorStop(0, light)
  g.addColorStop(1, shade)
  return g
}

function oval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

function stroke(ctx, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function hills(ctx, width, night, random) {
  const colors = night
    ? [['#135294', '#5ac3c8'], ['#0f3b72', '#2789ad'], ['#0b3354', '#116f87']]
    : [['#a6d6e0', '#fff6de'], ['#87c7d2', '#e3f6e9'], ['#63afba', '#cef0e2']]
  colors.forEach(([crest, mist], i) => {
    const y = -152 + i * 46
    ctx.fillStyle = wash(ctx, y - 8, y + 83, crest, mist)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let x = 0; x <= width + 3; x += 3) {
      const s = x * .011 + i * 13
      const slope = 21 * Math.sin(s) + 12 * Math.sin(s * 2.7) + 4 * Math.cos(s * 7.3)
      ctx.lineTo(x, Math.min(-23, y + slope + 3 * random()))
    }
    ctx.lineTo(width + 3, 0)
    ctx.fill()
  })
}

// 远塔的每一层都有檐底、斗拱和透光的窗格。
function pagoda(ctx, x, night) {
  ctx.save()
  ctx.translate(x, -199)
  ctx.fillStyle = night ? '#0b1c37' : '#436073'
  ctx.fillRect(-1, -25, 2, 30)
  for (let j = 0; j < 4; j++) oval(ctx, 0, -19 + j * 5, 1 + j * .5, 2, ctx.fillStyle)
  for (let i = 0; i < 5; i++) {
    const r = 21 + i * 2
    ctx.fillStyle = night ? '#381f29' : '#bb8b69'
    ctx.fillRect(-r * .6, 11, r * 1.2, 20)
    ctx.fillStyle = night ? '#ffcd64' : '#ffe1ac'
    for (let j = -2; j <= 2; j++) ctx.fillRect(j * r * .23 - 1.8, 17, 3.6, 6)
    ctx.beginPath()
    ctx.moveTo(-r, 6)
    ctx.quadraticCurveTo(-r * .66, 12, 0, i ? 1 : -7)
    ctx.quadraticCurveTo(r * .66, 12, r, 6)
    ctx.quadraticCurveTo(r * .79, 22, -r * .9, 13)
    ctx.closePath()
    ctx.fillStyle = night ? '#081d3d' : '#42637a'
    ctx.fill()
    stroke(ctx, night ? '#dea868' : '#fff2ca', 1)
    ctx.translate(0, 22)
  }
  ctx.restore()
}

// 树冠以深色团块打底，再沿向光面点染。
function thicket(ctx, x, y, r, night, random) {
  const foliage = night
    ? ['#082e3b', '#103e43', '#215950', '#528161', '#c3b964']
    : ['#225f52', '#357c52', '#69a552', '#adcb49', '#f6ea8d']
  oval(ctx, x, y, r, r * .65, foliage[0])
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4
    const dx = x + .91 * r * Math.cos(a) * (.35 + random() * .65)
    const dy = y - .6 * r * Math.abs(Math.sin(a)) + (random() - .5) * r * .48
    const size = r * (.15 + random() * .25)
    const tone = dy < y - r * .49 ? 2 : 1
    oval(ctx, dx, dy, size, size * .94, foliage[tone - 1])
    oval(ctx, dx + 1, dy - size * .47, size * .9, size * .68, foliage[tone])
    for (let j = 0; j < 10; j++) {
      const sx = (random() - .46) * size * 2.05
      const sy = Math.abs(sx) * .48 - (random() + .45) * size
      oval(ctx, dx + sx, dy + sy, size * .14, size * .095, foliage[tone + (j % 3)])
    }
  }
}

function lantern(ctx, x, y, night) {
  if (night) {
    const halo = ctx.createRadialGradient(x, y, 3, x, y, 24)
    halo.addColorStop(0, '#ff9424de')
    halo.addColorStop(1, '#ff790000')
    ctx.fillStyle = halo
    ctx.fillRect(x - 24, y - 24, 48, 48)
  }
  ctx.fillStyle = '#75412c'
  ctx.fillRect(x - .8, y - 15, 1.6, 23)
  ctx.fillStyle = '#efab39'
  ctx.fillRect(x - 1.2, y + 6, 2.4, 6)
  oval(ctx, x, y, 5.5, 8.2, night ? '#f6621a' : '#c43f28')
  oval(ctx, x + .9, y, 3.7, 7, night ? '#ffdb61' : '#f06734')
  ctx.fillStyle = night ? '#fff3b2' : '#ffbc73'
  ctx.fillRect(x + 1, y - 4.7, 1.2, 8.3)
}

// 一间屋的局部坐标以檐口中心为原点，白墙在背光的一侧高出瓦面。
function house(ctx, x, y, size, night, random) {
  ctx.save()
  ctx.translate(x, y - 66 * size)
  ctx.scale(size, size)
  const ink = night ? '#07152b' : '#203749'
  const rim = night ? '#7193b4' : '#ffedc0'
  const plaster = night ? '#728197' : '#fffae6'
  const shade = night ? '#21324b' : '#adad9e'
  const timber = night ? '#321d22' : '#6d402b'

  ctx.fillStyle = wash(ctx, -47, 30, plaster, shade)
  ctx.fillRect(-52, -38, 42, 104)
  ctx.beginPath()
  ctx.moveTo(-55, -44)
  ctx.quadraticCurveTo(-51, -36, -31, -48)
  ctx.quadraticCurveTo(-16, -37, -6, -43)
  ctx.lineTo(-9, -36)
  ctx.lineTo(-52, -34)
  ctx.closePath()
  ctx.fillStyle = ink
  ctx.fill()
  stroke(ctx, rim, 1.3)
  ctx.fillStyle = wash(ctx, 0, 48, shade, plaster)
  ctx.fillRect(-48, -2, 96, 68)
  ctx.fillStyle = wash(ctx, 3, 21, '#13212fb3', '#13212f00')
  ctx.fillRect(-48, 1, 96, 20)

  ctx.beginPath()
  ctx.moveTo(-59, -12)
  ctx.quadraticCurveTo(-46, -7, -21, -38)
  ctx.lineTo(22, -38)
  ctx.quadraticCurveTo(47, -8, 59, -12)
  ctx.quadraticCurveTo(54, 6, 0, 6)
  ctx.quadraticCurveTo(-54, 6, -59, -12)
  ctx.fillStyle = wash(ctx, -39, 7, night ? '#19344e' : '#537585', ink)
  ctx.fill()
  stroke(ctx, rim, 1.7)
  for (let i = -10; i <= 10; i++) {
    const t = i / 10
    const end = 2 - 11 * t ** 4
    ctx.beginPath()
    ctx.moveTo(t * 21, -36)
    ctx.quadraticCurveTo(t * 40, -12, t * 54, end)
    stroke(ctx, '#99b7bc91', 1)
    oval(ctx, t * 54, end, 1.7, 1.3, ink)
  }
  ctx.fillStyle = timber
  ctx.fillRect(-36, 9, 72, 38)
  for (let j = 0; j < 4; j++) {
    const sx = -33 + 17 * j
    const lit = random() < .82 && night
    ctx.fillStyle = lit ? wash(ctx, 12, 42, '#ef8531', '#ffef8b') : night ? '#192434' : '#3d4b50'
    ctx.fillRect(sx, 12, 14, 29)
    ctx.fillStyle = timber
    ctx.fillRect(sx, 19, 14, 1.8)
    ctx.fillRect(sx, 34, 14, 1.8)
    ctx.fillRect(sx + 6, 12, 1.6, 29)
    ctx.fillStyle = '#fac5848f'
    ctx.fillRect(sx - 1, 13, 1, 27)
  }
  ctx.fillStyle = shade
  ctx.fillRect(-38, 47, 76, 3)
  for (const sx of [-42, 42]) {
    ctx.fillStyle = timber
    ctx.fillRect(sx - 2, 1, 4, 65)
    if (random() < .78) lantern(ctx, sx, 17, night)
  }
  ctx.restore()
}

function bank(ctx, width, side, night, random) {
  ctx.save()
  if (side === -1) {
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
  }
  const end = width * (side === 1 ? .54 : .34)
  for (let x = end; x >= -60; x -= 52) {
    const size = 1.6 - x / end
    thicket(ctx, x, -72 * size, 58 * size, night, random)
  }
  for (let x = end - 22; x >= -90;) {
    const size = (.57 + 1.32 * (1 - x / end)) * (.81 + .28 * random())
    house(ctx, x, -15, size, night, random)
    x -= 93 * size
  }
  ctx.fillStyle = night ? '#16263a' : '#4f6461'
  ctx.fillRect(0, -16, end + 24, 16)
  for (let x = 0; x < end; x += 24) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = night ? '#364153' : x % 72 ? '#abac93' : '#c5bca2'
      ctx.fillRect(x - 10 * j, -16 + j * 7, 23, 6)
    }
    ctx.fillStyle = night ? '#bc9952' : '#ffe4ac'
    ctx.fillRect(x, -17, 24, 1.6)
    if (random() < .58) thicket(ctx, x, -17, 6 + 17 * random(), night, random)
  }
  ctx.restore()
}

function bridge(ctx, night) {
  const stone = night ? '#3d5068' : '#d3c6ab'
  const edge = night ? '#18243c' : '#767877'
  const light = night ? '#ffcf6d' : '#fff5d6'
  const crest = x => -11 - 36 * (1 + Math.cos(x * Math.PI / 137)) / 2
  ctx.beginPath()
  ctx.moveTo(-137, 0)
  for (let x = -137; x <= 137; x += 2) ctx.lineTo(x, crest(x))
  ctx.lineTo(137, 0)
  ctx.ellipse(0, 0, 39, 31, 0, 0, Math.PI, true)
  ctx.closePath()
  ctx.fillStyle = wash(ctx, -33, 0, stone, edge)
  ctx.fill()
  stroke(ctx, edge, 2)
  for (let i = 0; i <= 16; i++) {
    const a = i * Math.PI / 16
    ctx.beginPath()
    ctx.moveTo(40 * Math.cos(a), -31 * Math.sin(a))
    ctx.lineTo(46 * Math.cos(a), -37 * Math.sin(a))
    stroke(ctx, edge, 1.4)
  }
  ctx.beginPath()
  ctx.ellipse(0, 0, 46, 37, 0, Math.PI, Math.PI * 2)
  stroke(ctx, edge, 2)
  for (const y of [0, -9]) {
    ctx.beginPath()
    for (let x = -137; x <= 137; x += 2) ctx.lineTo(x, crest(x) + y)
    stroke(ctx, edge, 5)
    stroke(ctx, stone, 2.8)
  }
  for (let x = -130; x <= 130; x += 20) {
    const y = crest(x)
    ctx.fillStyle = edge
    ctx.fillRect(x - 2, y - 14, 5, 15)
    ctx.fillStyle = stone
    ctx.fillRect(x, y - 14, 2, 15)
    oval(ctx, x, y - 14, 2.7, 2.5, light)
  }
}

export function drawVillage(ctx, scene) {
  const { w, shore, night } = scene
  const scale = scaleFor(scene)
  const width = w / scale
  const random = randomStream()
  ctx.save()
  ctx.translate(0, shore)
  ctx.scale(scale, scale)
  ctx.beginPath()
  ctx.rect(0, -shore / scale, width, shore / scale)
  ctx.clip()
  hills(ctx, width, night, random)
  pagoda(ctx, width * .82, night)
  bank(ctx, width, 1, night, random)
  bank(ctx, width, -1, night, random)
  ctx.translate(width * .6, 0)
  const size = Math.min(1.28, width / 1360)
  ctx.scale(size, size)
  bridge(ctx, night)
  ctx.restore()
}

// 枝条的根部扎在主枝上，越往末端越容易受风，细叶更晚转向。
function willow(ctx, night, t, breeze) {
  const bark = night ? '#121d27' : '#584628'
  ctx.beginPath()
  ctx.moveTo(-13, -14)
  ctx.bezierCurveTo(-25, -96, 27, -95, -6, -223)
  ctx.bezierCurveTo(41, -99, -1, -96, 8, -14)
  ctx.fillStyle = bark
  ctx.fill()
  const foliage = night
    ? ['#072932', '#0a3c3c', '#19544b', '#357552', '#a09041']
    : ['#226044', '#377c39', '#6ba333', '#acc83d', '#e5e56a']
  for (const root of [-52, 45, 0]) {
    const top = -241 + Math.abs(root) * .72
    ctx.beginPath()
    ctx.moveTo(8, -113)
    ctx.quadraticCurveTo(2, -146, root, top)
    stroke(ctx, bark, 6)
    oval(ctx, root, top + 31, 37, 48, foliage[0])
    for (let i = 0; i < 18; i++) {
      const phase = i * 5.13 + root
      const span = Math.sin(phase) * (39 + 11 * Math.cos(phase * 3.2))
      const length = 85 + 65 * Math.sin(phase * 8.2) ** 2
      const sway = breeze * 17 + 4 * Math.sin(t * 2.3 + phase)
      const shade = i % 4
      ctx.beginPath()
      ctx.moveTo(root, top + 24)
      ctx.quadraticCurveTo(root + span * .7, top - 59, root + span, top + 28)
      ctx.quadraticCurveTo(root + span, top + length / 2, root + span + sway, top + length)
      stroke(ctx, foliage[shade + 1], 1.6)
      ctx.beginPath()
      for (let j = 0; j < 13; j++) {
        const u = j / 13
        const x = root + span + sway * u * u
        const y = top + 22 + u * (length - 23)
        const tip = (j % 2 ? -6 : 6) + sway * u * .23 + 2 * Math.sin(t * 3.4 + phase + u)
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + tip - 5, y + 7, x + tip, y + 19)
        ctx.quadraticCurveTo(x + tip + 5, y + 7, x, y)
      }
      ctx.fillStyle = foliage[shade]
      ctx.fill()
    }
  }
}

export function drawWillows(ctx, scene, t, wind) {
  const { w, shore, night } = scene
  const unit = scaleFor(scene)
  for (const [x, size] of [[w * .12, 1], [w * .38, .42], [w * .89, .58]]) {
    ctx.save()
    ctx.translate(x, shore)
    ctx.scale(unit * size, unit * size)
    willow(ctx, night, t, wind(x))
    ctx.restore()
  }
}
