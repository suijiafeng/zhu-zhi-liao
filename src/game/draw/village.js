import { bridgeHistory } from '../environment/bankHistory.js'
import { drawBridgeStone } from './bridgeStone.js'
import { mixPalette } from './color.js'
import { oval, stroke, wash } from './ink.js'
import { drawPeachTree } from './peach.js'

// 河岸以水线为原点。窄屏减少两岸的房屋数，保留桥、塔和近处的柳树。
export function villageScale({ w, h }) {
  return Math.min(h / 1000, .58 + w / 4000)
}

// 岸景与飘落的花瓣共用树冠位置，树根落在石岸上沿。
export function peachPosition({ w, h, shore }) {
  const size = Math.min(.98, w / 1510, h / 1000)
  return { x: w * .9, y: shore - 15 * villageScale({ w, h }), size }
}

function randomStream() {
  let seed = 832
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const hillsBySeason = {
  spring: [['#b4c9db', '#fff0e9'], ['#90becd', '#f1f5e3'], ['#72aaa8', '#e6f5d9']],
  summer: [['#a6d6e0', '#fff6de'], ['#87c7d2', '#e3f6e9'], ['#63afba', '#cef0e2']],
  autumn: [['#c9b3ad', '#ffedcf'], ['#afa99e', '#f9d2a1'], ['#ad7957', '#f4c978']],
  winter: [['#e9f4fa', '#fffdf7'], ['#c5d9e9', '#f1f3fa'], ['#8ca9c3', '#e9f6fc']],
}

function hills(ctx, width, { night, season }, random) {
  const colors = night
    ? [['#135294', '#5ac3c8'], ['#0f3b72', '#2789ad'], ['#0b3354', '#116f87']]
    : hillsBySeason[season] ?? hillsBySeason.summer
  colors.forEach(([crest, mist], i) => {
    const y = -152 + i * 46
    ctx.fillStyle = wash(ctx, 0, y - 8, 0, y + 83, crest, mist)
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
function pagoda(ctx, x, { night, snow }) {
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
    if (snow) {
      ctx.beginPath()
      ctx.moveTo(-r, 5)
      ctx.quadraticCurveTo(-r * .66, 11, 0, i ? 0 : -8)
      ctx.quadraticCurveTo(r * .66, 11, r, 5)
      stroke(ctx, snow, 3)
    }
    ctx.translate(0, 22)
  }
  ctx.restore()
}

export const foliageBySeason = {
  spring: {
    day: ['#306848', '#5f943e', '#87b642', '#c3df5c', '#fff69e'],
    night: ['#0a2931', '#16473e', '#2a6144', '#608843', '#d6c65d'],
  },
  summer: {
    day: ['#225f52', '#357c52', '#69a552', '#adcb49', '#f6ea8d'],
    night: ['#082e3b', '#103e43', '#215950', '#528161', '#c3b964'],
  },
  autumn: {
    day: ['#773b28', '#b34d1f', '#df7223', '#f9a529', '#ffe889'],
    night: ['#311e34', '#643336', '#98402b', '#df6c29', '#ffd262'],
  },
  winter: {
    day: ['#415968', '#778da3', '#b4cfe2', '#dfecf7', '#ffffff'],
    night: ['#13243b', '#32435a', '#54749e', '#9ab6db', '#cce3ff'],
  },
}

// 用位置选花树，避免四季轮转时改变后面房屋、窗灯的随机布局。
function thicket(ctx, x, y, r, { foliage, blossom, snow }, random) {
  if (blossom && Math.sin(x * .16) > -.16) foliage = blossom
  oval(ctx, x, y, r, r * .65, foliage[0])
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4
    const dx = x + .91 * r * Math.cos(a) * (.35 + random() * .65)
    const dy = y - .6 * r * Math.abs(Math.sin(a)) + (random() - .5) * r * .48
    const size = r * (.15 + random() * .25)
    const tone = dy < y - r * .49 ? 2 : 1
    oval(ctx, dx, dy, size, size * .94, foliage[tone - 1])
    oval(ctx, dx + 1, dy - size * .47, size * .9, size * .68, foliage[tone])
    if (snow) oval(ctx, dx + 1, dy - size * .85, size * .81, size * .42, snow)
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
function house(ctx, x, y, size, { night, snow }, random) {
  ctx.save()
  ctx.translate(x, y - 66 * size)
  ctx.scale(size, size)
  const ink = night ? '#07152b' : '#203749'
  const rim = night ? '#7193b4' : '#ffedc0'
  const plaster = night ? '#728197' : '#fffae6'
  const shade = night ? '#21324b' : '#adad9e'
  const timber = night ? '#321d22' : '#6d402b'

  ctx.fillStyle = wash(ctx, 0, -47, 0, 30, plaster, shade)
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
  ctx.fillStyle = wash(ctx, 0, 0, 0, 48, shade, plaster)
  ctx.fillRect(-48, -2, 96, 68)
  ctx.fillStyle = wash(ctx, 0, 3, 0, 21, '#13212fb3', '#13212f00')
  ctx.fillRect(-48, 1, 96, 20)

  ctx.beginPath()
  ctx.moveTo(-59, -12)
  ctx.quadraticCurveTo(-46, -7, -21, -38)
  ctx.lineTo(22, -38)
  ctx.quadraticCurveTo(47, -8, 59, -12)
  ctx.quadraticCurveTo(54, 6, 0, 6)
  ctx.quadraticCurveTo(-54, 6, -59, -12)
  ctx.fillStyle = wash(ctx, 0, -39, 0, 7, night ? '#19344e' : '#537585', ink)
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
  if (snow) {
    // 顺屋脊铺开，瓦檐下缘露出一排黛瓦。
    ctx.beginPath()
    ctx.moveTo(-58, -13)
    ctx.quadraticCurveTo(-44, -10, -22, -40)
    ctx.lineTo(22, -40)
    ctx.quadraticCurveTo(45, -9, 58, -13)
    ctx.quadraticCurveTo(47, -4, 20, -6)
    ctx.bezierCurveTo(4, -6, 0, -1, -20, -6)
    ctx.quadraticCurveTo(-50, -6, -58, -13)
    ctx.fillStyle = wash(ctx, 0, -40, 0, -4, snow, night ? '#6189b8' : '#c0d6e9')
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-21, -39)
    ctx.lineTo(21, -39)
    stroke(ctx, snow, 4)
  }
  ctx.fillStyle = timber
  ctx.fillRect(-36, 9, 72, 38)
  for (let j = 0; j < 4; j++) {
    const sx = -33 + 17 * j
    const lit = random() < .82 && night
    ctx.fillStyle = lit ? wash(ctx, 0, 12, 0, 42, '#ef8531', '#ffef8b') : night ? '#192434' : '#3d4b50'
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

function bank(ctx, width, side, end, style, random) {
  const { night, snow } = style
  ctx.save()
  if (side === -1) {
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
  }
  for (let x = end; x >= -60; x -= 52) {
    const size = 1.6 - x / end
    thicket(ctx, x, -72 * size, 58 * size, style, random)
  }
  for (let x = end - 22; x >= -90;) {
    const size = (.57 + 1.32 * (1 - x / end)) * (.81 + .28 * random())
    house(ctx, x, -15, size, style, random)
    if (style.eaves && size > 1 && x > 0) {
      style.eaves.push({
        x: (side === 1 ? x : width - x) * style.scale,
        y: style.shore - (15 + 66 * size) * style.scale,
        size: size * style.scale,
      })
    }
    x -= 93 * size
  }
  ctx.fillStyle = night ? '#16263a' : '#4f6461'
  ctx.fillRect(0, -16, end + 24, 16)
  for (let x = 0; x < end; x += 24) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = night ? '#364153' : x % 72 ? '#abac93' : '#c5bca2'
      ctx.fillRect(x - 10 * j, -16 + j * 7, 23, 6)
    }
    ctx.fillStyle = snow || (night ? '#bc9952' : '#ffe4ac')
    ctx.fillRect(x, snow ? -19 : -17, 24, snow ? 4 : 1.6)
    if (random() < .58) thicket(ctx, x, -17, 6 + 17 * random(), style, random)
  }
  ctx.restore()
}

const bridgeHalf = 137

function bridge(ctx, style) {
  const { night, snow } = style
  const stone = night ? '#3d5068' : '#d3c6ab'
  const edge = night ? '#18243c' : '#767877'
  const light = snow || (night ? '#ffcf6d' : '#fff5d6')
  const crest = x => -11 - 36 * (1 + Math.cos(x * Math.PI / bridgeHalf)) / 2
  ctx.beginPath()
  ctx.moveTo(-bridgeHalf, 0)
  for (let x = -bridgeHalf; x <= bridgeHalf; x += 2) ctx.lineTo(x, crest(x))
  ctx.lineTo(bridgeHalf, 0)
  ctx.ellipse(0, 0, 39, 31, 0, 0, Math.PI, true)
  ctx.closePath()
  ctx.fillStyle = wash(ctx, 0, -33, 0, 0, stone, edge)
  ctx.fill()
  stroke(ctx, edge, 2)
  if (style.stones) drawBridgeStone(ctx, style)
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
    for (let x = -bridgeHalf; x <= bridgeHalf; x += 2) ctx.lineTo(x, crest(x) + y)
    stroke(ctx, edge, 5)
    stroke(ctx, stone, 2.8)
    if (snow) {
      ctx.beginPath()
      for (let x = -bridgeHalf; x <= bridgeHalf; x += 2) ctx.lineTo(x, crest(x) + y - 2.5)
      stroke(ctx, snow, y ? 3 : 4.5)
    }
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
  const { w, shore, night, season = 'summer', stage } = scene
  const scale = villageScale(scene)
  const light = night ? 'night' : 'day'
  let foliage = foliageBySeason[season][light]
  if (season === 'autumn' && (stage === 'green' || stage === 'turning')) {
    foliage = mixPalette(foliageBySeason.summer[light], foliage, stage === 'green' ? 0 : .52)
  }
  if (stage === 'bare') {
    foliage = night ? ['#151e2c', '#292534', '#3a3942', '#625456', '#936f5f']
      : ['#50463b', '#766246', '#917b57', '#b09467', '#d7ba84']
  }
  // 屋顶位置只取决于画布尺寸。昼夜与季节缓存复用相同的檐口。
  const dated = scene.titleScreen && scene.worldSeed != null && scene.yearIndex != null
  const style = {
    stones: dated ? bridgeHistory(scene.worldSeed, scene.yearIndex) : null,
    peach: scene.peach,
    night, season, scale, shore, stage, foliage, eaves: scene.eaves?.length ? null : scene.eaves,
    snow: stage === 'snow' && (night ? '#cfe6ff' : '#fffefa'),
    blossom: stage === 'bloom' && (night
      ? ['#34233e', '#65334e', '#a35077', '#ec91a8', '#ffdace']
      : ['#934356', '#cb6477', '#f899a9', '#ffc8c8', '#ffefe3']),
  }
  const width = w / scale
  const random = randomStream()
  ctx.save()
  ctx.translate(0, shore)
  ctx.scale(scale, scale)
  ctx.beginPath()
  ctx.rect(0, -shore / scale, width, shore / scale)
  ctx.clip()
  hills(ctx, width, style, random)
  // 竖屏让远塔靠近桥头，避开右侧的握竿手。
  pagoda(ctx, width * (w < scene.h * .85 ? .67 : .82), style)
  // 超宽屏保持桥洞原有比例，两岸石墙各伸入桥头少许，倒影也随之接合。
  const center = width * .6
  const size = Math.min(1.28, width / 1360)
  const gap = Math.min(width * .06, (bridgeHalf - 2) * size)
  bank(ctx, width, 1, center - gap, style, random)
  bank(ctx, width, -1, width - center - gap, style, random)
  ctx.translate(center, 0)
  ctx.scale(size, size)
  bridge(ctx, style)
  ctx.restore()
  drawPeachTree(ctx, peachPosition(scene), style, random)
}
