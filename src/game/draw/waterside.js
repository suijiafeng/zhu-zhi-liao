import { clamp } from '../utils.js'
import { mixColor } from './color.js'
import { homeEnvironment } from '../environment/home.js'
import { windField } from '../environment/wind.js'
import { prepareStormStory } from '../environment/stormStory.js'
import { naturalState } from '../environment/worldState.js'
import { chairVisit } from '../environment/rockingChair.js'
import { nestAt } from '../environment/nest.js'
import { createSky, celestialPosition } from './sky.js'
import { drawHaze, drawWeather } from './weather.js'
import { villagePainter } from './villageLayer.js'
import { drawVillageLife } from './villageLife.js'
import { drawWillows } from './willow.js'
import { listenerProgress } from './rockingChair.js'
import { drawNestRepair } from './nestRepair.js'
import { drawSwallowNest } from './swallowNest.js'
import { prepareFisher, drawFisher, drawFishingLine } from './bankAngler.js'
import { drawBranchRest } from './branchRest.js'
import { drawRiver } from './river.js'
import { drawBoat, prepareBoat } from './boat.js'
import { dockLayout, drawDock } from './dock.js'
import { drawPond } from './pond.js'
import { baskingSite, drawBaskingStone } from './stormPond.js'
import { drawWaterFeatures } from './vegetation.js'
import { drawCanopy, drawFallingLeaves } from './canopy.js'
import { drawShoreAir, drawWaterAir } from './atmosphere.js'
import { createWildlife } from './wildlife.js'
import { projectReactions } from './reactions.js'
import {
  drawColorGradeAndVignette,
  drawFoliageAndMotes,
  drawPaperGrain,
  drawRiverPolish,
  drawSkyAtmospherePolish,
  drawVillageGlowDynamic,
} from './visualPolish.js'
import { renderWebGLBloom } from './webglOptics.js'

function drawBoatAndMist(ctx, scene, t, boat) {
  drawBoat(ctx, scene, t, boat)
  drawWaterAir(ctx, scene, t)
}

export function drawCrossing(ctx, scene, t, group) {
  const boat = prepareBoat(scene, t)
  const site = scene.baskingSite
  const actors = group ?? []
  if (site?.drop > 0) actors.push({ y: site.y, draw: drawBaskingStone })
  // 游向桥洞的鸭子会依次经过船后。升起的水雾仍在船前，收桨和抬头不改变遮挡。
  if (boat) actors.push({ ...boat, draw: drawBoatAndMist })
  else drawWaterAir(ctx, scene, t)
  for (const actor of actors.sort((a, b) => a.y - b.y)) actor.draw(ctx, scene, t, actor)
}

export function createWaterside(ctx, view) {
  const { width, height } = ctx.canvas
  const unit = Math.min(width / 850, height / 1000)
  const w = width / unit
  const h = height / unit
  // 对局稍微抬高水岸，让倒影和速度弧之间留出一片水面。
  const tall = clamp(h / w - 1, 0, 1)
  const shore = Math.round(h * (view?.quiet ? .761 + .048 * tall : .766 + .055 * tall))
  ctx.setTransform(unit, 0, 0, unit, 0, 0)
  const scene = { w, h, shore, dock: dockLayout(w, h, shore), eaves: [], houses: [] }
  const air = view?.air ?? { time: 0, travel: 0 }
  const sky = createSky(ctx, scene)
  const village = villagePainter(ctx, scene)
  const wildlife = createWildlife(scene)
  return (t, game) => {
    const mod = game?.mod
    const environment = view?.year?.(t) ?? game?.environment ?? homeEnvironment(t, view?.seed)
    scene.previewDay = environment.previewDay
    Object.assign(scene, environment)
    scene.quiet = view?.quiet ?? (!!game && game.mode !== 'leisure')
    scene.titleScreen = !game
    scene.weatherTick = game?.tick ?? environment.weatherTick ?? t * 60
    prepareStormStory(scene)
    scene.natural = naturalState(scene)
    view?.light?.(scene.darkness)
    if (!game && scene.quiet && scene.skyEvent === 'rainbow') scene.detailAlpha *= .25
    scene.sun = celestialPosition(scene)
    scene.motion = projectReactions(game, t, scene, view)
    const gust = game?.event?.type === 'gust' ? game.event.t : 0
    const wind = windField(scene, t, gust)
    // 风程按背景时钟累加，变速、换向时云和雨雪都从原处继续移动。
    const speed = wind(w / 2)
    air.travel += (t - air.time) * ((air.speed ?? speed) + speed) / 2
    air.time = t
    air.speed = speed
    scene.windSpeed = speed
    scene.windTravel = air.travel
    const alert = game?.flight ? 1 : Math.min(1, (game?.speed ?? 0) / .35)
    scene.nest = !game && scene.worldDay != null ? nestAt(scene) : null
    sky(t, mod)
    drawSkyAtmospherePolish(ctx, scene, t)
    if (!scene.quiet || scene.nest?.fledged) wildlife.sky(ctx, t)
    village(t)
    drawVillageLife(ctx, scene, t, wind)
    drawVillageGlowDynamic(ctx, scene, t)
    drawShoreAir(ctx, scene, t)
    scene.chairVisit = chairVisit(scene)
    drawWillows(ctx, scene, t, wind)
    drawSwallowNest(ctx, scene, t)
    scene.fishing = prepareFisher(scene)
    // 最初是老一辈在岸上，握竿人只在陪伴时出现。长大后他自己来钓鱼、坐摇椅。
    view?.ownerOnBank?.(scene.fishing?.elder === false || scene.chairVisit?.elder === false ||
      !!scene.fishing?.child || listenerProgress(scene.chairVisit) > 0)
    view?.sample?.(scene)
    drawFisher(ctx, scene, t, wind)
    drawBranchRest(ctx, scene, t)
    // 柳树、檐下的燕巢和石阶都在对岸。雾要同时罩住它们和屋舍，再映进河里。
    drawHaze(ctx, scene, t)
    if (scene.quiet) {
      // 让薄雾进入倒影，夜间只保留一层很淡的蓝灰色。
      ctx.save()
      const mist = ctx.createLinearGradient(0, shore - 330, 0, shore)
      const tint = mixColor('#ffedcd', '#8da8ce', scene.darkness)
      mist.addColorStop(0, tint + '00')
      mist.addColorStop(.72, tint + '43')
      mist.addColorStop(1, tint + '57')
      ctx.globalAlpha = (1 - .7 * scene.darkness) * (1 - .7 * scene.fog)
      ctx.fillStyle = mist
      ctx.fillRect(0, shore - 330, w, 330)
      ctx.restore()
    }
    drawRiver(ctx, scene, t, wind, air.current ??= {})
    drawRiverPolish(ctx, scene, t)
    drawFishingLine(ctx, scene, t, wind)
    // 首页保留栈桥和猫一家，收起两边的竹枝给题字留白。
    const near = !scene.quiet || scene.titleScreen
    scene.baskingSite = near ? baskingSite(scene) : null
    drawCrossing(ctx, scene, t, near ? wildlife.prepare(t) : null)
    if (near) {
      wildlife.water(ctx, t)
      drawNestRepair(ctx, scene, t)
    }
    drawWaterFeatures(ctx, scene, t)
    if (near) {
      drawFallingLeaves(ctx, scene, t, wind)
      drawDock(ctx, scene, t, wind, alert)
      drawPond(ctx, scene, t, wind)
      wildlife.near(ctx, t, wind)
    }
    drawFoliageAndMotes(ctx, scene, t)
    if (!scene.quiet) drawCanopy(ctx, scene, t, wind)
    drawWeather(ctx, scene, t, wind)
    renderWebGLBloom(ctx, scene)
    drawPaperGrain(ctx, scene)
    drawColorGradeAndVignette(ctx, scene)
  }
}
