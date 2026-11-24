import { growthRandom } from './phenology.js'
import { growingYear, seasonOrder } from './seasons.js'
import { ease } from './time.js'

// 用一季作时间单位，春初为 0，夏初为 1。每株的生长顺序由同一块地的种子固定。
export function pondGrowth(scene, season = scene.season, progress = scene.seasonProgress ?? .5) {
  const age = seasonOrder.indexOf(season) + progress
  const vigor = growthRandom(scene.plantSeed, 'pond', scene.titleScreen ? 1734 : scene.visualSeed)
  return {
    age, dry: ease((age - 1.84) / .64),
    blossom: ease((age - .25) / .44) * (1 - ease((age - 1.48) / .32)),
    ears: ease((age - 1.73) / .27),
    offset: vigor(),
    farLotus: lotusGrowth(age, vigor()), nearLotus: lotusGrowth(age, vigor()),
    rightReeds: vigor(), leftReeds: vigor(),
  }
}

// 两株花各有花期。莲蓬比梗先折落，晚熟的一株有时能留下半截枯梗。
export function lotusGrowth(age, vigor) {
  const ripening = age - 1.48 - .72 * vigor
  return {
    growth: ease((age - .08 - vigor * .27) / .63),
    bloom: ease((age - .72 - .22 * vigor) / .42),
    fruit: ease(ripening / .28),
    wilt: ease((ripening - .14) / .57),
    drop: ease((ripening - .42) / .26),
    remains: 1 - ease((ripening - .74) / .62),
  }
}

// 这一茬的老叶会带着折痕一直沉下去，来春新叶重新长。两种观景共用折枝日期。
function pondStorm({ titleScreen, stormStory }) {
  if (!titleScreen || !stormStory) return
  const { day, days } = stormStory
  if (growingYear(day) === growingYear(day + days)) return stormStory
}

// 快览等到雨后清晨。逐日的晴日可能在数周后，池水在折枝后当夜就开始退。
function ebbTime(scene, { after, seconds }) {
  return scene.dayIndex == null ? after : Math.max(after, seconds - 14)
}

export function stormStone(scene) {
  const story = pondStorm(scene)
  if (!story || story.seconds <= -3.5 || story.days >= 86) return
  const ebb = ebbTime(scene, story)
  const rise = ease((story.seconds + 1) / 2.8) * (1 - ease(ebb / 3.2))
  const mud = ease(ebb / 2) * (1 - ease((story.days - 45) / 41))
  // 逐日只在退水那一段露石，往后水位照常起落。泥痕比这次退水留得更久。
  const ebbWindow = scene.dayIndex == null ? 1 - (scene.seasonMix ?? 0) : 1 - ease((ebb - 10) / 4)
  const alpha = scene.season === 'summer' ? ease((story.seconds + 3.5) / 1.8) * ebbWindow : 0
  return { rise, mud, alpha }
}

// 0 为平水，1 为浅滩退到最低处。无风少雨的秋日，雾散后水先退，午后又涨。
function dryWater(time, quick, season) {
  if (!quick) return ease((time - 7) / 1.6) * ease((17.5 - time) / 1.8)
  if (season === 'autumn') return ease((time - 6.5) / 1.5) * ease((15.5 - time) / 1.8)
  return ease((time - 8.6) / 1.05) * ease((21.5 - time) / 1.8)
}

export function pondWater(scene) {
  const { titleScreen, dayIndex, hour, solarHour, temperature, weather, afterRain } = scene
  const quick = titleScreen && dayIndex == null
  const dry = titleScreen ? scene.dryDay : temperature >= 16 && weather === 'clear' && !afterRain && !scene.rain
  const time = solarHour ?? hour
  const low = dry ? dryWater(time, quick, scene.season) : 0
  const storm = stormStone(scene)
  const drop = storm ? Math.max(low, storm.alpha) * (1 - storm.rise) - .3 * storm.rise : low
  return { drop, mud: storm?.mud ?? 0 }
}

export function stormPad(scene) {
  const story = pondStorm(scene)
  if (!story || story.seconds <= -1.2) return
  const { seconds, days } = story
  const ebb = ebbTime(scene, story)
  const gust = ease(1 + seconds / 1.2)
  const fold = ease(seconds / .82)
  const settle = ease((seconds - .82) / 1.2)
  // 叶缘先掀起，翻过中脉，短暂回弹后低垂。老折痕从叶尖开始发黄。
  const angle = .72 * gust + 2.13 * fold - .6 * settle + .48 * settle * ease(ebb / 3)
  return { angle, fold, bruise: ease(days / 16), ebb }
}

// 最靠外的一片大叶翻折后，原来在这边落脚的青蛙改到花梗旁的完整叶片。
export function frogPadAfterStorm(scene, pad) {
  const story = pondStorm(scene)
  return story?.days >= 0 ? (pad === 0 ? 1 : 0) : pad
}

// 先出水的叶片夏末就会发黄。接水珠的那片荷叶入秋才开始卷边。
export const wetPadIndex = 3

export function padGrowth({ age, offset }, index) {
  const delay = index === wetPadIndex ? .59 : (offset + index * .618) % 1
  const fading = age - 1.73 - .72 * delay
  return {
    delay,
    emerge: ease((age - .42 * delay) / .43),
    curl: ease(fading / .35),
    sink: ease((fading - .22) / .28),
  }
}

// 同一丛里每根草萌发和倒伏的时间错开。弱的一丛会在入冬前就倒尽。
export function reedGrowth(age, vigor, index) {
  const delay = (index * .618) % 1
  // 换年时旧梗已倒尽，新芽从零长起。先在岸线下生根，再按原有速度冒头。
  const growth = ease(age / .02) * ease((age + .08 - .3 * delay) / .48)
  const wilt = ease((age - 2.08 - .58 * delay) / .8)
  const gone = ease((age - 2.13 - 1.1 * vigor - .45 * delay) / .32)
  return { size: growth * (1 - gone), wilt }
}
