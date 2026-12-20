import { houseAging } from '../environment/bankHistory.js'
import { mixColor } from './color.js'
import { fill, line, oval, stroke, wash } from './ink.js'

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

// 檐口为局部原点，石岸在 y=66。低檐留出燕巢，茶铺的正脊也是麻雀的落脚处。
function roof(c, { ink, rim, night, snow }, ridge, height) {
  const top = -height
  c.beginPath()
  c.moveTo(-58, -11)
  c.quadraticCurveTo(-47, -7, -ridge, top)
  c.lineTo(ridge, top)
  c.quadraticCurveTo(47, -7, 58, -11)
  c.quadraticCurveTo(54, 6, 0, 6)
  c.quadraticCurveTo(-54, 6, -58, -11)
  fill(c, wash(c, 0, top, 0, 6, night ? '#24405b' : '#597886', ink), rim, 1.3)
  for (let i = -10; i <= 10; i++) {
    const t = i / 10
    const end = 2 - 11 * t ** 4
    c.beginPath()
    c.moveTo(t * ridge, top + 1)
    c.quadraticCurveTo(t * (28 + ridge / 2), -10, t * 54, end)
    stroke(c, '#99b7bc80', 1)
    oval(c, t * 54, end, 1.65, 1.3, ink)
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
  const { timber, wood, light, lights, night } = p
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
  c.save()
  c.translate(0, -43)
  roof(c, p, 27, 30)
  c.restore()
  railing(c, -23, p)
  roof(c, p, 44, 10)
  for (const x of [-40, 40]) lantern(c, x, 16, night)
  railing(c, 51, p)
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
  const { ink, rim, plaster, shade, timber, glass, snow, lights, night } = p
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
  for (const [l, r, y] of steps) {
    c.fillStyle = wash(c, 0, y, 0, y + 10, '#13233863', '#13233800')
    c.fillRect(l, y, r - l, 10)
    c.beginPath()
    c.moveTo(l - 3, y - 5)
    c.quadraticCurveTo((l + r) / 2, y + 1, r + 3, y - 5)
    stroke(c, ink, 5)
    line(c, snow || rim, snow ? 3.5 : 1.3, l - 4, y - 8, l + 3, y - 5, r - 3, y - 5, r + 4, y - 8)
  }
  oval(c, 0, -18, 10, 10, lights[0] ? '#ffcb66' : glass, 0, ink, 2.7)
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
  lantern(c, 25, 27, night)
}

// 偏门民居，窗台摆一盆花，晾衣竿上搭着一长一短两块布。
function cottage(c, p) {
  const { timber, shade, plaster, wood, night, lights, snow, foliage, blossom } = p
  const laundry = p.side === 1
  if (!laundry) {
    c.fillStyle = plaster
    c.fillRect(-39, -31, 52, 35)
    lattice(c, p, -30, -25, 31, 20, lights[0])
    c.save()
    c.translate(-13, -30)
    c.scale(.66, .7)
    roof(c, p, 26, 28)
    c.restore()
  }
  c.fillStyle = wash(c, 0, 0, 0, 43, shade, plaster)
  c.fillRect(-50, -4, 100, 70)
  c.fillStyle = shade
  c.fillRect(-50, 55, 100, 11)
  door(c, 21, p)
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
    const leaves = blossom || foliage
    for (let i = 0; i < 6; i++) oval(c, -35 + i % 3 * 3, 37 - i, 3, 3, leaves[i % 4])
    c.fillStyle = timber
    c.fillRect(-36, 38, 9, 6)
    c.fillStyle = wood
    c.fillRect(-37, 37, 11, 2)
  }
  roof(c, p, laundry ? 35 : 44, laundry ? 29 : 15)
}

// 月洞门后留一片竹影，低墙前的漏窗让两座高屋之间透气。
function garden(c, p) {
  const { plaster, shade, ink, night, foliage, snow } = p
  c.fillStyle = wash(c, 0, 8, 0, 66, shade, plaster, plaster)
  c.fillRect(-56, 0, 112, 66)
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
  for (const x of [-18, -10, 17]) {
    line(c, foliage[0], 2, x, 64, x * .71, 12)
    for (let j = 0; j < 4; j++) {
      const dx = j % 2 ? 6 : -5
      oval(c, x * .84 + dx, 24 + j * 6, 7, 1.7, foliage[j % 3], dx * .12)
    }
  }
  c.restore()
  c.beginPath()
  c.arc(0, 42, 26, 0, Math.PI * 2)
  stroke(c, ink, 3)
  for (const x of [-42, 32]) lattice(c, p, x, 26, 10, 18, false)
  roof(c, p, 46, 11)
  if (snow) line(c, snow, 3, -25, 65, 25, 65)
}

function pavilion(c, p) {
  const { timber, wood, ink, rim, night } = p
  c.fillStyle = wood
  c.fillRect(-42, 1, 84, 10)
  for (const x of [-39, -25, 25, 39]) {
    c.fillStyle = timber
    c.fillRect(x - 2, 1, 4, 65)
    c.fillStyle = ink
    c.fillRect(x - 4, 57, 8, 9)
    line(c, wood, 3, x, 24, x * .57, 10)
  }
  railing(c, 42, p)
  roof(c, p, 4, 37)
  oval(c, 0, -43, 3.5, 6, ink, 0, rim)
  lantern(c, 0, 20, night)
}

function shop(c, p, tea) {
  const { timber, wood, plaster, shade, night, lights } = p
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
    lantern(c, -42, 19, night)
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
    for (const x of [-29, -17, 7]) {
      oval(c, x, 41, 4.5, 3.6, night ? '#78a497' : '#81bfad')
      line(c, '#f6f8d4', 1.8, x - 5, 39, x + 5, 39)
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const x = -40 + i * 20
      c.fillStyle = wash(c, x, 0, x + 19, 0, night ? '#102d47' : '#125067', night ? '#305265' : '#32798a')
      c.fillRect(x, 6, 19, 21)
      c.fillStyle = '#fce4b2'
      c.fillRect(x, 23, 19, 1.4)
      oval(c, x + 9, 16, 3.3, 3.3, '#fce4b2')
    }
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
    const palette = aging ? {
      ...base,
      plaster: mixColor(
        mixColor(base.plaster, night ? '#4e5f74' : '#cfc5ad', aging.patina * .72),
        night ? '#7f98b3' : '#ffffff',
        aging.fresh * .75,
      ),
      shade: mixColor(
        mixColor(base.shade, night ? '#1b2c43' : '#858f86', aging.patina * .65),
        night ? '#375274' : '#c0cac4',
        aging.fresh * .55,
      ),
      wood: mixColor(
        mixColor(base.wood, night ? '#482825' : '#7c533c', aging.patina * .5),
        night ? '#7a4033' : '#be7a4c',
        aging.fresh * .45,
      ),
    } : base
    c.save()
    c.translate(x, -15 - 66 * size)
    c.scale(size, size)
    house(c, { ...palette, lights }, tea)
    // 老墙根经十余年梅雨洇出青灰水渍与淡苔，新刷白墙后消退。
    if (aging?.stain > .12 && house !== pavilion) {
      c.save()
      c.globalAlpha *= aging.stain * (night ? .28 : .42)
      c.fillStyle = night ? '#182b3b' : '#6f7f6d'
      c.fillRect(-46, 54, 92, 12)
      oval(c, -22, 56, 15, 5, night ? '#1c333c' : '#5f765a')
      oval(c, 18, 57, 13, 4.5, night ? '#1c333c' : '#5f765a')
      c.restore()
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
