import { mixPalette } from './color.js'
import { thunderPhase } from '../environment/weather.js'

// 霞光会同时改变天顶、地平线和云底。远山雷暴只压暗背阳一岸的积云。
const embers = ['#54366c', '#ea5d5c', '#ffa43b', '#ffe39c', '#8b385c', '#ffb04b']
const thunderClouds = ['#1f2744', '#3d496a', '#8697aa', '#a8bac6', '#242943', '#929cb5']

export function emberLight(scene) {
  if (scene.skyEvent !== 'fieryClouds') return 0
  return (scene.skyAlpha ?? scene.detailAlpha ?? 1) * (1 - (scene.thunderstorm ?? 0))
}

export function skyColors(palette, scene) {
  const sky = scene.thunderstorm ? mixPalette(palette, thunderClouds, scene.thunderstorm * (1 - .55 * scene.darkness)) : palette
  return mixPalette(sky, embers, emberLight(scene))
}

export function stormColors(palette, scene) {
  if (scene.skyEvent !== 'distantStorm') return palette
  const storm = [...palette]
  storm[4] = '#24304e'
  storm[5] = '#596680'
  return mixPalette(palette, storm, scene.detailAlpha ?? 1)
}

// 径向光斑随画布变换拉成椭圆。比整幅叠加模糊图层轻得多。
function glow(ctx, x, y, rx, ry, color, alpha) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(rx, ry)
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color + '00')
  ctx.fillStyle = gradient
  ctx.globalAlpha *= alpha
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

const spectrum = ['#b38ad800', '#926ade', '#659bff', '#4ce5ce', '#8cee89', '#ffeb68', '#ffab58', '#ff6766', '#ffd79000']

function rainbow(ctx, { w, shore, sun, skyEvent }, t) {
  // 彩虹出现在太阳的对侧。中心在地平线下，太阳越高，露出山脊的弧越短。
  const radius = Math.min(w * .59, shore * .74)
  const y = shore * .88 + (1 - sun.y / shore) * radius * .52
  const half = radius * .056
  const double = skyEvent === 'doubleRainbow'
  // 方屏和窄屏里把虹心向背光侧推，留出日轮和霓之间的空隙。
  const clearance = radius * (double ? 1.39 : 1.18)
  const span = Math.sqrt(Math.max(0, clearance ** 2 - (y - sun.y) ** 2))
  const x = sun.x < w / 2 ? Math.max(w - sun.x, sun.x + span) : Math.min(w - sun.x, sun.x - span)
  for (let i = 0; i < (double ? 2 : 1); i++) {
    const r = radius * (1 + i * .205)
    const bow = ctx.createRadialGradient(x, y, r - half, x, y, r + half)
    // 霓比虹暗，内外色序相反。
    spectrum.forEach((color, k) => {
      const stop = k / (spectrum.length - 1)
      bow.addColorStop(i ? 1 - stop : stop, color)
    })
    ctx.globalAlpha *= i ? .54 : .47 + .08 * Math.sin(t * .47)
    ctx.fillStyle = bow
    ctx.fillRect(x - r - half, y - r - half, 2 * (r + half), r + half)
  }
}

function distantStorm(ctx, { w, shore, skyProgress }, t) {
  const x = w * .18 + 21 * Math.sin(t * .17)
  const y = shore * .57
  const width = Math.min(w * .23, 314)
  // 远岸的雨幡从云底斜落，前景仍有阳光。
  glow(ctx, x, y, width * 1.35, shore * .27, '#1d2447', .39)
  for (let i = 0; i < 12; i++) {
    const u = (i - 5.5) / 6
    const drift = Math.sin(i * 7 + t * .64) * 8
    ctx.save()
    ctx.translate(x + width * .78 * u + drift, y + .19 * shore)
    ctx.rotate(.19)
    glow(ctx, 0, 0, width * .29, shore * .28, '#37435f', .35 * (1 - u * u))
    ctx.restore()
  }
  // 云内的放电只在局部泛光，每次放电的支路固定，避免连续闪屏。
  const phase = skyProgress == null ? (t + 6.8) % 8.5 : (skyProgress - .25) * 2.7
  if (phase < 0 || phase > 1.35) return
  const pulse = Math.sin(Math.PI * phase / 1.35) ** 3
  const cycle = Math.floor((t + 6.8) / 8.5)
  discharge(ctx, x + width * .28 * Math.cos(cycle * 8), y, width, shore, pulse, cycle)
}

function discharge(ctx, x, y, width, shore, pulse, cycle) {
  ctx.translate(x, y)
  glow(ctx, 0, 0, width * .6, width * .44, '#dcdcff', pulse * .86)
  ctx.globalAlpha *= pulse ** 4
  ctx.strokeStyle = '#eaeaff'
  ctx.lineWidth = 1.9
  ctx.beginPath()
  ctx.moveTo(0, 0)
  for (let i = 1; i <= 12; i++) {
    const dx = -i * 2.5 + 10 * Math.sin(i * 46 + cycle)
    const dy = i * shore * .017
    ctx.lineTo(dx, dy)
    if (i === 5) {
      ctx.lineTo(dx + 24, dy + 11)
      ctx.lineTo(dx + 34, dy + 29)
      ctx.moveTo(dx, dy)
    }
  }
  ctx.stroke()
}

// 一束光由多条宽度、亮度不同的软边光带叠成，光源方向跟随实际日轮。
function shafts(ctx, x, y, angle, length, t, color, spread) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  for (let i = -3; i <= 3; i++) {
    const flicker = Math.sin(t * .52 + i * 4.6)
    ctx.save()
    ctx.rotate((i + .15 * flicker) * spread)
    const fraction = .42 + .11 * Math.sin(5 * i)
    const width = length * spread * (.33 + .21 * Math.cos(i * 8.1))
    glow(ctx, 0, length * fraction, width, length * .65, color, .38 + .11 * flicker)
    ctx.restore()
  }
  ctx.restore()
}

function goldenMist(ctx, { w, shore }, t) {
  glow(ctx, w * .27, shore - 103, w * .52, 225, '#ffcc5a', .63)
  for (let i = 0; i < 8; i++) {
    const x = ((t * .021 + i * .38) % 1 * 1.8 - .4) * w
    glow(ctx, x, shore - 43 - 47 * (i % 3) + 9 * Math.cos(i + t * .4), .35 * w, 48, '#fff2b6', .48)
  }
  shafts(ctx, w * .19, shore - 205, -1.28, Math.min(w * .72, 930), t, '#fffcb8', .053)
}

function sunbeams(ctx, { w, shore }, t) {
  // 阳光穿过画面左上方的树冠。只有束内的细尘会被照亮。
  const length = Math.min(shore * 1.14, w * 1.15)
  const x = w * .13 + 6 * Math.cos(t * .43)
  const angle = -.39 + .035 * Math.cos(t * .61)
  shafts(ctx, x, 0, angle, length, t, '#fffdd4', .095)
  ctx.translate(x, 0)
  ctx.rotate(angle)
  ctx.fillStyle = '#fffbe5'
  const alpha = ctx.globalAlpha
  for (let i = 1; i <= 38; i++) {
    const fraction = .21 + .65 * (i * .618 % 1)
    const dx = 14 * Math.cos(i + t * .73) + (i % 5 - 2) * fraction * length * .095
    const y = fraction * length + 23 * Math.sin(t * .68 + i * 13)
    ctx.globalAlpha = alpha * (.42 + .38 * Math.sin(t * 1.7 + i * 7))
    ctx.beginPath()
    ctx.arc(dx, y, 1 + i % 3 * .59, 0, Math.PI * 2)
    ctx.fill()
  }
}

function cloudRays(ctx, { sun, w, shore }, t) {
  const angle = Math.atan2(sun.x - w * .5, shore - sun.y)
  const length = Math.hypot(sun.x - w * .5, shore - sun.y)
  glow(ctx, sun.x, sun.y, length * .58, length * .38, '#fff4c6', .59)
  shafts(ctx, sun.x, sun.y, angle, length, t, '#fffad9', .17)
}

function sunshower(ctx, { sun, shore, w }, t) {
  glow(ctx, sun.x, sun.y, w * .41, shore * .52, '#ffde79', .64)
  glow(ctx, sun.x + .04 * w * Math.sin(t * .39), shore - 92, w * .38, 240, '#fff0a3', .39)
}

// 只取屋瓦上方一小段，横向波动逐层上行，离开热源后逐渐平息。
const heatLayers = new WeakMap()
function heatHaze(ctx, { w, shore }, t) {
  let cache = heatLayers.get(ctx)
  if (!cache) {
    const layer = document.createElement('canvas')
    const brush = layer.getContext('2d')
    if (!brush) return
    cache = { layer, brush }
    heatLayers.set(ctx, cache)
  }
  const { layer, brush } = cache
  const scale = ctx.canvas.width / w
  const start = shore - 205
  const height = Math.ceil(158 * scale)
  if (layer.width !== ctx.canvas.width) layer.width = ctx.canvas.width
  if (layer.height !== height) layer.height = height
  brush.drawImage(ctx.canvas, 0, start * scale, layer.width, height, 0, 0, layer.width, height)
  const alpha = ctx.globalAlpha
  // 各处屋脊的热流错开相位，保留河心和桥洞边缘的清晰轮廓。
  const span = .4 * w
  for (const x of [0, w - span]) {
    const time = t + x * .003
    for (let i = 0; i < 25; i++) {
      const dx = 2 * Math.sin(i * .66 + time * 5) + 1.1 * Math.cos(i * .36 + time * 3)
      const dy = Math.sin(time * 4.8 + i * .81)
      ctx.globalAlpha = alpha * .62 * Math.sin(Math.PI * i / 25)
      ctx.drawImage(layer, x * scale, (i * 6 + 3 + dy) * scale, span * scale, 6 * scale,
        x + dx, start + i * 6 + 3, span, 6.5)
    }
  }
  ctx.globalAlpha = alpha
  glow(ctx, w * .5, start + 66, w * .74, 163, '#ffe69b', .26)
}

function steamFog(ctx, { w, h, shore, night }, t) {
  const depth = h - shore
  const mist = night ? '#accbe7' : '#fffbee'
  const n = Math.min(38, Math.ceil(w / 42))
  for (let i = 0; i < n; i++) {
    const u = (i * .754 % 1)
    const age = (i * .351 + t * (.14 + u * .07)) % 1
    const x = w * ((i + .5) / n) + 47 * age + 12 * Math.sin(i + t * 1.3)
    const y = shore + depth * (.12 + .57 * u) - 109 * age
    const a = Math.sin(Math.PI * age) * .43
    glow(ctx, x, y, 18 + age * 103, 49 + u * 30, mist, a)
    glow(ctx, x - 21, y + 23, 36 + age * 65, 34, mist, a * .64)
  }
}

// 按遮挡关系固定绘制层，同一种天气可以有不同景深的表现。
function airLayer(painters) {
  return (ctx, scene, t) => {
    const paint = painters[scene.skyEvent]
    if (!paint) return
    ctx.save()
    ctx.globalAlpha *= scene.skyAlpha ?? scene.detailAlpha ?? 1
    paint(ctx, scene, t)
    ctx.restore()
  }
}

const skyAir = airLayer({ rainbow, doubleRainbow: rainbow, distantStorm, cloudRays, sunshower })

export function drawSkyAir(ctx, scene, t) {
  skyAir(ctx, scene, t)
  if (!scene.thunderstorm) return
  const { w, shore, weatherTick, thunderstorm } = scene
  const bolt = scene.natural?.lightning
  const phase = thunderPhase(weatherTick)
  if (!bolt && Math.abs(phase) > 42) return
  const pulse = bolt ? bolt.pulse : Math.cos(phase * Math.PI / 84) ** 2 * thunderstorm
  const cycle = bolt ? bolt.cycle : Math.floor(weatherTick / 480)
  const x = w * (bolt ? bolt.xFrac : (cycle % 2 ? .73 : .27))
  const y = shore * (.3 + ((bolt?.seed ?? cycle) % 15) * .012)
  const width = Math.min(.36 * w, 500)
  ctx.save()
  // 云内片闪照亮大片云层，再劈出带随机分叉的亮电。
  if (bolt?.sheet > .02) {
    glow(ctx, x, shore * .28, w * .48, shore * .42, '#d4e4ff', bolt.sheet * .42)
  }
  glow(ctx, x, y, width, shore * .56, '#b6caff', pulse * .55)
  discharge(ctx, x, y, width, shore * 2.2, pulse / Math.max(.01, thunderstorm), (bolt?.seed ?? cycle) & 255)
  ctx.restore()
}
export const drawShoreAir = airLayer({ goldenMist, sunbeams, heatHaze })
export const drawWaterAir = airLayer({ steamFog })
