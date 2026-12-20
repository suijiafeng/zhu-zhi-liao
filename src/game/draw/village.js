import { bridgeHistory, villageHistory } from '../environment/bankHistory.js'
import { drawBridgeStone } from './bridgeStone.js'
import { mixColor, mixPalette } from './color.js'
import { fill, line, oval, stroke, wash } from './ink.js'
import { drawHouses } from './houses.js'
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

// 远塔的每一层都有檐底、斗拱和窗格；白天呈暗木窗洞，入夜透暖灯，随一代人（16～20年）风化、生苔、搭架修缮并焕新。
function pagoda(ctx, x, { night, snow, season, village }) {
  const state = village?.pagoda
  const patina = state?.patina ?? 0
  const fresh = state?.fresh ?? 0
  const moss = state?.moss ?? 0
  ctx.save()
  ctx.translate(x, -199)
  // 低矮的院墙后仍能看到塔身下部，向下接到岸上，前面的树篱会挡住塔脚。
  ctx.fillStyle = night ? '#132942' : mixColor(mixColor('#8a8f83', '#6b7268', patina), '#9ca298', fresh * .45)
  ctx.fillRect(-18, 114, 36, 69)
  ctx.fillStyle = night ? '#263544' : mixColor(mixColor('#c2b496', '#9e937d', patina), '#d4c6a8', fresh * .5)
  ctx.fillRect(-21, 120, 42, 63)
  ctx.fillStyle = fresh > .45 ? (night ? '#c8a55d' : '#b8893c') : (night ? '#0b1c37' : '#436073')
  ctx.fillRect(-1, -25, 2, 30)
  for (let j = 0; j < 4; j++) oval(ctx, 0, -19 + j * 5, 1 + j * .5, 2, ctx.fillStyle)
  const mossTone = season === 'autumn' ? (night ? '#3d4032' : '#85854b') : (night ? '#1c3e3a' : '#5e8453')
  for (let i = 0; i < 5; i++) {
    const r = 21 + i * 2
    const wall = night
      ? mixColor('#381f29', '#4c262a', fresh * .45)
      : mixColor(mixColor('#bb8b69', '#8a6b57', patina), '#ce7b55', fresh * .65)
    ctx.fillStyle = wall
    ctx.fillRect(-r * .6, 11, r * 1.2, 20)
    ctx.fillStyle = night ? '#ffcd64' : '#3a4a57'
    for (let j = -2; j <= 2; j++) ctx.fillRect(j * r * .23 - 1.8, 17, 3.6, 6)
    ctx.beginPath()
    ctx.moveTo(-r, 6)
    ctx.quadraticCurveTo(-r * .66, 12, 0, i ? 1 : -7)
    ctx.quadraticCurveTo(r * .66, 12, r, 6)
    ctx.quadraticCurveTo(r * .79, 22, -r * .9, 13)
    ctx.closePath()
    ctx.fillStyle = night ? '#081d3d' : mixColor('#42637a', '#576d72', patina * .45)
    ctx.fill()
    stroke(ctx, night ? '#dea868' : '#fff2ca', 1)
    if (moss > .32 && !snow && i >= 1 && i <= 3) {
      ctx.save()
      ctx.globalAlpha *= Math.min(.7, (moss - .25) * .85)
      const side = i % 2 ? 1 : -1
      oval(ctx, side * (r * .72), 8, 3.5, 1.4, mossTone)
      line(ctx, mossTone, .9, side * (r * .72), 7.5, side * (r * .78), 3.5)
      ctx.restore()
    }
    if (snow) {
      ctx.beginPath()
      ctx.moveTo(-r, 5)
      ctx.quadraticCurveTo(-r * .66, 11, 0, i ? 0 : -8)
      ctx.quadraticCurveTo(r * .66, 11, r, 5)
      stroke(ctx, snow, 3)
    }
    ctx.translate(0, 22)
  }
  // 远塔修缮年在顶层两檐外侧竖起一圈轻细竹脚手架，次年朱檐焕新。
  if (state?.scaffold) {
    ctx.translate(0, -110)
    const pole = night ? '#6f5f49' : '#baa068'
    ctx.save()
    ctx.globalAlpha *= .84
    for (const px of [-24, -10, 10, 24]) line(ctx, pole, 1.35, px, -4, px, 58)
    for (const py of [8, 28, 48]) line(ctx, pole, 1.1, -26, py, 26, py)
    line(ctx, pole, .95, -24, 48, 24, 8)
    ctx.restore()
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

// 远岸石墙脚随年代更替系船木桩，部分年份静静泊着一叶空乌篷小舟。
function drawQuayLife(ctx, side, end, { night, snow, village }) {
  if (!village || end < 140) return
  const postWood = night ? '#3b2c2a' : '#73513a'
  const postCap = night ? '#6f5c4e' : '#b28f66'
  for (const frac of [.24, .56, .82]) {
    const px = end * frac
    ctx.fillStyle = postWood
    ctx.fillRect(px - 2, -22, 4, 10)
    ctx.fillStyle = postCap
    ctx.fillRect(px - 2.3, -22.5, 4.6, 2)
  }
  const boat = village.mooredBoat
  if (!boat || boat.side !== side) return
  const bx = end * boat.pos
  const hull = night ? '#1b2738' : '#463329'
  const deck = night ? '#344052' : '#806145'
  const canopy = boat.darkCanopy
    ? (night ? '#162336' : '#313d48')
    : (night ? '#2c3849' : '#6f6553')
  ctx.save()
  ctx.translate(bx, -1)
  // 系缆绳拴在旁侧木桩上
  ctx.fillStyle = postWood
  ctx.fillRect(-30, -21, 3.5, 10)
  line(ctx, night ? '#6c6860' : '#9c8c6e', .95, -28, -17, -18, -5)
  // 船身与乌篷
  ctx.beginPath()
  ctx.moveTo(-24, -4)
  ctx.quadraticCurveTo(-20, 0, 0, 0)
  ctx.quadraticCurveTo(20, 0, 24, -4.5)
  ctx.lineTo(20, -6.5)
  ctx.lineTo(-20, -6)
  ctx.closePath()
  fill(ctx, hull, deck, .9)
  ctx.beginPath()
  ctx.moveTo(-11, -5.5)
  ctx.quadraticCurveTo(-9, -15, 0, -15.5)
  ctx.quadraticCurveTo(9, -15, 11, -5.5)
  ctx.closePath()
  fill(ctx, canopy, deck, .9)
  if (snow) {
    ctx.beginPath()
    ctx.moveTo(-9, -12)
    ctx.quadraticCurveTo(0, -16.5, 9, -12)
    stroke(ctx, snow, 2.2)
  }
  ctx.restore()
}

function bank(ctx, width, side, end, style, random) {
  const { night, snow, season, village } = style
  ctx.save()
  if (side === -1) {
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
  }
  for (let x = end, slot = 0; x >= -60; x -= 52, slot++) {
    const size = 1.6 - x / end
    const growth = village ? village.thicketGrowth(side, slot) : 1
    thicket(ctx, x, -72 * size * (.92 + .08 * growth), 58 * size * growth, style, random)
  }
  drawHouses(ctx, width, side, end, style, random)
  ctx.fillStyle = night ? '#16263a' : '#4f6461'
  ctx.fillRect(0, -16, end + 24, 16)
  const mossTone = season === 'autumn' ? (night ? '#3d4032' : '#7b7c48') : (night ? '#1c3e3a' : '#547b4d')
  for (let x = 0, seg = 0; x < end; x += 24, seg++) {
    const segAge = village ? village.bankStone(side, seg) : null
    for (let j = 0; j < 2; j++) {
      let tone = night ? '#364153' : x % 72 ? '#abac93' : '#c5bca2'
      if (segAge) {
        if (segAge.fresh > .2) tone = mixColor(tone, night ? '#576880' : '#e5dcc3', segAge.fresh * .68)
        if (segAge.moss > .25) tone = mixColor(tone, night ? '#20383a' : '#71856c', (segAge.moss - .25) * .65)
      }
      ctx.fillStyle = tone
      ctx.fillRect(x - 10 * j, -16 + j * 7, 23, 6)
    }
    ctx.fillStyle = snow || (night ? '#bc9952' : '#ffe4ac')
    ctx.fillRect(x, snow ? -19 : -17, 24, snow ? 4 : 1.6)
    if (segAge && segAge.grass > .35 && !snow) {
      ctx.save()
      ctx.globalAlpha *= Math.min(.75, (segAge.grass - .3) * .9)
      oval(ctx, x + 9, -14.5, 4.5, 1.5, mossTone)
      line(ctx, mossTone, 1, x + 8, -15, x + 6.5, -10.5)
      line(ctx, mossTone, 1, x + 11, -15, x + 13, -11)
      ctx.restore()
    }
    if (random() < .58) thicket(ctx, x, -17, 6 + 17 * random(), style, random)
  }
  drawQuayLife(ctx, side, end, style)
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
    // 村落兴旺年间，石桥两端石柱挂出暖色桥头灯笼。
    if (style.village?.festive && Math.abs(x) === 130) {
      if (night) {
        const halo = ctx.createRadialGradient(x, y - 18, 1.5, x, y - 18, 14)
        halo.addColorStop(0, '#ffae38cc')
        halo.addColorStop(1, '#ff801400')
        ctx.fillStyle = halo
        ctx.fillRect(x - 14, y - 32, 28, 28)
      }
      oval(ctx, x, y - 18.5, 3.2, 4.4, night ? '#ff8b2b' : '#c63d28', 0, edge, .7)
      oval(ctx, x + .4, y - 18.5, 1.8, 3.2, night ? '#ffe47a' : '#f27c44')
    }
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
    village: dated ? villageHistory(scene.worldSeed, scene.yearIndex) : null,
    worldSeed: dated ? scene.worldSeed : null,
    yearIndex: dated ? scene.yearIndex : null,
    titleScreen: !!scene.titleScreen,
    coupletFade: scene.natural?.villagePulse?.coupletFade ?? 0,
    peach: scene.peach,
    night, season, scale, shore, stage, foliage,
    eaves: scene.eaves?.length ? null : scene.eaves,
    houses: scene.houses?.length ? null : scene.houses,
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
