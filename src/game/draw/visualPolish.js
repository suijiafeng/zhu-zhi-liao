import { clamp, visualRand } from '../utils.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { winterCover } from './foliage.js'
import { villageScale, peachPosition } from './village.js'

const tau = Math.PI * 2
const smooth = v => {
  const u = clamp(v, 0, 1)
  return u * u * (3 - 2 * u)
}

function seasonColor(table, scene, fallback = 'summer') {
  const cur = table[scene.season] ?? table[fallback]
  const mix = scene.seasonMix ?? 0
  if (!mix || !scene.nextSeason || scene.nextSeason === scene.season) return cur
  return mixColor(cur, table[scene.nextSeason] ?? table[fallback], mix)
}

// =========================================================================
// 1. 无缝宣纸 / 冷压水彩纸肌理（启动时离屏预烘一次，256×256 平铺复用）
// =========================================================================
let paperCanvas
const patternCache = new WeakMap()

function buildPaperCanvas() {
  if (typeof document === 'undefined') return null
  const s = 256
  const c = document.createElement('canvas')
  c.width = s
  c.height = s
  const g = c.getContext('2d')
  if (!g) return null
  const img = g.createImageData(s, s)
  const d = img.data
  const rng = { visualSeed: 8821 }
  const r = () => visualRand(rng, 0, 1)

  for (let i = 0; i < s * s; i++) {
    const fine = (r() + r() - 1) * 16
    const base = 128 + fine
    const k = i * 4
    d[k] = clamp(Math.round(base + 2), 0, 255)
    d[k + 1] = clamp(Math.round(base + 1), 0, 255)
    d[k + 2] = clamp(Math.round(base - 2), 0, 255)
    d[k + 3] = 255
  }
  g.putImageData(img, 0, 0)

  // 无缝平铺的细棉竹纤维
  g.lineCap = 'round'
  for (let i = 0; i < 460; i++) {
    const x = r() * s
    const y = r() * s
    const len = 6 + r() * 20
    const ang = (r() - .5) * .42 + (i % 6 === 0 ? Math.PI * .5 : 0)
    const light = r() > .48
    g.strokeStyle = light ? 'rgba(255,250,235,0.18)' : 'rgba(58,52,44,0.13)'
    g.lineWidth = .55 + r() * .85
    for (const ox of [-s, 0, s]) {
      for (const oy of [-s, 0, s]) {
        if (x + ox < -24 || x + ox > s + 24 || y + oy < -24 || y + oy > s + 24) continue
        g.beginPath()
        g.moveTo(x + ox, y + oy)
        g.quadraticCurveTo(
          x + ox + Math.cos(ang) * len * .5,
          y + oy + Math.sin(ang) * len * .5 + (r() - .5) * 2.2,
          x + ox + Math.cos(ang) * len,
          y + oy + Math.sin(ang) * len,
        )
        g.stroke()
      }
    }
  }
  // 轻柔冷压水彩纸坑纹理
  for (let i = 0; i < 40; i++) {
    const x = r() * s
    const y = r() * s
    const rad = 14 + r() * 26
    const light = i % 2 === 0
    for (const ox of [-s, 0, s]) {
      for (const oy of [-s, 0, s]) {
        if (x + ox < -rad || x + ox > s + rad || y + oy < -rad || y + oy > s + rad) continue
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad)
        gr.addColorStop(0, light ? 'rgba(255,252,240,0.095)' : 'rgba(52,46,40,0.08)')
        gr.addColorStop(1, 'rgba(128,128,128,0)')
        g.fillStyle = gr
        g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2)
      }
    }
  }
  return c
}

function getPaperPattern(ctx) {
  if (patternCache.has(ctx)) return patternCache.get(ctx)
  paperCanvas ??= buildPaperCanvas()
  if (!paperCanvas || typeof ctx.createPattern !== 'function') return null
  const pat = ctx.createPattern(paperCanvas, 'repeat') ?? null
  patternCache.set(ctx, pat)
  return pat
}

export function drawPaperGrain(ctx, scene) {
  const pat = getPaperPattern(ctx)
  if (!pat) return
  const dark = scene.darkness ?? 0
  ctx.save()
  ctx.globalCompositeOperation = 'soft-light'
  ctx.globalAlpha = clamp(.36 - .09 * dark, 0, .5)
  ctx.fillStyle = pat
  ctx.fillRect(0, 0, scene.w, scene.h)
  ctx.globalCompositeOperation = 'overlay'
  ctx.globalAlpha = clamp(.095 - .03 * dark, 0, .15)
  ctx.fillRect(0, 0, scene.w, scene.h)
  ctx.restore()
}

// =========================================================================
// 2. 青绿远山向背皴光、远林轮廓与屋后流动薄岚
// =========================================================================
const hillsBySeason = {
  spring: [['#b4c9db', '#fff0e9'], ['#90becd', '#f1f5e3'], ['#72aaa8', '#e6f5d9']],
  summer: [['#a6d6e0', '#fff6de'], ['#87c7d2', '#e3f6e9'], ['#63afba', '#cef0e2']],
  autumn: [['#c9b3ad', '#ffedcf'], ['#afa99e', '#f9d2a1'], ['#ad7957', '#f4c978']],
  winter: [['#e9f4fa', '#fffdf7'], ['#c5d9e9', '#f1f3fa'], ['#8ca9c3', '#e9f6fc']],
}

export function drawEnhancedHills(ctx, width, style, random) {
  const { night, season } = style
  const colors = night
    ? [['#135294', '#5ac3c8'], ['#0f3b72', '#2789ad'], ['#0b3354', '#116f87']]
    : hillsBySeason[season] ?? hillsBySeason.summer
  const shadeColors = night
    ? ['#07224a', '#061a3d', '#041430']
    : season === 'autumn'
      ? ['#8e6070', '#79515e', '#693c39']
      : season === 'winter'
        ? ['#9cb6cf', '#7f9ebb', '#5e7fa0']
        : ['#6e9bb8', '#4f8a9f', '#367480']
  const rimColors = night
    ? ['#96c8ec', '#6fb0d8', '#4e96bc']
    : season === 'autumn'
      ? ['#ffe4a6', '#ffc77d', '#ffaa60']
      : season === 'winter'
        ? ['#ffffff', '#f5faff', '#e6f3fc']
        : ['#fffce8', '#eefbe8', '#daf4da']

  // 静态岸景缓存固定偏左光向，保证逐日与高倍速跨越正午时绝不跳变、也不额外增加缓存条目。
  const lightDir = 1
  colors.forEach(([crest, mist], i) => {
    const y = -152 + i * 46
    const pts = []
    const smoothPts = []
    for (let x = 0; x <= width + 3; x += 3) {
      const s = x * .011 + i * 13
      const baseSlope = 21 * Math.sin(s) + 12 * Math.sin(s * 2.7) + 4 * Math.cos(s * 7.3)
      const dYdX = .011 * (21 * Math.cos(s) + 32.4 * Math.cos(s * 2.7) - 29.2 * Math.sin(s * 7.3))
      const sy = Math.min(-23, y + baseSlope)
      const py = Math.min(-23, y + baseSlope + 3 * random())
      pts.push([x, py])
      smoothPts.push([x, sy, dYdX])
    }

    const g = ctx.createLinearGradient(0, y - 10, 0, y + 84)
    g.addColorStop(0, crest)
    g.addColorStop(1, mist)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (const [x, py] of pts) ctx.lineTo(x, py)
    ctx.lineTo(width + 3, 0)
    ctx.closePath()
    ctx.fill()

    ctx.save()
    ctx.clip()

    // A) 峰脊背阴面水墨晕染折面（基于解析导数，无毛刺锯齿）
    ctx.globalAlpha = night ? .25 : .22 + i * .04
    for (let j = 2; j < smoothPts.length - 2; j++) {
      if (smoothPts[j][1] <= smoothPts[j - 1][1] && smoothPts[j][1] < smoothPts[j + 1][1]) {
        const [px, py] = smoothPts[j]
        ctx.beginPath()
        ctx.moveTo(px, py - 1)
        let endIdx = j
        for (let step = 1; step < 32; step++) {
          const idx = j + step * lightDir
          if (idx < 0 || idx >= smoothPts.length) break
          endIdx = idx
          ctx.lineTo(smoothPts[idx][0], smoothPts[idx][1] - 1)
          if (step > 4 && smoothPts[idx][1] >= smoothPts[idx - lightDir][1] &&
            idx + lightDir >= 0 && idx + lightDir < smoothPts.length &&
            smoothPts[idx + lightDir][1] < smoothPts[idx][1]) {
            break
          }
        }
        const [ex, ey] = smoothPts[endIdx]
        const spanX = Math.max(24, Math.abs(ex - px))
        const facet = ctx.createLinearGradient(px, py, px + lightDir * spanX * .9, py + 54)
        facet.addColorStop(0, shadeColors[i] + 'cc')
        facet.addColorStop(.55, shadeColors[i] + '44')
        facet.addColorStop(1, shadeColors[i] + '00')
        ctx.fillStyle = facet
        ctx.lineTo(ex + lightDir * 18, ey + 64)
        ctx.lineTo(px + lightDir * 4, py + 64)
        ctx.closePath()
        ctx.fill()
      }
    }

    // B) 迎光山脊柔和亮边
    ctx.strokeStyle = rimColors[i]
    ctx.lineWidth = 2.8 - i * .35
    ctx.lineCap = 'round'
    ctx.globalAlpha = night ? .22 : .46 - i * .05
    ctx.beginPath()
    let open = false
    for (let j = 0; j < smoothPts.length; j++) {
      const [x, sy, dYdX] = smoothPts[j]
      if (dYdX * lightDir < .04) {
        if (!open) { ctx.moveTo(x, sy + 1.5); open = true }
        else ctx.lineTo(x, sy + 1.5)
      } else {
        open = false
      }
    }
    ctx.stroke()

    // C) 山腹二层柔和重岭轮廓
    const subGrad = ctx.createLinearGradient(0, y + 6, 0, y + 68)
    subGrad.addColorStop(0, shadeColors[i] + 'aa')
    subGrad.addColorStop(.6, shadeColors[i] + '33')
    subGrad.addColorStop(1, shadeColors[i] + '00')
    ctx.fillStyle = subGrad
    ctx.globalAlpha = night ? .25 : .16 + i * .04
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let x = 0; x <= width + 3; x += 6) {
      const s = x * .015 + i * 19 + 2.3
      ctx.lineTo(x, y + 20 + 13 * Math.sin(s) + 6 * Math.cos(s * 2.4))
    }
    ctx.lineTo(width + 3, 0)
    ctx.closePath()
    ctx.fill()

    // D) 层间山脚薄岚（秋日偏暖杏，不冲淡晚霞）
    const veilTone = night
      ? '#2d5c86'
      : season === 'autumn' ? '#f5b887' : season === 'winter' ? '#eef6fc' : '#f4fcf5'
    const foot = ctx.createLinearGradient(0, y + 26, 0, y + 88)
    foot.addColorStop(0, veilTone + '00')
    foot.addColorStop(.65, veilTone + '55')
    foot.addColorStop(1, veilTone + '99')
    ctx.fillStyle = foot
    ctx.globalAlpha = night ? .24 : season === 'autumn' ? .24 : .36
    ctx.fillRect(0, y + 26, width + 3, 66)

    // E) 近山山脊柔和松林剪影
    if (i === 2) {
      const treeColor = night ? '#08223a' : season === 'autumn' ? '#7d4b3a' : season === 'winter' ? '#6b88a4' : '#40787b'
      ctx.fillStyle = treeColor
      ctx.globalAlpha = night ? .28 : .18
      ctx.beginPath()
      ctx.moveTo(0, 0)
      for (let x = 0; x <= width + 3; x += 3) {
        const s = x * .011 + 26
        const sy = Math.min(-23, y + 21 * Math.sin(s) + 12 * Math.sin(s * 2.7) + 4 * Math.cos(s * 7.3))
        const canopy = 3.5 + 3.2 * Math.pow(Math.abs(Math.sin(x * .19)), .7) + 1.8 * Math.sin(x * .43)
        ctx.lineTo(x, sy + 14 - canopy)
      }
      ctx.lineTo(width + 3, 0)
      ctx.closePath()
      ctx.fill()
    }

    ctx.restore()
  })
}

const valleyMistDay = { spring: '#f6fff8', summer: '#f6fff8', autumn: '#ffe0ad', winter: '#edf6ff' }

// 穿行在远山古塔与岸边屋瓦之间的流动薄岚，会自然落入河面倒影。
export function drawValleyMistRibbons(ctx, scene, t) {
  const { w, shore, darkness = 0, hour = 12, windTravel = 0, cloudCover = 0 } = scene
  const scale = villageScale(scene)
  const twilight = 4 * darkness * (1 - darkness)
  const dayTone = seasonColor(valleyMistDay, scene)
  const twilightTone = scene.season === 'autumn' ? '#f79c6d' : (hour < 12 ? '#ffe1ab' : '#ffbd88')
  const mistTone = mixColor(mixColor(dayTone, twilightTone, twilight * .85), '#5c8ab8', ease((darkness - .35) / .5))
  const autumnWeight = (scene.season === 'autumn' ? 1 - (scene.seasonMix ?? 0) : 0) +
    (scene.nextSeason === 'autumn' ? (scene.seasonMix ?? 0) : 0)
  const baseStrength = .30 - .08 * autumnWeight
  const strength = clamp(baseStrength - .12 * darkness + .1 * cloudCover, 0, .48)
  if (strength <= .01) return
  ctx.save()
  for (let i = 0; i < 5; i++) {
    const speed = .007 + (i % 3) * .003
    const u = ((i * .24 + windTravel * speed + t * .0028 * (i % 2 ? 1 : -.5)) % 1 + 1) % 1
    const x = (u * 1.4 - .2) * w
    const y = shore - (48 + (i % 3) * 24 + Math.sin(t * .22 + i * 1.9) * 4) * scale
    const rx = Math.max(1, w * (.2 + (i % 3) * .065))
    const ry = Math.max(1, (15 + (i % 2) * 8) * scale)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    gr.addColorStop(0, mistTone)
    gr.addColorStop(.55, mistTone + '48')
    gr.addColorStop(1, mistTone + '00')
    ctx.globalAlpha = strength * (.5 + .5 * Math.sin(u * Math.PI))
    ctx.fillStyle = gr
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  ctx.restore()
}

// =========================================================================
// 3. 天光空气透视、桥谷柔辉与日常轻柔丁达尔薄光
// =========================================================================
const horizonDay = { spring: '#fff8dc', summer: '#fff8dc', autumn: '#ffdf9e', winter: '#edf6ff' }

export function drawSkyAtmospherePolish(ctx, scene, t) {
  const { w, h, shore, darkness = 0, hour = 12, cloudCover = 0, sun } = scene
  const twilight = 4 * darkness * (1 - darkness)
  const autumnWeight = (scene.season === 'autumn' ? 1 - (scene.seasonMix ?? 0) : 0) +
    (scene.nextSeason === 'autumn' ? (scene.seasonMix ?? 0) : 0)
  const fiery = scene.skyEvent === 'fieryClouds' ? (scene.skyAlpha ?? scene.detailAlpha ?? 1) : 0

  ctx.save()

  // A) 石桥河谷地平线天光晕染
  const bx = w * .58 + (sun ? (sun.x - w * .5) * .26 : 0)
  const warmDay = mixColor(
    seasonColor(horizonDay, scene),
    hour < 12 ? '#ffd08f' : '#ffa762',
    Math.max(twilight, fiery * .65),
  )
  const horizonColor = mixColor(warmDay, '#7db4e8', ease((darkness - .45) / .4))
  const dayHorizonAlpha = ((.22 - .11 * autumnWeight) + .12 * twilight * (1 - .5 * fiery)) * (1 - .65 * cloudCover)
  const nightHorizonAlpha = .14 * (sun?.visibility ?? 0) * (sun?.light ?? 0)
  const horizonAlpha = clamp(
    dayHorizonAlpha * (1 - ease((darkness - .4) / .4)) + nightHorizonAlpha * ease((darkness - .4) / .4),
    0,
    .34,
  )
  if (horizonAlpha > .01) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.translate(bx, shore * .98)
    ctx.scale(Math.max(1, w * .46), Math.max(1, shore * .30))
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    gr.addColorStop(0, horizonColor)
    gr.addColorStop(.45, horizonColor + '55')
    gr.addColorStop(1, horizonColor + '00')
    ctx.globalAlpha = horizonAlpha
    ctx.fillStyle = gr
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }

  // B) 日月空气光晕与轻柔呼吸的丁达尔斜射薄光
  if (sun?.visibility > .12) {
    const clear = (1 - .58 * cloudCover) * sun.visibility * (sun.light ?? 1)
    const rayColor = sun.night
      ? '#b4dcff'
      : mixColor('#fff9d6', hour < 12 ? '#ffdb94' : '#ffad64', twilight)
    const haloR = Math.max(1, Math.min(w, h) * (sun.night ? .36 : .42))
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    const hGr = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, haloR)
    hGr.addColorStop(0, rayColor + '88')
    hGr.addColorStop(.28, rayColor + '2e')
    hGr.addColorStop(1, rayColor + '00')
    ctx.globalAlpha = clamp(clear * (sun.night ? .26 : .30), 0, .44)
    ctx.fillStyle = hGr
    ctx.fillRect(sun.x - haloR, sun.y - haloR, haloR * 2, haloR * 2)

    const targetX = w * .58
    const targetY = shore * 1.04
    const baseAngle = Math.atan2(targetX - sun.x, targetY - sun.y)
    const rayLen = Math.max(1, Math.hypot(targetX - sun.x, targetY - sun.y) * 1.15)
    const rayAlpha = clamp(clear * (sun.night ? .068 : .092 + .048 * twilight), 0, .21)
    ctx.translate(sun.x, sun.y)
    ctx.rotate(-baseAngle)
    for (let i = -2; i <= 2; i++) {
      const breath = .72 + .28 * Math.sin(t * .42 + i * 2.1)
      ctx.save()
      ctx.rotate(i * .14 + Math.sin(t * .25 + i) * .014)
      const rw = Math.max(1, rayLen * (.052 + (i === 0 ? .03 : .015 * Math.abs(Math.cos(i * 3)))))
      ctx.scale(rw, Math.max(1, rayLen * .64))
      const rg = ctx.createRadialGradient(0, .75, 0, 0, .75, 1)
      rg.addColorStop(0, rayColor)
      rg.addColorStop(.5, rayColor + '4d')
      rg.addColorStop(1, rayColor + '00')
      ctx.globalAlpha = rayAlpha * breath
      ctx.fillStyle = rg
      ctx.fillRect(-1, -.25, 2, 2)
      ctx.restore()
    }
    ctx.restore()
  }

  ctx.restore()
}

// =========================================================================
// 4. 岸墙与石桥内拱幽影（静态缓存）+ 檐下 AO 与灯火漫射白墙暖晕（动态）
// =========================================================================
export function drawVillagePolishStatic(ctx, width, style) {
  const { night } = style
  const center = width * .6
  const size = Math.min(1.28, width / 1360)
  const gap = Math.min(width * .06, 135 * size)

  ctx.save()
  ctx.fillStyle = night ? 'rgba(3,10,22,0.48)' : 'rgba(22,38,44,0.24)'
  ctx.fillRect(0, -15, Math.max(0, center - gap + 12), 3.5)
  ctx.fillRect(center + gap - 12, -15, Math.max(0, width - (center + gap - 12)), 3.5)

  // 石桥内拱深幽影，让拱券真正立体厚重
  ctx.save()
  ctx.translate(center, 0)
  ctx.scale(size, size)
  ctx.beginPath()
  ctx.ellipse(0, 0, 39.2, 31.2, 0, Math.PI, tau)
  ctx.lineTo(34.5, 0)
  ctx.ellipse(0, 0, 33.5, 25.5, 0, 0, Math.PI, true)
  ctx.closePath()
  const archAO = ctx.createRadialGradient(0, -2, 20, 0, -2, 41)
  archAO.addColorStop(0, 'rgba(8,22,36,0)')
  archAO.addColorStop(.5, night ? 'rgba(3,9,20,0.58)' : 'rgba(24,40,48,0.38)')
  archAO.addColorStop(1, night ? 'rgba(2,7,16,0.82)' : 'rgba(18,32,40,0.58)')
  ctx.fillStyle = archAO
  ctx.fill()

  if (!night && !style.snow) {
    const crest = x => -11 - 36 * (1 + Math.cos(x * Math.PI / 137)) / 2
    ctx.beginPath()
    for (let x = -134; x <= 134; x += 4) {
      const cy = crest(x) - 10.6
      if (x === -134) ctx.moveTo(x, cy)
      else ctx.lineTo(x, cy)
    }
    ctx.strokeStyle = 'rgba(255,250,226,0.48)'
    ctx.lineWidth = 1.65
    ctx.stroke()
  }
  ctx.restore()
  ctx.restore()
}

export function drawVillageGlowDynamic(ctx, scene, t) {
  const { w, shore, darkness = 0, houses, eaves } = scene
  const scale = villageScale(scene)
  const twilight = 4 * darkness * (1 - darkness)
  const list = houses?.length ? houses : eaves

  ctx.save()

  // A) 每户屋檐下柔和暗部 AO
  if (list?.length) {
    const aoTone = mixColor('#10202a', '#040c18', darkness)
    ctx.globalAlpha = clamp(.18 + .08 * darkness, 0, .34)
    for (const h of list) {
      if (h.kind === 'gable') continue
      const u = h.size ?? scale
      const y = h.y + (h.roofY ?? 0) * u + 4 * u
      const halfW = 47 * u
      const gr = ctx.createLinearGradient(0, y, 0, y + 16 * u)
      gr.addColorStop(0, aoTone + 'd9')
      gr.addColorStop(1, aoTone + '00')
      ctx.fillStyle = gr
      ctx.fillRect(h.x - halfW, y, halfW * 2, 16 * u)
    }
  }

  // B) 暮色与入夜窗灯/灯笼暖晕漫射白墙与石岸（同时映入水中）
  const nightGlow = clamp(darkness * .95 + twilight * .6, 0, 1)
  if (nightGlow > .06 && list?.length) {
    const pulse = scene.natural?.villagePulse
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < list.length; i++) {
      const h = list[i]
      const u = h.size ?? scale
      const keepLate = h.tea || (h.side === 1 && (h.index ?? i) <= 2)
      const wLamp = pulse ? pulse.houseLamp((h.index ?? i) + (h.side === -1 ? 8 : 0), keepLate) : darkness
      const power = Math.max(wLamp, nightGlow * (h.tea ? .78 : .48))
      if (power < .08) continue
      const flicker = .93 + .07 * Math.sin(t * 3.1 + i * 2.7)
      const gx = h.x
      const gy = h.y + 24 * u
      const rad = Math.max(4, (h.kind === 'inn' ? 88 : 70) * u)
      const gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, rad)
      gr.addColorStop(0, '#ffd478')
      gr.addColorStop(.38, '#ff9f3c77')
      gr.addColorStop(.75, '#ff781a22')
      gr.addColorStop(1, '#ff701400')
      ctx.globalAlpha = clamp(power * (.28 + .14 * darkness) * flicker, 0, .52)
      ctx.fillStyle = gr
      ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2)
    }
    ctx.restore()
  }

  // C) 晨昏暖光轻拂岸墙与桥身
  if (twilight > .06 && (scene.cloudCover ?? 0) < .78) {
    const warm = (scene.hour ?? 12) < 12 ? '#ffd28a' : '#ff9848'
    ctx.save()
    ctx.globalCompositeOperation = 'overlay'
    const bandH = Math.max(1, 140 * scale)
    const gr = ctx.createLinearGradient(0, shore - bandH, 0, shore)
    gr.addColorStop(0, warm + '00')
    gr.addColorStop(.55, warm + '88')
    gr.addColorStop(1, warm + 'aa')
    ctx.globalAlpha = clamp(twilight * (1 - .55 * (scene.cloudCover ?? 0)) * .28, 0, .4)
    ctx.fillStyle = gr
    ctx.fillRect(0, shore - bandH, w, bandH)
    ctx.restore()
  }

  ctx.restore()
}

// =========================================================================
// 5. 河面贴岸湿影与微澜、桥下深水影、星芒碎金与近水焦散
// =========================================================================
const sparkRng = { visualSeed: 4099 }
const sparkles = Array.from({ length: 105 }, () => ({
  u: (visualRand(sparkRng, 0, 1) + visualRand(sparkRng, 0, 1)) * .5,
  v: visualRand(sparkRng, .05, .95),
  phase: visualRand(sparkRng, 0, tau),
  speed: visualRand(sparkRng, 1.2, 2.7),
  size: visualRand(sparkRng, .65, 1.55),
  wide: visualRand(sparkRng, 0, 1) > .62,
}))

export function drawRiverPolish(ctx, scene, t) {
  const { w, h, shore, darkness = 0, sun, rain = 0, cloudCover = 0, windSpeed = 0 } = scene
  const depth = h - shore
  if (depth <= 0) return
  const scale = villageScale(scene)
  const width = w / scale
  const size = Math.min(1.28, width / 1360)
  const archCenter = w * .6
  const archRx = Math.max(1, 39 * size * scale)
  const archRy = Math.max(1, 31 * size * scale)
  const leftEnd = Math.max(0, archCenter - archRx)
  const rightStart = Math.min(w, archCenter + archRx)
  const twilight = 4 * darkness * (1 - darkness)
  const wetInk = mixColor('#0a2a30', '#020814', darkness)

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, shore, w, depth)
  ctx.clip()

  // A) 岸脚贴水接触阴影（自动避开桥洞净空）
  const aoH = Math.max(8, 15 * scale)
  const aoGrad = ctx.createLinearGradient(0, shore, 0, shore + aoH)
  aoGrad.addColorStop(0, wetInk + (darkness > .5 ? 'c4' : '7a'))
  aoGrad.addColorStop(.45, wetInk + '3a')
  aoGrad.addColorStop(1, wetInk + '00')
  ctx.fillStyle = aoGrad
  if (leftEnd > 0) ctx.fillRect(0, shore, leftEnd, aoH)
  if (rightStart < w) ctx.fillRect(rightStart, shore, w - rightStart, aoH)

  // B) 桥洞正下方深水投影
  const pocketR = Math.max(2, archRx * 1.18)
  const archPocket = ctx.createRadialGradient(
    archCenter, shore + archRy * .26, Math.max(.5, archRx * .14),
    archCenter, shore + archRy * .34, pocketR,
  )
  archPocket.addColorStop(0, wetInk + '9e')
  archPocket.addColorStop(.55, wetInk + '42')
  archPocket.addColorStop(1, wetInk + '00')
  ctx.fillStyle = archPocket
  ctx.globalAlpha = .92
  ctx.beginPath()
  ctx.ellipse(archCenter, shore + archRy * .24, archRx * 1.12, archRy * .96, 0, 0, Math.PI)
  ctx.fill()
  ctx.globalAlpha = 1

  // C) 前景近水深度渐沉（翡翠青 / 暮靛 / 墨蓝平滑过渡）
  const deepCol = mixColor(mixColor('#06363e', '#1a1630', twilight * .75), '#020e20', ease((darkness - .25) / .55))
  const deepWater = ctx.createLinearGradient(0, shore + depth * .62, 0, h)
  deepWater.addColorStop(0, deepCol + '00')
  deepWater.addColorStop(1, deepCol + '6e')
  ctx.fillStyle = deepWater
  ctx.globalAlpha = clamp(.68 + .25 * darkness, 0, .92)
  ctx.fillRect(0, shore + depth * .62, w, depth * .38)
  ctx.globalAlpha = 1

  // D) 呼吸感贴岸水线亮纹（消除岸与水的直切感）
  const rimTone = mixColor(mixColor('#f5fff6', '#8ecdf0', darkness), '#ffdfa4', twilight * .8)
  ctx.strokeStyle = rimTone
  ctx.lineWidth = 1.3
  for (const [x0, x1] of [[0, leftEnd - 1], [rightStart + 1, w]]) {
    if (x1 <= x0) continue
    ctx.globalAlpha = clamp((.40 - .1 * darkness) * (1 - .35 * cloudCover), 0, .58)
    ctx.beginPath()
    for (let x = x0; x <= x1; x += 6) {
      const waveY = shore + 1.2 + Math.sin(x * .08 - t * 2.1) * .65 + Math.cos(x * .19 + t * 1.5) * .35
      if (x === x0) ctx.moveTo(x, waveY)
      else ctx.lineTo(x, waveY)
    }
    ctx.stroke()
    ctx.globalAlpha = clamp(.18 - .04 * darkness, 0, .3)
    for (let x = x0 + 8; x < x1 - 14; x += 32) {
      const shift = Math.sin(t * 1.8 + x * .05) * 4
      const len = 8 + 8 * Math.abs(Math.sin(x * .17))
      const ry = shore + 4.8 + Math.sin(t * 2 + x) * .5
      ctx.beginPath()
      ctx.moveTo(x + shift, ry)
      ctx.lineTo(x + shift + len, ry)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1

  // E) 日月倒影路径星芒碎金高光（✦）
  if ((sun?.visibility > .1 || twilight > .15) && rain < .7) {
    const clear = Math.max(
      (sun?.visibility ?? 0) * (sun?.light ?? 1),
      twilight * .65 * (1 - cloudCover),
    ) * (1 - .55 * rain)
    const cx = sun?.visibility > .1 ? sun.x : w * .58
    const span = Math.min(w * .34, depth * 2.4)
    const starColor = sun?.night ? '#e8f7ff' : mixColor('#fffff2', '#ffe08a', twilight)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = starColor
    for (let i = 0; i < sparkles.length; i++) {
      const sp = sparkles[i]
      const z = sp.v * sp.v
      const pulse = Math.pow(.5 + .5 * Math.sin(t * sp.speed + sp.phase), 4.2)
      if (pulse < .12) continue
      const sx = sp.wide
        ? sp.u * w + Math.sin(t * 1.3 + sp.phase) * (3 + 4 * z)
        : cx + (sp.u - .5) * span * (.45 + 1.25 * z) + Math.sin(t * 1.5 + sp.phase) * (2 + 4 * z)
      const sy = shore + depth * (.06 + .88 * z)
      const r = (2.2 + 4.8 * z) * sp.size * (.55 + .65 * pulse)
      const fade = sp.wide ? .42 : 1
      ctx.globalAlpha = clamp(clear * pulse * fade * (sun?.night ? .62 : .82), 0, .92)
      ctx.beginPath()
      ctx.moveTo(sx - r * 1.75, sy)
      ctx.quadraticCurveTo(sx, sy - r * .19, sx + r * 1.75, sy)
      ctx.quadraticCurveTo(sx, sy + r * .19, sx - r * 1.75, sy)
      ctx.fill()
      if (pulse > .42) {
        ctx.beginPath()
        ctx.moveTo(sx, sy - r * .95)
        ctx.quadraticCurveTo(sx + r * .16, sy, sx, sy + r * .95)
        ctx.quadraticCurveTo(sx - r * .16, sy, sx, sy - r * .95)
        ctx.fill()
      }
      ctx.beginPath()
      ctx.arc(sx, sy, Math.max(.75, r * .23), 0, tau)
      ctx.fill()
    }
    ctx.restore()
  }

  // F) 近水轻柔焦散波纹
  if (rain < .5 && cloudCover < .78) {
    const causticTint = sun?.night ? '#84d0f5' : mixColor('#e8fff0', '#ffda96', twilight)
    const causticAlpha = clamp((.13 - .05 * darkness) * (1 - cloudCover * .55) * (1 - rain), 0, .2)
    if (causticAlpha > .01) {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.strokeStyle = causticTint
      ctx.lineWidth = 1.5
      for (let i = 0; i < 16; i++) {
        const side = i < 8 ? 0 : 1
        const u = (i % 8) / 8
        const cx = side === 0
          ? w * (.04 + u * .36) + Math.sin(t * .9 + i * 2.1 + windSpeed) * 10
          : w * (.62 + u * .34) + Math.cos(t * .85 + i * 1.8) * 10
        const cy = shore + depth * (.45 + ((i * .37) % .48))
        const rx = 24 + (i % 4) * 14
        const ry = 3.2 + (i % 3) * 1.4
        ctx.globalAlpha = causticAlpha * (.45 + .55 * Math.sin(t * 1.7 + i * 2.4))
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx, ry, Math.sin(t * .6 + i) * .08, .2, Math.PI - .2)
        ctx.stroke()
      }
      ctx.restore()
    }
  }

  // G) 栈桥下方深水柔影
  if (scene.dock && (!scene.quiet || scene.titleScreen)) {
    const { base, width: dw, deckScale } = scene.dock
    const sx = dw * .46
    const sy = base + 34 * deckScale
    const rOuter = Math.max(2, dw * .6)
    const gr = ctx.createRadialGradient(sx, sy, Math.max(.5, dw * .06), sx, sy, rOuter)
    gr.addColorStop(0, wetInk + '78')
    gr.addColorStop(.65, wetInk + '28')
    gr.addColorStop(1, wetInk + '00')
    ctx.fillStyle = gr
    ctx.beginPath()
    ctx.ellipse(sx, sy, rOuter, Math.max(1, 44 * deckScale), -.1, 0, tau)
    ctx.fill()
  }

  ctx.restore()
}

// =========================================================================
// 6. 草木背光透光感、栈桥斑驳摇曳竹影与空气浮尘金屑
// =========================================================================
const moteRng = { visualSeed: 7319 }
const motes = Array.from({ length: 36 }, () => ({
  x: visualRand(moteRng, 0, 1),
  y: visualRand(moteRng, .08, .92),
  r: visualRand(moteRng, 1.0, 2.7),
  speed: visualRand(moteRng, .55, 1.4),
  phase: visualRand(moteRng, 0, tau),
}))
const willowGlowBySeason = { spring: '#e6ff9e', summer: '#e6ff9e', autumn: '#ffc962', winter: '#e8f5ff' }
const peachGlowBySeason = { spring: '#ffd8e0', summer: '#e4ff9e', autumn: '#ffbe66', winter: '#e8f5ff' }
const moteBySeason = { spring: '#fff5df', summer: '#fffbe0', autumn: '#ffd882', winter: '#f5fbff' }

export function drawFoliageAndMotes(ctx, scene, t) {
  const { w, h, shore, darkness = 0, cloudCover = 0, rain = 0, windTravel = 0, windSpeed = 0, sun } = scene
  const twilight = 4 * darkness * (1 - darkness)
  const scale = villageScale(scene)
  const sunlit = (1 - darkness) * (1 - .65 * cloudCover) * (1 - .6 * rain)
  const snowCover = scene.snowCover ?? winterCover(scene)

  ctx.save()

  if (sunlit > .06) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    const willowGlow = seasonColor(willowGlowBySeason, scene)
    const peachGlow = seasonColor(peachGlowBySeason, scene)
    const peach = peachPosition(scene)
    const autumnMix = (scene.season === 'autumn' ? 1 - (scene.seasonMix ?? 0) : 0) +
      (scene.nextSeason === 'autumn' ? (scene.seasonMix ?? 0) : 0)

    const spots = [
      [w * .12, shore - 145 * scale, Math.max(4, 122 * scale), willowGlow, .18],
      [peach.x, peach.y - 125 * peach.size, Math.max(4, 145 * peach.size), peachGlow, .20],
    ]
    if (!scene.quiet || scene.titleScreen) {
      spots.push([w * .88, h - 55 * scale, Math.max(4, 160 * scale), mixColor('#f2ffba', '#ffca72', autumnMix), .15])
    }
    if (!scene.quiet) {
      spots.push([w * .14, h * .08, Math.max(4, 175 * scale), '#eaff9c', .13])
      spots.push([w * .86, h * .09, Math.max(4, 185 * scale), mixColor('#eaff9c', '#ffd06e', autumnMix), .14])
    }
    for (const [cx, cy, r, col, a] of spots) {
      const gr = ctx.createRadialGradient(cx, cy, r * .08, cx, cy, r)
      gr.addColorStop(0, col)
      gr.addColorStop(.5, col + '40')
      gr.addColorStop(1, col + '00')
      ctx.globalAlpha = clamp(sunlit * a * (1 + .35 * twilight), 0, .34)
      ctx.fillStyle = gr
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    }

    // 栈桥木板随风摇曳的斑驳竹影与受光暖漫射（雪覆木板时平滑淡出）
    const dockShadowWeight = sunlit * (1 - ease(snowCover / .35))
    if (scene.dock && (!scene.quiet || scene.titleScreen)) {
      const { base, width: dw, deckScale } = scene.dock
      if (dockShadowWeight > .02) {
        ctx.save()
        ctx.globalCompositeOperation = 'multiply'
        ctx.translate(0, base)
        ctx.scale(dw / 500, deckScale)
        ctx.beginPath()
        ctx.moveTo(0, 100)
        ctx.lineTo(500, 6)
        ctx.lineTo(145, -63)
        ctx.lineTo(0, -45)
        ctx.closePath()
        ctx.clip()
        const sway = Math.sin(t * 1.45) * 8 + windSpeed * 14
        ctx.fillStyle = mixColor('#435e5c', '#6e4554', twilight)
        ctx.globalAlpha = clamp(dockShadowWeight * .24, 0, .32)
        for (let i = 0; i < 11; i++) {
          const bx = 28 + (i * 41) % 360 + sway * (.7 + (i % 3) * .2)
          const by = -42 + (i * 23) % 108 + Math.cos(t * 1.2 + i) * 3
          ctx.save()
          ctx.translate(bx, by)
          ctx.rotate(-.32 + (i % 4) * .16 + Math.sin(t * 1.6 + i) * .04)
          ctx.beginPath()
          ctx.ellipse(0, 0, 26 + (i % 3) * 10, 4.2 + (i % 2) * 1.8, 0, 0, tau)
          ctx.fill()
          ctx.restore()
        }
        ctx.restore()
      }
      const dCol = mixColor('#fff4c4', '#ffbe70', twilight)
      const dr = Math.max(10, dw * .54)
      const dg = ctx.createRadialGradient(dw * .56, base - 10 * deckScale, 8, dw * .52, base - 8 * deckScale, dr)
      dg.addColorStop(0, dCol)
      dg.addColorStop(1, dCol + '00')
      ctx.globalAlpha = clamp(sunlit * (.14 + .12 * twilight), 0, .28)
      ctx.fillStyle = dg
      ctx.beginPath()
      ctx.ellipse(dw * .5, base - 6 * deckScale, Math.max(1, dw * .5), Math.max(1, 52 * deckScale), -.14, 0, tau)
      ctx.fill()
    }
    ctx.restore()
  }

  // 随风轻舞的空气浮尘 / 花粉金屑 / 夜露微芒
  if (rain < .45) {
    const moteColor = mixColor(seasonColor(moteBySeason, scene), '#cce8ff', ease((darkness - .35) / .45))
    const baseAlpha = (.44 - .18 * darkness + .15 * twilight) * (1 - .55 * cloudCover) * (1 - rain)
    if (baseAlpha > .01) {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]
        const px = (((m.x + windTravel * .018 * m.speed + Math.sin(t * .35 * m.speed + m.phase) * .025) % 1) + 1) % 1 * w
        const py = m.y * h + Math.cos(t * .52 * m.speed + m.phase) * 14
        const twinkle = .25 + .75 * Math.pow(.5 + .5 * Math.sin(t * 1.4 * m.speed + m.phase), 2)
        const nearSun = sun?.visibility > .2
          ? smooth(1 - Math.hypot(px - sun.x, py - sun.y) / Math.max(1, w * .65)) * .55
          : 0
        const a = clamp(baseAlpha * twinkle * (.62 + nearSun), 0, .72)
        if (a < .02) continue
        const rad = Math.max(1, m.r * (1.25 + .4 * nearSun) * 2.4)
        const gr = ctx.createRadialGradient(px, py, 0, px, py, rad)
        gr.addColorStop(0, moteColor)
        gr.addColorStop(.45, moteColor + '88')
        gr.addColorStop(1, moteColor + '00')
        ctx.globalAlpha = a
        ctx.fillStyle = gr
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2)
      }
      ctx.restore()
    }
  }

  ctx.restore()
}

// =========================================================================
// 7. 四季晨昏色温润色与画卷轻柔收边暗角（全部平滑插值，跨日夜换季零跳变）
// =========================================================================
const gradeTopDay = { spring: '#e4f7e4', summer: '#dcf6ec', autumn: '#ffb966', winter: '#cfe4f7' }
const gradeBotDay = { spring: '#bfeae2', summer: '#bfeae2', autumn: '#e59a54', winter: '#cfe4f7' }
const vigDay = { spring: '#0d2e38', summer: '#0d2e38', autumn: '#2b1428', winter: '#263d54' }

export function drawColorGradeAndVignette(ctx, scene) {
  const { w, h, darkness = 0, hour = 12, cloudCover = 0, rain = 0 } = scene
  const twilight = 4 * darkness * (1 - darkness)
  const nightMix = ease((darkness - .3) / .5)

  ctx.save()

  const topDay = mixColor(seasonColor(gradeTopDay, scene), hour < 12 ? '#f59f7a' : '#d65d58', twilight * .85)
  const botDay = mixColor(seasonColor(gradeBotDay, scene), '#f2a45c', twilight * .85)
  const topTint = mixColor(topDay, '#133163', nightMix)
  const botTint = mixColor(botDay, '#071a33', nightMix)

  ctx.save()
  ctx.globalCompositeOperation = 'soft-light'
  const glaze = ctx.createLinearGradient(0, 0, 0, h)
  glaze.addColorStop(0, topTint)
  glaze.addColorStop(.55, mixColor(topTint, botTint, .5))
  glaze.addColorStop(1, botTint)
  ctx.globalAlpha = clamp(.15 + .08 * twilight + .04 * rain, 0, .28)
  ctx.fillStyle = glaze
  ctx.fillRect(0, 0, w, h)
  ctx.restore()

  const cx = w * .52
  const cy = h * .48
  const rInner = Math.max(1, Math.min(w, h) * .44)
  const rOuter = Math.max(rInner + 1, Math.hypot(w, h) * .62)
  const vigColor = mixColor(mixColor(seasonColor(vigDay, scene), '#2b1428', twilight * .7), '#030a1a', nightMix)
  const edgeAlpha = Math.round((72 + 38 * nightMix)).toString(16).padStart(2, '0')
  const vig = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter)
  vig.addColorStop(0, vigColor + '00')
  vig.addColorStop(.68, vigColor + '14')
  vig.addColorStop(1, vigColor + edgeAlpha)
  ctx.fillStyle = vig
  ctx.globalAlpha = clamp(.82 + .1 * cloudCover, 0, 1)
  ctx.fillRect(0, 0, w, h)

  ctx.restore()
}
