import { dockCats } from '../environment/cats.js'
import { dockHistory } from '../environment/bankHistory.js'
import { mixColor, mixPalette } from './color.js'
import { winterCover } from './foliage.js'
import { fill, line, oval, stroke, wash } from './ink.js'
import { drawTabby } from './tabby.js'

const endPost = { x: 462, radius: 21 }

// 冬雪落在栈桥木板上时，有猫居住的年份留梅花猫印与麻雀爪印，无猫空窗年只留麻雀爪印。
function snowTracks(c, { winter, darkness }, scene) {
  if (winter <= .18 || !scene?.titleScreen) return
  const print = mixColor('#6f8fa8', '#2c415c', darkness)
  const hasCats = dockCats({ ...scene, shelter: 0 }).length > 0
  c.save()
  c.globalAlpha *= Math.min(1, (winter - .18) / .45) * .62
  if (hasCats) {
    // 猫从左岸走到栈桥中段的梅花小脚印
    for (let i = 0; i < 6; i++) {
      const x = 42 + i * 44
      const y = 18 - i * 4.2 + (i % 2 ? 4 : -2)
      oval(c, x, y, 4.2, 2.2, print, -.18)
      for (const [dx, dy] of [[-4, -2.5], [0, -3.5], [4.2, -2.2]]) {
        oval(c, x + dx, y + dy, 1.4, 1, print)
      }
    }
  }
  // 麻雀在靠近木桩一侧留下的几枚小爪印
  for (const [x, y, rot] of [[318, -11, .1], [340, -16, -.25], [364, -12, .2], [386, -18, -.1]]) {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    line(c, print, 1.1, -3, 1.8, 3, 0)
    line(c, print, 1.1, 0, .8, 4.5, -2.4)
    line(c, print, 1.1, 0, .8, 4.5, 2.4)
    c.restore()
  }
  c.restore()
}

function post(c, x, y, r, light, aspect, t) {
  const { darkWood, paleWood, midWood, reflection, glint, snow, winter } = light
  c.save()
  c.scale(1, aspect)
  y /= aspect
  const wood = wash(c, x - r, 0, x + r, 0, darkWood, midWood, darkWood, paleWood)
  const foot = y + (r * 7 + light.drop) / aspect
  oval(c, x, foot, r * 1.65, r * .28, '#05233570')
  oval(c, x, foot, r, r * .19, darkWood)
  c.fillStyle = wood
  c.fillRect(x - r, y, r * 2, foot - y)
  if (light.drop > 0) {
    const wet = light.drop / aspect
    c.fillStyle = '#20373b75'
    c.fillRect(x - r, foot - wet, 2 * r, wet)
    oval(c, x, foot - wet, r, .9, '#e5cc9980')
  }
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
  // 麻绳在桩身上叠两匝，随年代由金黄新麻渐转泛白旧绳。
  const ropeDark = mixColor(mixColor(darkWood, '#5e462d', light.ropeWear ?? 0), '#7a4b1f', light.ropeFresh ?? 0)
  const ropePale = mixColor(mixColor(paleWood, '#b8b0a1', light.ropeWear ?? 0), '#ffdfa0', light.ropeFresh ?? 0)
  for (const j of [1.15, 1.47]) {
    c.beginPath()
    c.moveTo(x - r, y + r * j)
    c.quadraticCurveTo(x, y + r * (j + .5), x + r, y + r * (j - .12))
    stroke(c, ropeDark, r * .44)
    stroke(c, ropePale, r * .27)
    c.setLineDash([1.5, 4])
    stroke(c, ropeDark, r * .26)
    c.setLineDash([])
  }
  c.restore()
}

function jetty(c, light, breeze, aspect, t, scene) {
  const { darkness, winter, snow, history } = light
  const deep = mixColor('#513327', '#12172c', darkness)
  const rim = mixColor('#ffdd92', '#e2a567', darkness)
  oval(c, 236, 130, 280, 32, '#09212f42', -.16)
  post(c, 187, 51, 18, light, aspect, t)
  post(c, 387, 16, 18, light, aspect, t)
  post(c, 148, -94, 15, light, aspect, t)
  const baseTone = mixPalette(
    ['#88522f', '#dc9957', '#bd7943', '#ffda90'], ['#382939', '#925243', '#433343', '#c8834d'], darkness)
  const agedTone = mixPalette(
    ['#5e5047', '#96897b', '#74685e', '#b9afa0'], ['#222233', '#564e58', '#2d2d3d', '#766b6e'], darkness)
  const freshTone = mixPalette(
    ['#ba773a', '#f5c27c', '#e09d55', '#ffecaf'], ['#583a3c', '#b67653', '#66484a', '#e3a568'], darkness)
  const defaultBoards = wash(c, 0, 40, 490, -8, ...baseTone)
  const mossColor = mixColor('#486843', '#1d3738', darkness)
  // 靠近岸边的一头在画面左下方，外端收窄。
  for (let i = 9; i >= 0; i--) {
    const plank = history?.planks[i]
    const boards = plank
      ? wash(c, 0, 40, 490, -8, ...mixPalette(mixPalette(baseTone, agedTone, plank.wear * .82), freshTone, plank.fresh * .9))
      : defaultBoards
    const plankRim = plank
      ? mixColor(mixColor(rim, mixColor('#b8afa0', '#696873', darkness), plank.wear * .65), '#fff1bd', plank.fresh * .75)
      : rim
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
    stroke(c, plankRim, 1.6)
    for (let j = 0; j < 3; j++) {
      const u = x - 16 * j - 9
      const v = y + 3 * j - 5
      c.beginPath()
      c.moveTo(u - 14, v)
      c.quadraticCurveTo(u - 68, v - 8, u - 136 - j * 39, v - (130 + j * 39) * (.196 + i * .013))
      stroke(c, j === 1 ? '#ffefb857' : '#54181050', 1.5)
    }
    oval(c, x - 45, y - 1, 3.4, 1.6, deep)
    oval(c, x - 44, y - 2, 1.8, .65, plankRim)
    // 老木板边缘在梅雨和河汽里渐生淡绿青苔。
    if (plank?.moss > .08 && !winter) {
      c.save()
      c.globalAlpha *= plank.moss * .58
      oval(c, x - 24, y + 2, 14, 2.8, mossColor, -.17)
      oval(c, x - 44, y + 5, 9, 2.2, mossColor, -.15)
      c.restore()
    }
    if (winter) {
      c.save()
      c.globalAlpha *= winter
      oval(c, x - 31, y, 36, 4 + i % 3, snow, -.17)
      oval(c, x - 51, y, 16, 4, snow)
      c.restore()
    }
  }
  snowTracks(c, light, scene)
  if (darkness < 1) {
    c.save()
    c.globalAlpha *= 1 - darkness
    for (let i = 1; i < 29; i++) {
      const x = (i * 83) % 345 + breeze * 12
      oval(c, x, 23 - i * 37 % 59, 6 + i % 10, 3.5, '#ffefac70', -.18)
    }
    c.restore()
  }
  post(c, endPost.x, -34, endPost.radius, light, aspect, t)
}

// 板面和荷塘既是绘制边界，也是冰雹落地与入水的分界。
export function dockLayout(w, h, shore) {
  const water = h - shore
  const base = shore + water * (h > w ? .42 : .37)
  const width = Math.min(.32 * w, 635)
  // 近景标尺供河中动物使用。猫另给对岸人物和栈桥两侧留白，追蝶位置也跟着调整。
  const nearScale = Math.min(1.35, width / 343, water / 215)
  const size = Math.min(1.35, width / 360, water / 247)
  // 灰猫最远坐在锚点右侧 58 个单位，转身时还需要容下伸长的尾巴。
  const maxCatX = (endPost.x - endPost.radius) * width / 500 - (58 + .87 * 96) * size
  return {
    water, base, width, nearScale, deckScale: Math.min(1.36, water / 235),
    pondScale: Math.min(1.32, w / 1170, water / 220),
    cat: {
      x: Math.min(width * (h > w ? .49 : .68), maxCatX),
      y: base - water * .008,
      size,
    },
  }
}

export function drawDock(ctx, scene, t, wind, alert) {
  const { darkness } = scene
  const history = scene.titleScreen && scene.worldSeed != null && scene.yearIndex != null
    ? dockHistory(scene.worldSeed, scene.yearIndex, scene.worldDay) : null
  const light = {
    drop: (scene.baskingSite?.waterShift ?? 0) / scene.dock.deckScale,
    darkness, winter: scene.snowCover ?? winterCover(scene),
    history, ropeFresh: history?.ropeFresh ?? 0, ropeWear: history?.ropeWear ?? 0,
    snow: mixColor('#fcffff', '#c1d8ee', darkness),
    darkWood: mixColor('#613e2a', '#11192d', darkness),
    paleWood: mixColor('#ffd48b', '#af855d', darkness),
    midWood: mixColor('#985935', '#493d43', darkness),
    reflection: mixColor('#124444', '#090f21', darkness) + '88',
    glint: mixColor('#e5ffe4', '#89dbfd', darkness) + '99',
  }
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  const { base, width, deckScale } = scene.dock
  const breeze = wind(width * .65)
  ctx.save()
  ctx.translate(0, base)
  ctx.scale(width / 500, deckScale)
  jetty(ctx, light, breeze, Math.min(1, width / (500 * deckScale)), t, scene)
  ctx.restore()
  if (scene.shelter < 1) drawTabby(ctx, scene, t, breeze, alert)
  ctx.restore()
}
