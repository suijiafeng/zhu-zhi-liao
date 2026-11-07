import { mixColor, mixPalette } from './color.js'
import { drawSeasonLayers } from './foliage.js'
import { drawWaterFeatures } from './vegetation.js'
import { bead, glint } from './waterDrops.js'
import { snowLoad, snowFall, frostTwig } from './branchSnow.js'

// 同一片叶子的向阳面、背光面和中脉。阵风先推开叶柄，再掀起叶尖。
const sunLeaves = [
  ['#163f2e', '#366326', '#9fb64d'],
  ['#15532e', '#518620', '#bdd34e'],
  ['#3f751c', '#8cb62b', '#f7e979'],
  ['#88a61f', '#d3d937', '#fff7a9'],
]
const moonLeaves = [
  ['#061b26', '#0d342d', '#5f8e62'],
  ['#0a292f', '#125041', '#689d72'],
  ['#0b4546', '#2e7363', '#add286'],
  ['#436c42', '#849448', '#f5c563'],
]
const autumnLeaves = [
  ['#682e22', '#a53f23', '#f69238'],
  ['#a4351c', '#df5421', '#ffd16a'],
  ['#cb561a', '#f59120', '#ffdc72'],
  ['#e78520', '#ffc83d', '#fff1a1'],
]
const autumnNight = [
  ['#361d32', '#5b2431', '#bd5030'],
  ['#642537', '#982e34', '#ea7754'],
  ['#832b22', '#c14c24', '#f2a847'],
  ['#ab4c21', '#e28a2c', '#ffca6b'],
]
const winterLeaves = [
  ['#162c37', '#204153', '#738798'],
  ['#183e47', '#31656b', '#98bcbf'],
  ['#305661', '#67968d', '#cee8eb'],
  ['#40736d', '#82ab9a', '#e5f6fa'],
]
const winterNight = [
  ['#0d1c33', '#153352', '#5181a5'],
  ['#0d2840', '#26455e', '#709db8'],
  ['#192e49', '#395668', '#abbdd2'],
  ['#20536e', '#6092a4', '#d0dcfe'],
]

function leafPalette(season, darkness) {
  const sun = season === 'autumn' ? autumnLeaves : season === 'winter' ? winterLeaves : sunLeaves
  const moon = season === 'autumn' ? autumnNight : season === 'winter' ? winterNight : moonLeaves
  if (darkness === 0) return sun
  if (darkness === 1) return moon
  return sun.map((shades, i) => mixPalette(shades, moon[i], darkness))
}

function blossom(ctx, x, y, size, tilt, colors) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(size, size * .85)
  ctx.beginPath()
  for (let i = 0; i < 5; i++) {
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-8, -7, -6, -15, 0, -12)
    ctx.bezierCurveTo(7, -15, 8, -7, 0, 0)
    ctx.rotate(2 * Math.PI / 5)
  }
  ctx.fillStyle = colors.petal
  ctx.fill()
  ctx.lineWidth = 1.2
  ctx.strokeStyle = colors.edge
  ctx.stroke()
  ctx.fillStyle = '#c74969'
  ctx.beginPath()
  ctx.arc(0, 0, 4, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#ffe99a'
  ctx.fillRect(-1, -3, 3, 3)
  ctx.fillRect(-3, 1, 2, 2)
  ctx.restore()
}

const lobes = [[-4, -18], [5, -10], [12, -30], [15, -16], [30, -24],
  [24, -8], [45, 0], [23, 7], [32, 20], [14, 14], [11, 28], [5, 10], [-4, 17]]

function maple(ctx, shades) {
  ctx.beginPath()
  ctx.moveTo(0, 0)
  for (const [x, y] of lobes) ctx.lineTo(x, y)
  ctx.closePath()
  ctx.fillStyle = shades[1]
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = shades[0]
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-8, 0)
  ctx.lineTo(37, 0)
  ctx.moveTo(24, -18)
  ctx.lineTo(3, 0)
  ctx.lineTo(26, 16)
  ctx.strokeStyle = shades[2]
  ctx.stroke()
}

function blade(ctx, length, breadth, tip, shades) {
  const mid = tip * .37 - length * .15
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(length * .39, mid - breadth, length, tip)
  ctx.quadraticCurveTo(length * .51, mid + breadth, 0, 0)
  ctx.fillStyle = shades[0]
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(length * .39, mid - breadth, length, tip)
  ctx.quadraticCurveTo(length * .48, mid, 0, 0)
  ctx.fillStyle = shades[1]
  ctx.fill()
  ctx.strokeStyle = shades[2]
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(1, 0)
  ctx.quadraticCurveTo(length * .39, mid - 2, length * .89, tip * .8 - 2)
  ctx.stroke()
}

// 每段雪沿主枝取三个控制点，越陡的枝段留雪越薄。
function snowCaps(ctx, reach, rise, bend, index, colors, load, t) {
  const at = u => u * rise + 2 * u * (1 - u) * bend
  const count = Math.ceil(reach / 76)
  for (let i = 0; i < count; i++) {
    const p = i * 3.7 + index
    const a = (i + .08) / count
    const b = (i + .85 + .14 * Math.sin(p)) / count
    const mid = (a + b) / 2
    const slope = (rise + 2 * bend * (1 - 2 * mid)) / reach
    const extra = load && mid > .56 ? (load.weight - .49) * colors.shedding * .95 : 0
    const depth = colors.snowDepth * (1 + .26 * Math.cos(p) + extra) / Math.hypot(1, slope)
    const x = a * reach, y = at(a)
    const end = b * reach, bottom = at(b)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x, y - depth, mid * reach, at(mid) - depth * 1.45, end, bottom - 1)
    ctx.quadraticCurveTo(mid * reach, at(mid) + 1, x, y)
    ctx.fillStyle = colors.snow
    ctx.fill()
    ctx.strokeStyle = '#89a9c8'
    ctx.lineWidth = 1.2
    ctx.stroke()
    if (colors.sunlit) {
      const pulse = Math.max(0, Math.cos(3 * t + p + colors.side)) ** 28
      glint(ctx, mid * reach, at(mid) - depth * .6, 11, pulse * colors.shedding)
    }
  }
}

// 主枝从边缘伸向画面，叶簇的位置和方向都由主枝同一条曲线给出。
function branch(ctx, x, y, dx, dy, bow, t, breeze, index, colors) {
  const { season, palette, snowDepth } = colors
  const winter = season === 'winter'
  const flowering = season === 'spring' && index !== 0 && index !== 3
  const load = winter && snowLoad(t, index, colors)
  const shake = colors.scare * Math.sin(33 * t + index)
  const flex = breeze * 22 + Math.sin(1.7 * t + index) * 6 + shake * 5
  const bend = bow + flex * .17
  const reach = dx + flex * .27
  const rise = dy + flex + (load?.lift || 0)
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(reach / 2, rise / 2 + bend, reach, rise)
  ctx.strokeStyle = flowering ? '#623934' : palette[0][0]
  ctx.lineWidth = flowering || winter ? 7 : 4
  ctx.stroke()
  ctx.strokeStyle = flowering ? '#b97a5f' : palette[2][1]
  ctx.lineWidth = 1.4
  ctx.stroke()
  if (snowDepth && index !== 3) snowCaps(ctx, reach, rise, bend, index, colors, load, t)
  const clusters = Math.max(3, Math.round(Math.hypot(dx, dy) / 88))
  for (let i = clusters; i > 0; i--) {
    const u = i / clusters
    const phase = i * 8.1 + index * 5.2
    ctx.save()
    ctx.translate(u * reach, u * rise + 2 * u * (1 - u) * bend)
    ctx.rotate(Math.atan2(rise + 2 * bend * (1 - 2 * u), reach) - breeze * .19)
    const spread = winter || flowering ? 1 : 2
    for (let j = -spread; j <= spread; j++) {
      const p = phase + j * 2.7
      const flutter = Math.sin(t * 3.4 + p) * .11 + .08 * Math.cos(t * 4.7 + p) + shake * .2
      const size = (82 + 24 * Math.cos(p * 5) + 9 * Math.sin(phase)) * (flowering || winter ? .68 : 1)
      const shade = Math.max(0, Math.round(1.36 + .97 * Math.sin(p) + .86 * (u - .5) - index * .09))
      ctx.save()
      ctx.rotate(.28 + j * (.9 / spread) + Math.sin(p) * .27 + flutter * .63)
      if ((flowering && j !== 0) || (winter && index % 2 === 0)) {
        // 小枝随主枝弯曲，花簇留在同一枝梢。
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(size * .38, -7, size, 0)
        ctx.strokeStyle = winter ? palette[0][0] : '#734435'
        ctx.lineWidth = 3
        ctx.stroke()
        if (winter && colors.rime) frostTwig(ctx, size, colors)
        if (flowering) {
          blossom(ctx, size * .48, -5, .91 + .18 * Math.sin(p), phase, colors)
          blossom(ctx, size, 0, 1.28 + .24 * Math.cos(p), p, colors)
        }
      } else if (season === 'autumn' && index !== 0 && index !== 3) {
        ctx.scale(size / 58, size / 64)
        maple(ctx, palette[shade])
      } else {
        const tip = size * (.18 + .12 * Math.sin(phase) + flutter)
        blade(ctx, size, size * (.17 + .035 * Math.sin(p + t * 2)), tip, palette[shade])
        if (colors.dew && j === 1) {
          ctx.globalAlpha *= colors.dew
          bead(ctx, size, tip, 4.3 + 1.6 * Math.sin(phase), Math.cos(t * 2.4 + phase))
        }
      }
      ctx.restore()
    }
    ctx.restore()
  }
  if (load) snowFall(ctx, reach, rise, bend, load, colors)
  ctx.restore()
}

function culm(ctx, palette, x, y, tilt, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  const bark = ctx.createLinearGradient(-r, 0, r, 0)
  bark.addColorStop(0, palette[0][0])
  bark.addColorStop(.5, palette[1][0])
  bark.addColorStop(.82, palette[1][1])
  bark.addColorStop(.91, palette[0][2])
  bark.addColorStop(1, palette[0][1])
  for (let j = 0; j < 5; j++) {
    ctx.fillStyle = bark
    ctx.fillRect(-r, -109, r * 2, 110)
    ctx.fillStyle = palette[0][0]
    ctx.fillRect(-r - 2, -5, r * 2 + 4, 7)
    ctx.fillStyle = palette[2][2]
    ctx.fillRect(-r - 1, -5, r * 2 + 2, 2)
    ctx.translate(0, -108)
  }
  ctx.restore()
}

function lantern(ctx, x, drop, size, t, breeze, darkness) {
  ctx.save()
  ctx.translate(x, -5)
  const swing = -.15 * breeze + Math.sin(t * 1.96 + drop) * .038
  ctx.rotate(swing)
  ctx.fillStyle = '#542c21'
  ctx.fillRect(-1.7, 0, 3.4, drop)
  ctx.translate(0, drop)
  ctx.scale(size, size)
  if (darkness) {
    ctx.save()
    ctx.globalAlpha *= darkness
    const halo = ctx.createRadialGradient(0, 0, 18, 0, 0, 143)
    halo.addColorStop(0, '#ffd55bcd')
    halo.addColorStop(.4, '#ff8e2859')
    halo.addColorStop(1, '#ff932600')
    ctx.fillStyle = halo
    ctx.fillRect(-143, -143, 286, 286)
    ctx.restore()
  }
  const gold = ctx.createLinearGradient(-24, 0, 24, 0)
  gold.addColorStop(0, '#742917')
  gold.addColorStop(.25, '#cb7328')
  gold.addColorStop(.66, '#ffeb7f')
  gold.addColorStop(1, '#bc5b18')
  const paper = ctx.createRadialGradient(16, 5, 4, 0, -5, 63)
  paper.addColorStop(0, mixColor('#ff944a', '#ffed92', darkness))
  paper.addColorStop(.52, mixColor('#ef4327', '#ffa42e', darkness))
  paper.addColorStop(.88, mixColor('#bb2518', '#e94119', darkness))
  paper.addColorStop(1, '#761318')
  ctx.beginPath()
  ctx.ellipse(0, 0, 56, 52, 0, 0, 2 * Math.PI)
  ctx.fillStyle = paper
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#ffba56'
  ctx.stroke()
  for (let j = -2; j <= 2; j++) {
    ctx.beginPath()
    ctx.moveTo(8 * j, -50)
    ctx.bezierCurveTo(31 * j, -37, 31 * j, 37, 8 * j, 50)
    ctx.strokeStyle = '#97201894'
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.strokeStyle = '#ffda718f'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }
  for (const y of [-52, 54]) {
    ctx.fillStyle = gold
    ctx.fillRect(-20, y - 5, 40, 10)
    ctx.fillRect(-23, y - 4, 46, 3)
    ctx.fillStyle = '#531915'
    ctx.fillRect(-19, y, 38, 2)
  }
  ctx.strokeStyle = '#ffe17c'
  ctx.lineWidth = 2.2
  for (let j = -2; j <= 2; j++) {
    const dx = 14 * j, dy = 43 - Math.abs(j) * 3
    ctx.beginPath()
    ctx.moveTo(dx - 6, dy - 6)
    ctx.quadraticCurveTo(dx - 3, dy - 7, dx, dy)
    ctx.quadraticCurveTo(dx + 3, dy - 7, dx + 6, dy - 6)
    ctx.stroke()
    ctx.fillStyle = '#ffe17c'
    ctx.fillRect(dx - 1.6, dy - 11, 3.2, 4)
  }
  ctx.translate(0, 58)
  ctx.rotate(swing * 1.6 + .05 * Math.sin(2.8 * t))
  ctx.fillStyle = gold
  ctx.fillRect(-2, -1, 4, 22)
  ctx.beginPath()
  ctx.arc(0, 20, 6, 0, Math.PI * 2)
  ctx.fill()
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath()
    ctx.moveTo(i * .58, 25)
    const tip = 9 * breeze + 6 * Math.sin(3.2 * t + i * .13)
    ctx.quadraticCurveTo(i * .72, 56, i * 2.4 + tip, 81 + 4 * Math.cos(i))
    ctx.strokeStyle = ['#e39a21', '#ffe377', '#ba571c'][(i + 6) % 3]
    ctx.lineWidth = 2.7
    ctx.stroke()
  }
  ctx.restore()
}

export function drawCanopy(ctx, scene, t, wind) {
  const { w, h, darkness, waterside, detailAlpha = 1 } = scene
  const scale = Math.min(1.15, w / 990, h / 960)
  const tall = h / w > 1.2
  for (const side of [1, -1]) {
    const left = side === 1
    const x = left ? 0 : w
    const breeze = side * wind(x + side * 120)
    const span = .37 * w / scale
    ctx.save()
    ctx.translate(x, 0)
    ctx.scale(side * scale, scale)
    drawSeasonLayers(ctx, scene, season => {
      const colors = {
        season, palette: leafPalette(season, darkness),
        side, scare: scene.motion?.scare ?? 0,
        rime: waterside === 'rime' ? detailAlpha : 0,
        dew: waterside === 'dew' ? detailAlpha : 0,
        sunlit: waterside === 'sunlitSnow',
        shedding: waterside === 'bambooSnow' || waterside === 'sunlitSnow' ? detailAlpha : 0,
        petal: mixColor('#ffe1dc', '#ff9db1', darkness),
        edge: mixColor('#ed8797', '#bc526b', darkness),
        snow: mixColor('#fcffff', '#b0d4ef', darkness),
        snowDepth: (season === 'winter' ? 9 : 0) + (scene.snow || 0) * 5,
      }
      branch(ctx, -23, 74, span * .66, -102, 36, t, breeze, 0, colors)
      branch(ctx, -15, -6, span * .84, 71, -44, t, breeze, 4, colors)
      branch(ctx, span * .34, -37, span * .64, 92, -4, t, side * wind(x + side * span * scale), 1, colors)
      branch(ctx, 36, -40, span * .47, left ? 207 : 184, -77, t, breeze, 2, colors)
      branch(ctx, -46, 9, 86, (left ? 250 : 201) + (tall ? 92 : 0), -12, t, breeze, 3, colors)
      culm(ctx, colors.palette, -32, left ? 307 : 248, .53, 14)
      culm(ctx, colors.palette, -41, left ? 385 : 306, .61, 7)
    })
    if (left) lantern(ctx, 197, tall ? 309 : 247, .62, t, breeze, darkness)
    const drop = left ? (tall ? 146 : 106) : (tall ? 232 : 189)
    lantern(ctx, left ? 134 : 123, drop, left ? 1.03 : .94, t, breeze, darkness)
    ctx.restore()
  }
}

export function drawFallingLeaves(ctx, scene, t, wind) {
  drawWaterFeatures(ctx, scene, t)
  drawSeasonLayers(ctx, scene, season => fallingLeaves(ctx, scene, season, t, wind))
}

const landing = [.39, .79, .32, .68, .18, .85, .34, .62, .28, .92, .16, .81]

function fallingLeaves(ctx, scene, season, t, wind) {
  const { w, h, shore, darkness = scene.night ? 1 : 0 } = scene
  if (season === 'winter') return
  const spring = season === 'spring'
  const autumn = season === 'autumn'
  const palette = leafPalette(season, darkness)
  const opacity = ctx.globalAlpha
  const count = spring ? 12 : autumn ? 8 : 4
  for (let i = 0; i < count; i++) {
    const elapsed = (t + i * 4.8) % (15 + i % 4 * 1.6)
    const afloat = elapsed - 7.5
    if (afloat > 4) continue
    const p = Math.min(1, elapsed / 7.5)
    const phase = elapsed * 2.17 + i * 17
    const x = w * landing[i]
    const y = shore + (h - shore) * (.24 + i % 4 * .12)
    const air = wind(x)
    ctx.save()
    if (afloat >= 0) {
      // 水圈留在落点，叶子继续漂流。
      const radius = 3 + (spring ? 15 : 26) * afloat
      ctx.globalAlpha = opacity * .68 * Math.max(0, 1 - afloat * .45)
      ctx.strokeStyle = mixColor('#fffbd2', '#bde9ff', darkness)
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.ellipse(x, y, radius, radius * .17, 0, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.translate(x + 9 * afloat, y + Math.sin(afloat * 3) * 2)
      ctx.globalAlpha = opacity * Math.min(1, 4 - afloat)
      ctx.scale(.25, .12)
    } else {
      const sway = 46 * Math.sin(phase) + 32 * air + w * (i >= 4 && x > w / 2 ? .08 : -.13)
      ctx.translate(x + sway * (1 - p), y * p + 9 * Math.sin(phase * 2) * (1 - p))
      ctx.rotate(.61 * Math.cos(phase) + .29)
      ctx.scale(.25, .23 * Math.cos(phase * 1.72))
    }
    if (spring) {
      ctx.beginPath()
      ctx.moveTo(-29, 0)
      ctx.bezierCurveTo(-12, -21, 34, -29, 24, 0)
      ctx.bezierCurveTo(38, 20, -14, 29, -29, 0)
      ctx.fillStyle = mixColor('#ffd7da', '#ffb5c4', darkness)
      ctx.fill()
      ctx.strokeStyle = '#e87488'
      ctx.lineWidth = 3
      ctx.stroke()
    } else if (autumn) {
      ctx.translate(-9, 0)
      ctx.scale(1.7, 1.7)
      maple(ctx, palette[1 + i % 3])
    } else {
      ctx.translate(-45, -5)
      blade(ctx, 93, 34, 15, palette[3])
    }
    ctx.restore()
  }
}
