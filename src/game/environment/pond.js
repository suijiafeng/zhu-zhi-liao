import { growthRandom } from './phenology.js'
import { seasonOrder } from './seasons.js'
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
