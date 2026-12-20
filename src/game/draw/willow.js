import { ease } from '../environment/time.js'
import { previewSeconds } from '../environment/seasons.js'
import { snowFall, snowLoad } from './branchSnow.js'
import { mixColor, mixPalette } from './color.js'
import { winterCover } from './foliage.js'
import { oval, stroke } from './ink.js'
import { driftTufts } from './vegetation.js'
import { foliageBySeason, villageScale } from './village.js'
import { drawEaves } from './waterDrops.js'
import { drawRockingChair } from './rockingChair.js'

// 枝条的根部扎在主枝上，越往末端越容易受风，细叶更晚转向。
function willow(ctx, style, t, breeze) {
  const { bark, foliage, leaves, cover, snow, fluff, rime, growth, shed, bulk = 1 } = style
  ctx.beginPath()
  ctx.moveTo(-13 * bulk, -14)
  ctx.bezierCurveTo(-25 * bulk, -96, 27 * bulk, -95, -6 * bulk, -223)
  ctx.bezierCurveTo(41 * bulk, -99, -1 * bulk, -96, 8 * bulk, -14)
  ctx.fillStyle = bark
  ctx.fill()
  const crown = growth * (1 - shed)
  for (const root of [-52, 45, 0]) {
    // 两侧柳枝承雪后压低，卸雪时枝梢先弹起，中央主枝不跟着晃。
    const load = root && style.shedding && snowLoad(style.winterTime, root < 0 ? 1 : 2, style)
    const rest = -241 + Math.abs(root) * .72
    const top = rest + (load?.lift ?? 0) * .6
    const depth = load ? cover * (1 - .85 * style.shedding * (1 - load.weight)) : cover
    ctx.beginPath()
    ctx.moveTo(8, -113)
    ctx.quadraticCurveTo(2, -146, root, top)
    stroke(ctx, bark, 6)
    if (crown > .02) oval(ctx, root, top + 31, 37 * crown, 48 * crown, foliage[0])
    for (let i = 0; i < 18; i++) {
      const phase = i * 5.13 + root
      const span = Math.sin(phase) * (39 + 11 * Math.cos(phase * 3.2))
      const length = 85 + 65 * Math.sin(phase * 8.2) ** 2
      const sway = breeze * 28 + 4 * Math.sin(t * 2.3 + phase)
      const shade = i % 4
      ctx.beginPath()
      ctx.moveTo(root, top + 24)
      ctx.quadraticCurveTo(root + span * .7, top - 59, root + span, top + 28)
      ctx.quadraticCurveTo(root + span, top + length / 2, root + span + sway, top + length)
      stroke(ctx, foliage[shade + 1], 1.05 + .55 * crown)
      if (rime && i % 2 === 0) {
        ctx.save()
        ctx.globalAlpha *= rime
        stroke(ctx, snow, 2.9)
        ctx.restore()
      }
      if (depth && i % 3 === 0) {
        ctx.beginPath()
        ctx.moveTo(root + span * .325, top - 7)
        ctx.quadraticCurveTo(root + span * .625, top - 27, root + span * .825, top - 5)
        stroke(ctx, snow, 3.8 * depth)
      }
      if (crown < .01) continue
      ctx.beginPath()
      for (let j = 0; j < 13; j++) {
        const u = j / 13
        // 枝梢的芽最后舒展，入秋按固定的叶位先后脱落，风吹时叶柄仍贴住柳条。
        const order = (i * .31 + j * .618) % 1
        const bud = growth < 1 ? growth * (1 - (1 - growth) * u * .68) : 1
        const leafSize = shed ? bud * ease((order * .78 + .22 - shed) / .22) : bud
        if (leafSize < .03) continue
        const x = root + span + sway * u * u
        const y = top + 28 * (1 - u) ** 2 + u * length
        const tip = ((j % 2 ? -6 : 6) + sway * u * .23 + 2 * Math.sin(t * 3.4 + phase + u)) * leafSize
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + tip - 5 * leafSize, y + 7 * leafSize, x + tip, y + 19 * leafSize)
        ctx.quadraticCurveTo(x + tip + 5 * leafSize, y + 7 * leafSize, x, y)
      }
      ctx.fillStyle = leaves[shade]
      ctx.fill()
      if (fluff && i % 4 === 0) {
        ctx.save()
        ctx.translate(root + span + sway, top + length)
        driftTufts(ctx, t, breeze, phase * .243 + 20, false, fluff)
        ctx.restore()
      }
    }
    if (load) {
      // 柳冠的积雪集中在枝头。雪从松脱处落下，石岸挡住落到树脚的雪团。
      ctx.save()
      ctx.beginPath()
      ctx.rect(-300, -300, 600, 284)
      ctx.clip()
      ctx.translate(root - 56, rest - 16)
      ctx.scale(.6, .6)
      snowFall(ctx, 116, load.lift, 0, load, style, breeze)
      ctx.restore()
    }
  }
}

const willowColors = {
  ...foliageBySeason,
  autumn: {
    day: ['#785521', '#aa7029', '#c58e24', '#eba628', '#ffdb5e'],
    night: ['#322332', '#62332f', '#88512a', '#ba7828', '#ecb155'],
  },
  winter: {
    day: ['#3a4350', '#514849', '#696167', '#79695f', '#a79991'],
    night: ['#0d1828', '#142036', '#25384d', '#36485f', '#5d6980'],
  },
}

export function drawWillows(ctx, scene, t, wind) {
  drawEaves(ctx, scene, t)
  const { w, shore, darkness = scene.night ? 1 : 0, season = 'summer', seasonProgress = .5, seasonMix = 0 } = scene
  const winter = winterCover(scene)
  const autumn = season === 'autumn'
  const growth = season === 'spring' ? .2 + .8 * ease(seasonProgress / .47) : season === 'winter' ? .2 : 1
  const palette = name => mixPalette(willowColors[name].day, willowColors[name].night, darkness)
  let foliage = palette(season)
  if (autumn) {
    foliage = mixPalette(palette('summer'), foliage, ease(seasonProgress / .46))
    foliage = mixPalette(foliage, palette('winter'), ease((seasonProgress - .6) / .4))
  } else if (seasonMix && scene.nextSeason && scene.nextSeason !== 'autumn') {
    foliage = mixPalette(foliage, palette(scene.nextSeason), seasonMix)
  }
  // 首页收起近景竹枝，冬日的两段落雪改由岸边柳树接住。按季内进度续播。
  const sunlit = scene.waterside === 'sunlitSnow'
  const cover = scene.snowCover ?? winter
  const style = {
    sunlit, winterTime: seasonProgress * previewSeconds,
    shedding: scene.titleScreen && scene.quiet && season === 'winter' && (sunlit || scene.waterside === 'bambooSnow')
      ? cover * (scene.detailAlpha ?? 1) : 0,
    fluff: scene.waterside === 'willowFluff' ? scene.detailAlpha ?? 1 : 0,
    rime: scene.waterside === 'rime' ? scene.detailAlpha ?? 1 : 0,
    bark: mixColor('#584628', '#121d27', darkness),
    snow: mixColor('#f5fcff', '#b6ccea', darkness),
    cover, growth: growth * (1 - winter),
    shed: autumn ? ease((seasonProgress - .27) / .66) : 0,
    foliage, leaves: growth < 1 ? mixPalette(foliage.slice(1), foliage, growth) : foliage,
  }
  const unit = villageScale(scene)
  const dated = scene.titleScreen && scene.worldDay != null
  const years = dated ? (scene.natural?.worldYears ?? scene.yearIndex ?? 0) : 0
  // 左岸大柳树九十年由壮而老再平滑回春；桥边小柳树五十五年由嫩柳长茂再平滑轮回，跨周期不跳变。
  const bigAge = dated ? years % 90 : 0
  const bigCycle = dated ? ease(bigAge / 72) * (1 - ease((bigAge - 72) / 18)) : 0
  const bigBulk = dated ? .88 + .32 * bigCycle : 1
  const smallAge = dated ? (years + ((scene.worldSeed ?? 0) % 9)) % 55 : 0
  const smallCycle = dated ? ease(smallAge / 34) * (1 - ease((smallAge - 43) / 12)) : 0
  const smallSize = dated ? .36 + .32 * smallCycle : .42
  const smallBulk = dated ? .85 + .22 * smallCycle : .85
  for (const [x, size, bulk, main] of [[w * .12, 1, bigBulk, true], [w * .38, smallSize, smallBulk, false]]) {
    ctx.save()
    // 树身缩小，树根仍在同一排石岸上沿。
    ctx.translate(x, shore - 16 * unit * (1 - size))
    ctx.scale(unit * size, unit * size)
    const breeze = wind(x)
    style.side = main ? 1 : -1
    style.bulk = bulk
    willow(ctx, style, t, breeze)
    if (main) drawRockingChair(ctx, scene, t, breeze, style.cover)
    ctx.restore()
  }
}
