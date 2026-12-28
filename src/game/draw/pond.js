import { padGrowth, pondGrowth, reedGrowth, stormPad, wetPadIndex } from '../environment/pond.js'
import { seedFor } from '../environment/random.js'
import { ease } from '../environment/time.js'
import { drawFishShelter } from './stormPond.js'
import { pondScale } from './perspective.js'
import { mixColor, mixPalette } from './color.js'
import { drawSeasonLayers, winterCover } from './foliage.js'
import { fill, oval, stroke, tau, wash } from './ink.js'
import { driftTufts } from './vegetation.js'
import { wetPad } from './waterDrops.js'

function pad(c, x, y, r, tilt, colors, curl = 0, damage) {
  c.save()
  c.translate(x, y)
  c.rotate(tilt - .34 * (damage?.fold ?? 0))
  c.scale(r * (1 - .35 * curl), r * (.28 + .08 * curl))
  if (damage) {
    // 叶柄仍在原处。右半片贴水，左半片绕中脉翻起，过竖直位置才看到背面。
    const { angle, bruise } = damage
    c.save()
    c.beginPath()
    c.rect(0, -1.5, 1.5, 3)
    c.clip()
    blade(c, colors, curl)
    c.restore()
    const turn = Math.cos(angle)
    if (Math.abs(turn) > .001) {
      c.save()
      c.transform(turn, 2.8 * Math.sin(angle), 0, 1, 0, 0)
      c.beginPath()
      c.rect(-1.5, -1.5, 1.5, 3)
      c.clip()
      const side = turn > 0 ? colors : {
        ...colors, pad: mixPalette(['#f1eda2', '#a6bf60', '#5b8f56'], ['#9eaa87', '#48766a', '#234659'], colors.darkness),
      }
      blade(c, side, Math.max(curl, .65 * bruise))
      c.restore()
    }
    if (damage.fold) {
      c.beginPath()
      c.moveTo(0, -.95)
      c.lineTo(0, .95)
      stroke(c, mixColor('#ffefaf', '#a85c2b', bruise), .045 * damage.fold)
    }
  } else blade(c, colors, curl)
  c.restore()
}

function blade(c, colors, curl) {
  c.beginPath()
  c.moveTo(.08, .05)
  c.arc(0, 0, 1, .78 + .26 * curl, tau + .47)
  c.closePath()
  fill(c, wash(c, 0, -1, .3, 1, ...mixPalette(colors.pad, colors.dryPad, curl)))
  stroke(c, colors.rim, .05)
  c.beginPath()
  for (let i = 1; i <= 8; i++) {
    c.moveTo(.07, .04)
    c.lineTo(Math.cos(i * .75 + .2) * .88, Math.sin(i * .75 + .2) * .88)
  }
  stroke(c, '#f5ffbc66', .021)
  if (curl > 0) {
    // 叶缘先失水，翻起一片颜色较浅的背面。
    c.globalAlpha *= curl
    c.beginPath()
    c.moveTo(-1, 0)
    c.quadraticCurveTo(-.5, -.12 - curl, .41, .9)
    c.quadraticCurveTo(-.66, 1.38, -1, 0)
    fill(c, wash(c, 0, -.5, 0, 1, ...colors.dryPad))
    stroke(c, colors.rim, .045)
  } else oval(c, -.28, .31, .073, .13, '#ffffffc0')
}

function seedHead(c, wilt) {
  c.rotate(-.24 - .95 * wilt)
  c.beginPath()
  c.moveTo(-5, 1)
  c.lineTo(-25, -23)
  c.lineTo(25, -23)
  c.lineTo(5, 1)
  fill(c, wash(c, -23, 0, 23, 0, '#69402c', '#d09a49', '#854625'))
  oval(c, 0, -23, 25, 10, '#ffdf86')
  oval(c, 0, -23, 23, 8, '#bc873a')
  for (let i = 0; i < 6; i++) {
    oval(c, Math.cos(i * tau / 6) * 16, -23 + Math.sin(i * tau / 6) * 4, 3.2, 2, '#543326')
  }
}

function lotus(c, x, y, size, t, breeze, colors, { growth, bloom, fruit, wilt, drop, remains }, perch) {
  if (growth * remains < .02) return
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  const bend = (breeze * 17 + 2 * Math.sin(t + x) - 29 * wilt) * growth * remains
  const rise = 82 * growth * remains * (1 - .48 * wilt)
  if (perch && drop < .1) {
    // 蜻蜓和莲蓬共用这根随风弯曲的花梗。花瓣未落时停得稍高。
    const height = 52 * growth * (1 - fruit) + 31 * fruit
    const tilt = bend * .011 - (.24 + .95 * wilt) * fruit
    perch.x = x + size * (bend + height * Math.sin(tilt))
    perch.y = y - size * (rise + height * Math.cos(tilt))
  }
  oval(c, 0, 1, 12 * growth * remains, 2, '#07374177')
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(9 * growth * remains, -.62 * rise, bend, -rise)
  stroke(c, colors.stem, 5)
  stroke(c, '#e0d37173', 1.6)
  c.translate(bend, -rise)
  c.rotate(bend * .011)
  if (fruit > 0 && drop < 1) {
    c.save()
    c.globalAlpha *= fruit * (1 - drop)
    c.translate(-10 * drop, 32 * drop)
    seedHead(c, wilt)
    c.restore()
  }
  if (fruit === 1) {
    c.restore()
    return
  }
  // 从花苞逐渐舒展，入夜时外层花瓣稍稍收拢。
  c.globalAlpha *= 1 - fruit
  c.scale(growth, growth)
  const rose = wash(c, 0, -53, 0, 0, mixColor('#ee4673', '#fd8297', colors.darkness), '#fff0dc', '#ee757e')
  for (const i of [0, -1, 1, -2, 2, -3, 3]) {
    c.save()
    if (Math.abs(i) > 1) c.globalAlpha *= bloom
    if (i === -2) oval(c, 0, -20, 13, 7, '#ffb716')
    c.rotate(i * (.16 + bloom * (.3 - colors.darkness * .09) + fruit * .18))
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

function reeds(c, x, y, t, breeze, { cover, grass, tuft, fluff }, { age, blossom, ears }, vigor, boost = 1) {
  c.save()
  c.translate(x, y + 21 * cover)
  for (let i = 0; i < 22; i++) {
    const { size, wilt } = reedGrowth(age, vigor, i)
    if (size < .04) continue
    const base = Math.sin(i * 31) * 86
    const tip = base + size * (base * (.45 + .36 * wilt) + breeze * 24 + Math.sin(t * 2 + i) * 3)
    const height = (43 + (i * 29) % 75) * size * boost
    const rise = height * (1 - .57 * wilt)
    const width = 8 * size * (1 - .48 * wilt)
    c.beginPath()
    c.moveTo(base - width, 0)
    c.quadraticCurveTo(base, -height, tip, -rise)
    c.quadraticCurveTo(base + width * .6, -height * .75, base + width, 0)
    fill(c, grass[i % 3])
    stroke(c, '#fff39052', 1.1)
    if (ears && i % 3 === 0) {
      const tilt = (tip - base) * .009 + breeze * .22 + Math.sign(base) * wilt * .66
      const head = ears * size * (1 - .49 * wilt)
      c.save()
      c.translate(tip, -rise)
      c.rotate(tilt)
      c.scale(head, head)
      oval(c, 0, -19, 5, 23, tuft)
      for (let j = 0; j < 5; j++) {
        const side = j % 2 ? -1 : 1
        oval(c, side * 4, -8 - j * 6, 2.5, 10, tuft, side * .53)
      }
      c.restore()
      if (fluff) {
        c.save()
        c.translate(tip + 35 * head * Math.sin(tilt), -rise - 35 * head * Math.cos(tilt))
        driftTufts(c, t, breeze, i * .371 + (x < -100 ? .51 : 0), true, fluff)
        c.restore()
      }
    } else if (blossom && i % 5 === 0) {
      c.save()
      c.translate(tip, -rise)
      c.scale(blossom, blossom)
      for (let j = 0; j < 5; j++) {
        const a = tau * j / 5
        oval(c, Math.cos(a) * 6, Math.sin(a) * 6, 5, 3, '#ffe36a', a)
      }
      oval(c, 0, 0, 3.5, 3, '#da810e')
      c.restore()
    }
  }
  c.restore()
}

function floatingPad(ctx, x, y, radius, tilt, colors, { delay, emerge, curl, sink }, near, damage) {
  const r = radius * emerge * (1 - .65 * sink)
  if (r < 1 || sink === 1) return
  const alpha = ctx.globalAlpha
  ctx.globalAlpha *= 1 - sink
  if (!near) oval(ctx, x, y + 4, r, r * .27, '#07374177')
  pad(ctx, x, y + 7 * sink, r, tilt + (delay - .5) * curl, colors, curl, damage)
  ctx.globalAlpha = alpha
}

// 夏日晴暖静水时，一两只小水黾轻蹬划过荷叶间隙，留下细微同心涟漪。
function drawWaterStriders(c, t, darkness, alpha = 1) {
  const ink = mixColor('#1c3335', '#0b1c26', darkness)
  const ring = mixColor('#e8fff8', '#a6d8e8', darkness)
  const pos = (u, i) => [
    (i ? -225 : -345) + Math.sin(u * 1.15 + i * 2.1) * 48 + Math.cos(u * .53 + i) * 16,
    (i ? -30 : -44) + Math.sin(u * 1.7 + i * 1.4) * 12,
  ]
  c.save()
  c.globalAlpha *= alpha
  for (let i = 0; i < 2; i++) {
    const period = 3.2 + i * .9
    const raw = t / period + i * .43
    const step = Math.floor(raw)
    const phase = raw - step
    const advance = phase < .38 ? .88 * ease(phase / .38) : .88 + .12 * ((phase - .38) / .62)
    const u = step + advance
    const [x, y] = pos(u, i)
    const [kx, ky] = pos(step, i)
    const [nx] = pos(u + .03, i)
    const dir = nx >= x ? 1 : -1

    if (phase < .55) {
      const rp = phase / .55
      c.save()
      c.globalAlpha *= (1 - rp) * .36
      c.strokeStyle = ring
      c.lineWidth = .9
      c.beginPath()
      c.ellipse(kx, ky + 1, 2.5 + rp * 13, (2.5 + rp * 13) * .28, 0, 0, tau)
      c.stroke()
      c.restore()
    }

    c.save()
    c.translate(x, y)
    c.scale(dir, 1)
    c.strokeStyle = ink
    c.globalAlpha *= .76
    c.lineWidth = .95
    c.beginPath()
    c.moveTo(-4.2, 0)
    c.lineTo(4.2, 0)
    c.stroke()
    const kick = phase < .2 ? Math.sin(phase / .2 * Math.PI) * 3.2 : 0
    c.lineWidth = .65
    for (const side of [-1, 1]) {
      c.beginPath()
      c.moveTo(.5, 0)
      c.lineTo(5.2 - kick * .45, side * 3.4)
      c.moveTo(-1, 0)
      c.lineTo(-6.2 - kick, side * 3)
      c.stroke()
      oval(c, 5.2 - kick * .45, side * 3.4 + 1, 1.3, .5, '#07374144')
      oval(c, -6.2 - kick, side * 3 + 1, 1.3, .5, '#07374144')
    }
    c.restore()
  }
  c.restore()
}

function pond(ctx, scene, season, t, wind, scale, plants) {
  const { w, darkness, waterside, detailAlpha = 1 } = scene
  const { dry } = plants
  const cover = scene.snowCover ?? winterCover(scene)
  const snow = mixColor('#fcffff', '#c1d8ee', darkness)
  const beads = waterside === 'lotusDrops' ? detailAlpha : 0
  const colors = {
    darkness, cover, fluff: waterside === 'reedTufts' ? detailAlpha : 0,
    pad: mixPalette(['#dbee72', '#76a328', '#21744a'], ['#669585', '#14534d', '#0c343f'], darkness),
    dryPad: mixPalette(['#f4d679', '#c4832a', '#89512b'], ['#b9844a', '#754222', '#3a3046'], darkness),
    grass: mixPalette(
      mixPalette(['#13523c', '#2c782f', '#83a62e'], ['#0c3441', '#135252', '#48704f'], darkness),
      mixPalette(['#794826', '#ac722b', '#d6a455'], ['#432e36', '#815439', '#ae824c'], darkness), dry),
    rim: mixColor('#ffffa8', '#a5d097', darkness) + 'ad',
    stem: mixColor(mixColor('#39682e', '#184a44', darkness), mixColor('#815220', '#563a2d', darkness), dry),
    tuft: mixColor(mixColor('#ffedb4', '#edc787', darkness), snow, cover),
  }
  const air = wind(w)
  // 跨年水势丰歉：丰水年荷叶圆大繁密，枯水年荷叶略收而芦苇挺拔。
  const hydro = scene.titleScreen && scene.worldSeed != null && scene.yearIndex != null
    ? ((seedFor(scene.worldSeed ^ 0x706f6e64, scene.yearIndex) % 100) / 100 - .5) * 2
    : 0
  const padBoost = 1 + .13 * hydro
  const reedBoost = 1 - .16 * hydro
  for (let i = 0; i < 13; i++) {
    if (i === wetPadIndex && beads) continue
    const x = -36 - (i * 127 % 473) + 3 * Math.sin(t + i)
    const y = -24 - (i * 53 % 82) + 2 * Math.sin(2 * t + i)
    const r = (20 + (i * 43 % 25)) * padBoost
    floatingPad(ctx, x, y, r, Math.sin(t + i) * .06, colors, padGrowth(plants, i), false)
  }
  if (beads) {
    wetPad(ctx, pad, -417 + 3 * Math.sin(t + 3), -101 - 18 * beads,
      24 + 39 * beads, Math.sin(t + 3) * .06, colors, t, beads)
  }
  lotus(ctx, -289, -52, .68 * (1 + .07 * hydro), t, wind(w - 289 * scale), colors, plants.farLotus, scene.perch)
  const striderAlpha = scene.titleScreen && season === 'summer'
    ? ease((.48 - darkness) / .24) *
      ease((.42 - (scene.cloudCover ?? 0)) / .28) *
      ease((.55 - (scene.windStrength ?? 0)) / .32) *
      ease((.08 - (scene.rain ?? 0)) / .08) *
      ease((.15 - (scene.shelter ?? 0)) / .15)
    : 0
  if (striderAlpha > .01) drawWaterStriders(ctx, t, darkness, striderAlpha)
  lotus(ctx, -106, -60, 1.15 * (1 + .07 * hydro), t, air, colors, plants.nearLotus)
  for (let i = 0; i < 8; i++) {
    const x = -i * 44 + air * 6
    const y = -15 - (i * 61 % 42) + Math.sin(t * 1.8 + i) * 3
    const damage = i === 7 ? stormPad(scene) : null
    if (damage) drawFishShelter(ctx, scene, t, x, y, damage.ebb)
    floatingPad(ctx, x, y, (66 + i % 3 * 9) * padBoost, Math.sin(i) * .33 + .08 * air, colors, padGrowth(plants, i + 13), true, damage)
  }
  reeds(ctx, -44, 17, t, air, colors, plants, plants.rightReeds, reedBoost)
  reeds(ctx, -w / scale + 81, 13, t, wind(0), colors, plants, plants.leftReeds, reedBoost)
}

export function drawPond(ctx, scene, t, wind) {
  const scale = pondScale(scene)
  scene.perch = scene.titleScreen && scene.life === 'dragonfly' ? { scale } : null
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.translate(scene.w, scene.h)
  ctx.scale(scale, scale)
  drawSeasonLayers(ctx, scene, (season, progress) => {
    pond(ctx, scene, season, t, wind, scale, pondGrowth(scene, season, progress))
  })
  ctx.restore()
}
