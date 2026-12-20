import { houseAging } from '../environment/bankHistory.js'
import { mixColor } from './color.js'
import { fill, line, oval, stroke, wash } from './ink.js'

const lanternTones = [
  { body: ['#c43f28', '#f6621a'], glow: ['#f06734', '#ffdb61'], core: ['#ffbc73', '#fff3b2'] },
  { body: ['#c67b27', '#f09f2e'], glow: ['#f2b950', '#ffe78a'], core: ['#ffe39c', '#fff9cf'] },
  { body: ['#a82628', '#e63e28'], glow: ['#e25338', '#ff9b54'], core: ['#ffbe85', '#ffefb8'] },
]

function lantern(ctx, x, y, night, tint = 0) {
  const tone = lanternTones[tint % lanternTones.length]
  const n = night ? 1 : 0
  if (night) {
    const halo = ctx.createRadialGradient(x, y, 3, x, y, 24)
    halo.addColorStop(0, tint === 1 ? '#ffc34fde' : '#ff9424de')
    halo.addColorStop(1, '#ff790000')
    ctx.fillStyle = halo
    ctx.fillRect(x - 24, y - 24, 48, 48)
  }
  ctx.fillStyle = '#75412c'
  ctx.fillRect(x - .8, y - 15, 1.6, 23)
  ctx.fillStyle = '#efab39'
  ctx.fillRect(x - 1.2, y + 6, 2.4, 6)
  oval(ctx, x, y, 5.5, 8.2, tone.body[n])
  oval(ctx, x + .9, y, 3.7, 7, tone.glow[n])
  ctx.fillStyle = tone.core[n]
  ctx.fillRect(x + 1, y - 4.7, 1.2, 8.3)
}

// 檐口为局部原点，石岸在 y=66。低檐留出燕巢，茶铺的正脊也是麻雀的落脚处。
function roof(c, { ink, rim, night, snow, aging, season }, ridge, height) {
  const top = -height
  const tileTop = aging
    ? mixColor(
      mixColor(night ? '#24405b' : '#597886', night ? '#2b3d4a' : '#6a7973', aging.patina * .55),
      night ? '#1d3c5c' : '#4a6e82',
      aging.fresh * .55,
    )
    : (night ? '#24405b' : '#597886')
  c.beginPath()
  c.moveTo(-58, -11)
  c.quadraticCurveTo(-47, -7, -ridge, top)
  c.lineTo(ridge, top)
  c.quadraticCurveTo(47, -7, 58, -11)
  c.quadraticCurveTo(54, 6, 0, 6)
  c.quadraticCurveTo(-54, 6, -58, -11)
  fill(c, wash(c, 0, top, 0, 6, tileTop, ink), rim, 1.3)
  for (let i = -10; i <= 10; i++) {
    const t = i / 10
    const end = 2 - 11 * t ** 4
    c.beginPath()
    c.moveTo(t * ridge, top + 1)
    c.quadraticCurveTo(t * (28 + ridge / 2), -10, t * 54, end)
    stroke(c, '#99b7bc80', 1)
    oval(c, t * 54, end, 1.65, 1.3, ink)
  }
  // 刚修缮完的屋顶可见几片新补的深青瓦；老瓦脊与檐角生出淡苔与细草。
  if (aging?.reTile && !snow) {
    const tile = night ? '#1b3855' : '#3a5d73'
    const dir = aging.style % 2 ? 1 : -1
    c.save()
    c.globalAlpha *= .55 * (.4 + .6 * aging.fresh)
    for (const k of [.26, .48]) {
      const rx = dir * (ridge * k + 12 * k)
      const ry = top * (1 - k * .65) - 3 * k
      c.fillStyle = tile
      c.fillRect(rx - 5, ry, 10, 5.5)
    }
    c.restore()
  }
  if (aging?.moss > .25 && !snow) {
    const mossTone = season === 'autumn'
      ? (night ? '#3c3e32' : '#85854b')
      : (night ? '#1c3e3a' : '#5e8453')
    c.save()
    c.globalAlpha *= Math.min(.72, (aging.moss - .2) * .85)
    for (const k of [-.62, .12, .72]) {
      const mx = k * Math.max(ridge, 16)
      oval(c, mx, top + 1.5, 4.2, 1.7, mossTone)
    }
    const tuftX = (aging.style % 2 ? -1 : 1) * Math.max(ridge * .65, 6)
    line(c, mossTone, 1.1, tuftX, top, tuftX - 2.2, top - 5.2)
    line(c, mossTone, 1.1, tuftX, top, tuftX + 1.8, top - 4.6)
    c.restore()
  }
  if (snow) {
    c.beginPath()
    c.moveTo(-57, -12)
    c.quadraticCurveTo(-46, -8, -ridge, top - 1)
    c.lineTo(ridge, top - 1)
    c.quadraticCurveTo(46, -8, 57, -12)
    c.bezierCurveTo(44, -2, 24, -8, 0, -4)
    c.bezierCurveTo(-14, -2, -39, -5, -57, -12)
    fill(c, wash(c, 0, top, 0, -3, snow, night ? '#6189b8' : '#c0d6e9'))
  }
  line(c, snow || rim, snow ? 4 : 2, -ridge - 3, top - 2, -ridge, top, ridge, top, ridge + 3, top - 2)
}

function drawWallPatch(c, { night, plaster, shade }, x, y, w, h) {
  c.save()
  c.globalAlpha *= night ? .38 : .52
  c.fillStyle = mixColor(plaster, shade, .55)
  c.fillRect(x, y, w, h)
  c.fillStyle = mixColor(plaster, night ? '#829bb5' : '#fffdf4', .45)
  c.fillRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4)
  c.restore()
}

function drawWallVine(c, { night, season, snow, aging }, x, topY, height, dir = 1) {
  if (!aging || aging.vine <= .18 || snow) return
  const reach = height * Math.min(1, aging.vine * 1.1)
  const stem = night ? '#1b2c25' : '#4a5d3b'
  const leaf = season === 'autumn'
    ? (night ? '#6e3730' : '#be5b33')
    : season === 'winter'
      ? (night ? '#2c373c' : '#6c6654')
      : (night ? '#1c4a3e' : '#4d8242')
  c.save()
  c.globalAlpha *= Math.min(.85, (aging.vine - .12) * .95)
  c.beginPath()
  c.moveTo(x, topY)
  c.quadraticCurveTo(x + dir * 5, topY + reach * .45, x + dir * 2, topY + reach)
  stroke(c, stem, 1.35)
  if (season !== 'winter') {
    const count = Math.max(3, Math.floor(reach / 7))
    for (let i = 0; i < count; i++) {
      const f = (i + .4) / count
      const lx = x + dir * (2.5 + Math.sin(i * 2.1) * 3.8)
      const ly = topY + reach * f
      oval(c, lx, ly, 3.2, 1.7, leaf, dir * (i % 2 ? .45 : -.35))
    }
  }
  c.restore()
}

function drawBambooBlind(c, { night }, x, y, w, h) {
  c.save()
  c.fillStyle = night ? '#594b3a' : '#c9aa6e'
  c.fillRect(x, y, w, h)
  c.strokeStyle = night ? '#312622' : '#7b5c34'
  c.lineWidth = .75
  for (let sy = y + 2.5; sy < y + h; sy += 2.6) {
    c.beginPath()
    c.moveTo(x, sy)
    c.lineTo(x + w, sy)
    c.stroke()
  }
  c.fillStyle = night ? '#7a6349' : '#9c7843'
  c.fillRect(x - .8, y + h - 1.5, w + 1.6, 2)
  c.restore()
}

function drawScaffold(c, { night, snow }, topY) {
  const pole = night ? '#6c5d48' : '#b7975c'
  const tie = night ? '#332822' : '#5e4429'
  const tarp = night ? '#54667a' : '#eae4d2'
  c.save()
  c.globalAlpha *= .88
  // 立杆与横杆
  for (const px of [-46, -2, 44]) line(c, pole, 2.2, px, topY, px, 66)
  for (let py = 50; py >= topY + 6; py -= 24) {
    line(c, pole, 1.7, -49, py, 47, py)
    for (const px of [-46, -2, 44]) oval(c, px, py, 1.5, 1.5, tie)
  }
  // 斜撑
  line(c, pole, 1.35, -46, 50, -2, Math.max(topY + 6, 26))
  line(c, pole, 1.35, -2, 50, 44, Math.max(topY + 6, 26))
  // 搭在脚手架一侧的防尘灰布与墙脚灰桶
  c.save()
  c.globalAlpha *= .72
  c.fillStyle = tarp
  c.fillRect(10, 26, 28, 22)
  stroke(c, tie, .7)
  c.restore()
  if (!snow) {
    c.fillStyle = night ? '#48525d' : '#a8a090'
    c.fillRect(-35, 57, 9, 8)
    c.fillStyle = night ? '#8ea2b8' : '#f7f4e9'
    c.fillRect(-34, 57, 7, 2.2)
  }
  c.restore()
}

function lattice(c, { timber, glass, light }, x, y, w, h, lit) {
  c.fillStyle = timber
  c.fillRect(x - 2, y - 2, w + 4, h + 5)
  c.fillStyle = lit ? wash(c, 0, y, 0, y + h, '#db7027', '#ffe28a', '#ffb449') : glass
  c.fillRect(x, y, w, h)
  c.fillStyle = timber
  const panes = Math.round(w / 8)
  for (let i = 1; i < panes; i++) c.fillRect(x + w * i / panes - .7, y, 1.4, h)
  for (const dy of [5, h - 6]) c.fillRect(x, y + dy, w, 1.5)
  c.fillStyle = light
  c.fillRect(x - 3, y + h + 2, w + 6, 1.3)
}

function railing(c, y, { timber, light, snow }) {
  c.fillStyle = timber
  c.fillRect(-45, y + 10, 90, 4)
  for (let x = -44; x <= 44; x += 8) c.fillRect(x, y, 2.5, 11)
  c.fillRect(-46, y, 92, 3)
  c.fillStyle = snow || light
  c.fillRect(-46, y - 1, 92, snow ? 2.5 : 1)
}

// 临水木楼。上层挑出美人靠，下层的披檐遮住立柱与楼板的接合处。
function inn(c, p) {
  const { timber, wood, light, lights, night, aging, village, snow, foliage, blossom } = p
  c.fillStyle = timber
  c.fillRect(-44, -43, 88, 109)
  c.fillStyle = wood
  c.fillRect(-39, -36, 78, 96)
  for (let i = 0; i < 3; i++) {
    const x = i * 26 - 37
    lattice(c, p, x, -34, 21, 25, lights[i])
    lattice(c, p, x, 14, 21, 32, lights[i + 3])
  }
  for (const x of [-44, -16, 12, 40]) {
    c.fillStyle = timber
    c.fillRect(x, -45, 4, 111)
    c.fillStyle = light
    c.fillRect(x, -45, 1, 110)
  }
  // 临水木楼每代交替放下竹帘或在美人靠摆出花盆，老楼柱脚爬上细藤。
  if (aging && aging.midShift % 2 === 0 && !snow) {
    for (let i = 0; i < 3; i++) drawBambooBlind(c, p, i * 26 - 37, -34, 21, 8.5)
  }
  c.save()
  c.translate(0, -43)
  roof(c, p, 27, 30)
  c.restore()
  railing(c, -23, p)
  if (aging && aging.midShift % 2 === 1 && !snow) {
    const leaves = blossom || foliage
    for (const px of [-26, 26]) {
      for (let k = 0; k < 4; k++) oval(c, px + (k - 1.5) * 2.2, -26 - (k % 2) * 2.2, 2.5, 2.2, leaves[k % 4])
      c.fillStyle = night ? '#5d473d' : '#a85a3a'
      c.fillRect(px - 3.5, -25, 7, 4)
    }
  }
  roof(c, p, 44, 10)
  const lampTint = aging ? aging.style % 3 : 0
  for (const x of [-40, 40]) lantern(c, x, 16, night, lampTint)
  if (village?.festive) lantern(c, 0, 14, night, (lampTint + 1) % 3)
  railing(c, 51, p)
  drawWallVine(c, p, -43, 8, 48, 1)
}

function door(c, x, { timber, wood, light, night }) {
  c.fillStyle = timber
  c.fillRect(x - 18, 16, 36, 49)
  c.fillStyle = wood
  for (const dx of [-14, 1]) {
    c.fillRect(x + dx, 22, 13, 37)
    line(c, light, .8, x + dx, 58, x + dx, 22, x + dx + 12, 22)
    for (const y of [24, 47]) {
      c.fillStyle = '#32181045'
      c.fillRect(x + dx + 2, y, 9, y === 24 ? 14 : 10)
      c.fillStyle = wood
    }
  }
  for (const dx of [-4, 4]) oval(c, x + dx, 42, 1.8, 2.2, '#efbb68')
  line(c, night ? '#556478' : '#beb39a', 4, x - 22, 64, x + 22, 64)
}

// 马头墙的瓦帽逐级跌落，迎水一面有门罩，背面能看到相邻的坡顶。
function gable(c, p) {
  const { ink, rim, plaster, shade, timber, glass, snow, lights, night, aging, season, village } = p
  c.save()
  c.translate(14, -4)
  c.scale(.78, .92)
  roof(c, p, 22, 38)
  c.restore()
  const steps = [[-49, -31, -12], [-31, -17, -32], [-17, 15, -48], [15, 27, -32], [27, 43, -12]]
  c.fillStyle = wash(c, -41, -10, 50, 16, shade, plaster, plaster)
  for (const [l, r, y] of steps) {
    c.fillRect(l, y, r - l + .5, 66 - y)
  }
  if (aging?.patch) {
    drawWallPatch(c, p, -36, 8, 16, 14)
    drawWallPatch(c, p, 14, -10, 14, 11)
  }
  const mossTone = season === 'autumn' ? (night ? '#3d4032' : '#85854b') : (night ? '#1c3e3a' : '#5e8453')
  for (const [l, r, y] of steps) {
    c.fillStyle = wash(c, 0, y, 0, y + 10, '#13233863', '#13233800')
    c.fillRect(l, y, r - l, 10)
    c.beginPath()
    c.moveTo(l - 3, y - 5)
    c.quadraticCurveTo((l + r) / 2, y + 1, r + 3, y - 5)
    stroke(c, ink, 5)
    line(c, snow || rim, snow ? 3.5 : 1.3, l - 4, y - 8, l + 3, y - 5, r - 3, y - 5, r + 4, y - 8)
    if (aging?.moss > .25 && !snow && l !== -17) {
      c.save()
      c.globalAlpha *= Math.min(.72, (aging.moss - .2) * .85)
      oval(c, (l + r) / 2, y - 4.5, 4, 1.5, mossTone)
      line(c, mossTone, 1, (l + r) / 2, y - 5, (l + r) / 2 + (l < 0 ? -2 : 2), y - 9.5)
      c.restore()
    }
  }
  oval(c, 0, -18, 10, 10, lights[0] ? '#ffcb66' : glass, 0, aging?.fresh > .4 ? timber : ink, 2.7)
  for (const k of [-3, 3]) {
    line(c, timber, 1.6, k, -28, k, -8)
    line(c, timber, 1.6, -10, -18 + k, 10, -18 + k)
  }
  c.fillStyle = shade
  c.fillRect(-49, 57, 92, 9)
  c.fillRect(43, -5, 6, 71)
  door(c, 0, p)
  // 春联在初春鲜红，年末渐褪，来年重新贴新。
  const couplet = mixColor(night ? '#842720' : '#bb3021', night ? '#5d3738' : '#b27a6b', (p.coupletFade ?? 0) * .62)
  for (const x of [-21, 21]) {
    line(c, couplet, 4, x, 23, x, 54)
    for (let y = 26; y < 52; y += 5) line(c, '#f9b24d', 1, x - 1, y + 2, x + 1, y)
  }
  c.save()
  c.translate(0, 14)
  c.scale(.55, .52)
  roof(c, p, 34, 18)
  c.restore()
  const lampTint = aging ? aging.style % 3 : 0
  lantern(c, 25, 27, night, lampTint)
  if ((aging && aging.midShift % 2 === 1) || village?.festive) lantern(c, -25, 27, night, lampTint)
  drawWallVine(c, p, -45, -10, 56, 1)
}

// 偏门民居，窗台摆一盆花，晾衣竿上搭着一长一短两块布。
function cottage(c, p) {
  const { timber, shade, plaster, wood, night, lights, snow, foliage, blossom, aging, village } = p
  const laundry = p.side === 1
  if (!laundry) {
    c.fillStyle = plaster
    c.fillRect(-39, -31, 52, 35)
    if (aging?.patch) drawWallPatch(c, p, -8, -24, 14, 11)
    lattice(c, p, -30, -25, 31, 20, lights[0])
    c.save()
    c.translate(-13, -30)
    c.scale(.66, .7)
    roof(c, p, 26, 28)
    c.restore()
  }
  c.fillStyle = wash(c, 0, 0, 0, 43, shade, plaster)
  c.fillRect(-50, -4, 100, 70)
  if (aging?.patch) drawWallPatch(c, p, -44, 4, 18, 11)
  c.fillStyle = shade
  c.fillRect(-50, 55, 100, 11)
  door(c, 21, p)
  // 门檐跨代交替搭起竹挑檐，或挂上晒篮/门灯。
  if (aging && aging.style % 2 === 1) {
    c.save()
    c.fillStyle = night ? '#514132' : '#b28f53'
    c.beginPath()
    c.moveTo(2, 13)
    c.lineTo(41, 13)
    c.lineTo(44, 18)
    c.lineTo(-1, 18)
    c.closePath()
    c.fill()
    stroke(c, timber, .9)
    c.restore()
  } else if ((aging && aging.midShift === 2) || village?.festive) {
    lantern(c, 42, 26, night, aging ? aging.style % 3 : 0)
  } else if (aging && aging.midShift === 1 && !snow) {
    oval(c, 42, 34, 4.5, 5.5, night ? '#69533a' : '#c99f5c', 0, timber, .9)
    line(c, timber, .8, 39, 34, 45, 34)
  }
  lattice(c, p, -41, 16, 36, 25, lights[1])
  line(c, timber, 3, -46, 45, 0, 45)
  if (laundry && !snow) {
    line(c, wood, 2, -47, 9, 42, 9)
    // 首页与观景由 villageLife 动态绘制晾衣（下雨和大风自动收起、跨年换色）；对局保留静景。
    if (!p.titleScreen) {
      c.fillStyle = night ? '#704151' : '#c85d47'
      c.fillRect(-13, 9, 12, 19)
      c.fillStyle = night ? '#aec3c7' : '#ffe6ab'
      c.fillRect(-25, 9, 9, 13)
    }
  }
  if (!snow) {
    const potStyle = aging ? (aging.style + aging.midShift) % 4 : 0
    const tallPlant = potStyle >= 2
    const flowerDots = ['#f5a1ae', '#ffe36d', '#fff6e0', '#ef7d59']
    const leaves = blossom || foliage
    const count = tallPlant ? 8 : 6
    for (let i = 0; i < count; i++) {
      oval(c, -35 + (i % 3) * 3.2, 37 - i * (tallPlant ? 1.35 : 1), 3, 3, leaves[i % 4])
    }
    if (aging && potStyle % 2 === 1) {
      oval(c, -33, 31, 2.2, 2.2, flowerDots[aging.style])
      oval(c, -29, 34, 1.9, 1.9, flowerDots[aging.style])
    }
    c.fillStyle = potStyle % 2 === 1 ? (night ? '#4a6868' : '#6fa19a') : timber
    c.fillRect(-36, 38, 9, 6)
    c.fillStyle = wood
    c.fillRect(-37, 37, 11, 2)
  }
  drawWallVine(c, p, 47, 4, 46, -1)
  roof(c, p, laundry ? 35 : 44, laundry ? 29 : 15)
}

// 月洞门后留一片竹影，低墙前的漏窗让两座高屋之间透气。
function garden(c, p) {
  const { plaster, shade, ink, night, foliage, blossom, snow, aging } = p
  const growth = aging ? aging.gardenGrowth : .65
  // 庭中竹木随十余年生长探出院墙顶，翻修修剪后再归清朗。
  if (aging && growth > .48) {
    const peek = (growth - .48) / .52
    const leaves = blossom || foliage
    c.save()
    c.translate(-8 + (aging.style % 3) * 8, 2)
    line(c, foliage[0], 2, 0, 2, 6 * peek, -16 - 16 * peek)
    for (let i = 0; i < 6; i++) {
      const lx = -10 + i * 5.2 + 4 * peek
      const ly = -12 - (10 + (i % 3) * 5) * peek
      oval(c, lx, ly, 6.2 * (.6 + .4 * peek), 4.6 * (.6 + .4 * peek), leaves[i % 4])
      if (snow) oval(c, lx, ly - 2.2, 4.5 * peek, 2 * peek, snow)
    }
    c.restore()
  }
  c.fillStyle = wash(c, 0, 8, 0, 66, shade, plaster, plaster)
  c.fillRect(-56, 0, 112, 66)
  if (aging?.patch) drawWallPatch(c, p, -50, 8, 16, 13)
  c.save()
  c.beginPath()
  c.arc(0, 42, 26, 0, Math.PI * 2)
  c.clip()
  c.fillStyle = wash(c, 0, 17, 0, 65, foliage[0], foliage[2], night ? '#92855d' : '#f7e7b7')
  c.fillRect(-27, 15, 54, 52)
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i % 2 ? shade : plaster
    c.fillRect(-5 - i * 5, 55 + i * 4, 10 + i * 11, 3)
  }
  const stalks = growth > .7 ? [-20, -13, -6, 12, 19] : growth > .35 ? [-18, -10, 17] : [-15, 14]
  const topY = 34 - 24 * growth
  for (const x of stalks) {
    line(c, foliage[0], 2, x, 64, x * .71, topY)
    const leafCount = growth > .65 ? 5 : growth > .3 ? 4 : 2
    for (let j = 0; j < leafCount; j++) {
      const dx = j % 2 ? 6 : -5
      oval(c, x * .84 + dx, topY + 10 + j * 6, 7 * (.75 + .3 * growth), 1.7, foliage[j % 3], dx * .12)
    }
  }
  c.restore()
  c.beginPath()
  c.arc(0, 42, 26, 0, Math.PI * 2)
  stroke(c, ink, 3)
  for (const x of [-42, 32]) lattice(c, p, x, 26, 10, 18, false)
  drawWallVine(c, p, 49, 4, 44, -1)
  roof(c, p, 46, 11)
  if (snow) line(c, snow, 3, -25, 65, 25, 65)
}

function pavilion(c, p) {
  const { timber, wood, ink, rim, night, aging, snow } = p
  c.fillStyle = wood
  c.fillRect(-42, 1, 84, 10)
  for (const x of [-39, -25, 25, 39]) {
    c.fillStyle = timber
    c.fillRect(x - 2, 1, 4, 65)
    c.fillStyle = ink
    c.fillRect(x - 4, 57, 8, 9)
    line(c, wood, 3, x, 24, x * .57, 10)
  }
  // 凉亭每隔若干年挂上/收起短竹帘，檐下灯笼换色。
  if (aging && aging.midShift % 2 === 1 && !snow) {
    drawBambooBlind(c, p, -23, 11, 46, 7.5)
  }
  railing(c, 42, p)
  roof(c, p, 4, 37)
  oval(c, 0, -43, 3.5, 6, aging?.fresh > .45 ? '#d9a44b' : ink, 0, rim)
  lantern(c, 0, 20, night, aging ? aging.style % 3 : 0)
}

const shopAwnings = [
  { day: ['#125067', '#32798a'], night: ['#102d47', '#305265'], trim: '#fce4b2' }, // 靛青布庄
  { day: ['#8f3326', '#bd513c'], night: ['#4f2026', '#723539'], trim: '#ffe6b8' }, // 赭红酒肆
  { day: ['#2a5d48', '#487f64'], night: ['#153331', '#2b514a'], trim: '#f2e1a6' }, // 苍绿杂货
  { day: ['#976330', '#c48d4e'], night: ['#4e3525', '#704d34'], trim: '#fff1cc' }, // 暖杏点心铺
]

function shop(c, p, tea) {
  const { timber, wood, plaster, shade, night, lights, aging, village } = p
  c.fillStyle = wash(c, 0, 2, 0, 57, shade, plaster)
  c.fillRect(-48, -4, 96, 70)
  c.fillStyle = timber
  c.fillRect(-44, 2, 88, 64)
  for (let i = 0; i < 4; i++) {
    const x = -38 + i * 20
    lattice(c, p, x, 18, 16, 26, lights[i])
    c.fillStyle = wood
    c.fillRect(x, 49, 16, 12)
  }
  roof(c, p, tea ? 21 : 36, tea ? 38 : 25)
  if (tea) {
    lantern(c, -42, 19, night, aging ? aging.style % 3 : 0)
    line(c, timber, 2, 24, 10, 49, 10)
    // 观景时由 villageLife 画随风轻摆的“茶”字幡，对局保留静景。
    if (!p.titleScreen) {
      c.fillStyle = night ? '#b74320' : '#a42c1c'
      c.fillRect(26, 10, 19, 34)
      c.fillStyle = '#ffedac'
      c.font = 'bold 16px "Kaiti SC", serif'
      c.textAlign = 'center'
      c.fillText('茶', 35.5, 32)
      line(c, '#efb953', 2, 26, 40, 45, 40)
    }
    line(c, wood, 4, -41, 45, 22, 45)
    // 茶铺柜台茶坛跨代变换釉色与数量。
    const jarGlaze = aging ? [
      night ? '#78a497' : '#81bfad',
      night ? '#7e5c45' : '#b27b4b',
      night ? '#6b87a8' : '#7ba6cc',
      night ? '#8e785a' : '#c6a76c',
    ][aging.style] : (night ? '#78a497' : '#81bfad')
    const jarSpots = !aging ? [-29, -17, 7]
      : aging.midShift === 0 ? [-29, -17, -5, 7]
      : aging.midShift === 1 ? [-29, -15, 7]
      : aging.midShift === 2 ? [-27, 5]
      : [-31, -18, -5, 9]
    for (const x of jarSpots) {
      oval(c, x, 41, 4.5, 3.6, jarGlaze)
      line(c, '#f6f8d4', 1.8, x - 5, 39, x + 5, 39)
    }
  } else {
    const scheme = aging ? shopAwnings[aging.style] : shopAwnings[0]
    const pair = night ? scheme.night : scheme.day
    const fade = aging ? aging.patina * .35 : 0
    const c0 = mixColor(pair[0], night ? '#273545' : '#737b78', fade)
    const c1 = mixColor(pair[1], night ? '#3c4c5c' : '#8f968f', fade)
    for (let i = 0; i < 4; i++) {
      const x = -40 + i * 20
      c.fillStyle = wash(c, x, 0, x + 19, 0, c0, c1)
      c.fillRect(x, 6, 19, 21)
      c.fillStyle = scheme.trim
      c.fillRect(x, 23, 19, 1.4)
      oval(c, x + 9, 16, 3.3, 3.3, scheme.trim)
    }
    // 隔代挂出一块窄木招牌，兴旺年间门侧多挂一盏灯笼。
    if (aging && aging.style % 2 === 1) {
      c.fillStyle = timber
      c.fillRect(-48, 12, 5.5, 24)
      c.fillStyle = scheme.trim
      c.fillRect(-46.5, 16, 2.5, 16)
    }
    if (village?.festive) lantern(c, 42, 20, night, aging ? aging.style % 3 : 0)
  }
}

function houseMeta(house, side, tea, litMask) {
  if (house === inn) {
    return {
      kind: 'inn',
      roofY: -43, ridge: 27, roofHeight: 30,
      windows: [0, 1, 2].flatMap(i => [
        { x: i * 26 - 37, y: -34, w: 21, h: 25, lit: litMask[i], rail: true },
        { x: i * 26 - 37, y: 14, w: 21, h: 32, lit: litMask[i + 3] },
      ]),
    }
  }
  if (house === cottage) {
    const laundry = side === 1
    return {
      kind: 'cottage',
      roofY: 0, ridge: laundry ? 35 : 44, roofHeight: laundry ? 29 : 15,
      windows: laundry
        ? [{ x: -41, y: 16, w: 36, h: 25, lit: litMask[1] }]
        : [
          { x: -30, y: -25, w: 31, h: 20, lit: litMask[0] },
          { x: -41, y: 16, w: 36, h: 25, lit: litMask[1] },
        ],
    }
  }
  if (house === shop) {
    return {
      kind: 'shop',
      roofY: 0, ridge: tea ? 21 : 36, roofHeight: tea ? 38 : 25,
      windows: [0, 1, 2, 3].map(i => (tea
        ? { x: -38 + i * 20, y: 18, w: 16, h: 26, lit: litMask[i] }
        : { x: -38 + i * 20, y: 27, w: 16, h: 17, fullY: 18, fullH: 26, lit: litMask[i] })),
    }
  }
  if (house === gable) {
    return { kind: 'gable', windows: [{ round: true, x: 0, y: -18, r: 8.8, lit: litMask[0] }] }
  }
  if (house === garden) return { kind: 'garden', roofY: 0, ridge: 46, roofHeight: 11, windows: [] }
  return { kind: 'pavilion', roofY: 0, ridge: 4, roofHeight: 37, windows: [] }
}

// 两岸由桥头向外排，沿用原有间距和每一户的六个随机数。
// 灯火与建筑分开选，换季、入夜不会挪动燕巢，也不改变下游桃树的枝形。
const leftStreet = [pavilion, cottage, gable, inn, garden, shop, cottage]
const rightStreet = [garden, shop, inn, cottage, garden, gable, shop, cottage]
const beyondTea = [gable, cottage, garden, inn, shop]

export function drawHouses(c, width, side, end, style, random) {
  const { night, scale, shore, eaves, houses, worldSeed, yearIndex } = style
  const base = {
    ...style, side,
    ink: night ? '#07152b' : '#203749',
    rim: night ? '#7193b4' : '#ffedc0',
    timber: night ? '#321d22' : '#653b2a',
    wood: night ? '#62322a' : '#a2633e',
    light: night ? '#bc773f' : '#e7ac6a',
    glass: night ? '#192434' : '#374d52',
    shade: night ? '#263b57' : '#a6afaa',
    plaster: night ? '#647a94' : '#fffae6',
  }
  const street = side === 1 ? leftStreet : rightStreet
  let teaIndex = -1
  for (let x = end - 22, i = 0; x >= -90; i++) {
    const size = (.57 + 1.32 * (1 - x / end)) * (.81 + .28 * random())
    const litMask = Array.from({ length: 6 }, () => random() < .68)
    const lights = litMask.map(on => on && night)
    const tea = side === 1 && teaIndex === -1 && x < width * .34 && size > 1
    if (tea) teaIndex = i
    let house = street[i % street.length]
    if (tea) house = shop
    else if (teaIndex >= 0) house = beyondTea[(i - teaIndex - 1) % beyondTea.length]
    // 最外侧的房子有时超过两倍大，避免二楼越过岸景缓存上沿。
    if (house === inn && size > 1.95) house = pavilion
    const aging = worldSeed != null && yearIndex != null ? houseAging(worldSeed, yearIndex, side, i) : null
    const woodTones = night
      ? ['#62322a', '#6d362c', '#58342d', '#5c3c2e']
      : ['#a2633e', '#b25838', '#8e5e3d', '#9e6c42']
    const baseWood = aging ? woodTones[aging.style] : base.wood
    const palette = aging ? {
      ...base,
      aging,
      plaster: mixColor(
        mixColor(base.plaster, night ? '#4a5c72' : '#c9bda2', aging.patina * .78),
        night ? '#849eb8' : '#ffffff',
        aging.fresh * .82,
      ),
      shade: mixColor(
        mixColor(base.shade, night ? '#192a40' : '#7f897f', aging.patina * .68),
        night ? '#3a5578' : '#c6d0ca',
        aging.fresh * .6,
      ),
      wood: mixColor(
        mixColor(baseWood, night ? '#453130' : '#756657', aging.patina * .58),
        night ? '#854636' : '#c87747',
        aging.fresh * .55,
      ),
      timber: mixColor(
        mixColor(base.timber, night ? '#27242b' : '#594e46', aging.patina * .45),
        night ? '#462626' : '#7a3f28',
        aging.fresh * .45,
      ),
    } : base
    c.save()
    c.translate(x, -15 - 66 * size)
    c.scale(size, size)
    house(c, { ...palette, lights }, tea)
    // 老墙根经多年梅雨洇出青灰水渍与淡苔，新刷白墙后消退。
    if (aging?.stain > .12 && house !== pavilion) {
      c.save()
      c.globalAlpha *= aging.stain * (night ? .3 : .46)
      c.fillStyle = night ? '#182b3b' : '#687966'
      c.fillRect(-46, 54, 92, 12)
      oval(c, -22, 56, 15, 5, night ? '#1c333c' : '#577052')
      oval(c, 18, 57, 13, 4.5, night ? '#1c333c' : '#577052')
      c.restore()
    }
    // 修缮年搭起细竹脚手架，次年焕新撤架。
    if (aging?.scaffold) {
      drawScaffold(c, palette, house === inn ? -44 : house === gable ? -38 : -10)
    }
    c.restore()
    if (eaves || houses) {
      const record = {
        x: (side === 1 ? x : width - x) * scale,
        y: shore - (15 + 66 * size) * scale,
        size: size * scale,
        tea,
        side,
        index: i,
        laundry: side === 1 && house === cottage,
        ...houseMeta(house, side, tea, litMask),
      }
      if (eaves && house !== gable && size > 1 && x > 0) eaves.push(record)
      if (houses && x > -58 * size) houses.push(record)
    }
    x -= 93 * size
  }
}
