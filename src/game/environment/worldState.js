import { clamp } from '../utils.js'
import { seedFor } from './random.js'
import { daysPerYear, seasonLength, seasons } from './seasons.js'
import { ease } from './time.js'
import { thunderPhase } from './weather.js'

const tau = Math.PI * 2

function resolvedDayOfYear(scene) {
  if (scene.dayOfYear != null) return scene.dayOfYear
  if (scene.worldDay != null) return 1 + ((Math.floor(scene.worldDay) % daysPerYear) + daysPerYear) % daysPerYear
  const info = seasons[scene.season ?? 'summer'] ?? seasons.summer
  const span = seasonLength(scene.season ?? 'summer')
  return 1 + (info.start - 1 + (scene.seasonProgress ?? .5) * span) % daysPerYear
}

// 统一的共享自然状态层：为日月星云、河道水位、雷电反光与村落作息提供连续物理量，
// 不改写原有场景字段，保证所有既有玩法与跨年测试完全兼容。
export function naturalState(scene) {
  const dayOfYear = resolvedDayOfYear(scene)
  const worldYears = scene.worldDay != null
    ? Math.max(0, (scene.worldDay - (seasons.spring.start - 1)) / daysPerYear)
    : (scene.yearIndex ?? 0)

  // 1. 太阳赤纬（夏至 +1 高悬，冬至 -1 低斜）与四季恒星日
  const sunDeclination = Math.sin((dayOfYear - 80) * tau / daysPerYear)
  const siderealDay = dayOfYear

  // 2. 连续河道水位：季节丰枯 + 降水涨水 + 朔望微潮 + 晴燥退水
  const seasonalWater = Math.sin((dayOfYear - 70) * tau / daysPerYear) * .36
  const rainSurge = (scene.rain ?? 0) * .45 + (scene.shelter ?? 0) * .25
  const lunarTide = scene.fullMoon ? .12 : (scene.moonPhase === 'new' ? .1 : -.04)
  const dryDrop = scene.dryDay ? -.42 : 0
  const waterLevel = clamp(seasonalWater + rainSurge + lunarTide + dryDrop, -1, 1)

  // 3. 村落作息与天气响应：黄昏陆续点灯 → 深夜逐户熄灯 → 仅留茶楼/桥头守灯
  const hour = scene.solarHour ?? scene.hour ?? 12
  const dusk = ease((hour - 17.2) / 2.2)
  const dawn = 1 - ease((hour - 4.8) / 1.8)
  // 熬过清晨天亮（9:00）再回绕深夜作息，避免 6:00 整窗灯与河面灯影瞬间闪亮。
  const afterMidnight = hour < 9 ? hour + 24 : hour
  const lateSleep = ease((afterMidnight - 21.8) / 3.4)
  const darkness = scene.darkness ?? 0
  const lampBase = Math.max(darkness, dusk * (hour >= 17 ? 1 : 0)) * (hour >= 4.5 && hour < 12 ? dawn : 1)
  const snowyGround = scene.season === 'winter' && (scene.snowCover ?? 1) > .08
  const laundryOut = !((scene.rain ?? 0) > .08 || (scene.snow ?? 0) > .08 ||
    (scene.hail ?? 0) > .08 || (scene.windStrength ?? 0) > .72 || snowyGround)
  // 春联在初春鲜红，入冬渐褪；来年春初重新贴新。
  const springDay = (dayOfYear - seasons.spring.start + daysPerYear) % daysPerYear
  const coupletFade = ease((springDay - 40) / 290)

  function houseLamp(index, keepLate = false) {
    if (darkness < .08 && lampBase < .08) return 0
    const stagger = ((index * .37) % 1)
    const turnOn = ease((lampBase - stagger * .28) / .35)
    if (keepLate) return turnOn * (.68 + .32 * (1 - lateSleep * .5))
    const sleepThreshold = .25 + stagger * .72
    const awake = 1 - ease((lateSleep - sleepThreshold) / .24)
    return turnOn * awake
  }

  // 4. 天气云态：随季节与天气切换云体纵横与层次
  const season = scene.season ?? 'summer'
  const cover = scene.cloudCover ?? 0
  const cloudForm = {
    flatness: cover > .65 ? .58 : season === 'summer' ? 1.18 : season === 'autumn' ? .68 : season === 'winter' ? .76 : .84,
    cirrus: season === 'autumn' ? .42 : season === 'spring' ? .34 : .24,
    tower: season === 'summer' ? 1.15 : season === 'winter' ? .82 : .96,
  }

  // 5. 雷暴闪电状态：跨天空、白墙、河面共享同一帧的随机位置与反光强度
  let lightning = null
  if (scene.thunderstorm) {
    const tick = scene.weatherTick ?? 0
    const phase = thunderPhase(tick)
    if (Math.abs(phase) <= 42) {
      const pulse = Math.cos(phase * Math.PI / 84) ** 2
      const cycle = Math.floor(tick / 480)
      const h = seedFor((scene.worldSeed ?? 77) ^ 0x6c696768, cycle)
      const xFrac = .14 + (h % 720) / 1000
      const sheet = ((h >>> 10) % 3 === 0) ? .85 : .42
      lightning = {
        pulse: pulse * scene.thunderstorm,
        cycle,
        seed: h,
        xFrac,
        sheet: pulse * scene.thunderstorm * sheet,
        glare: pulse * scene.thunderstorm * (sheet > .6 ? .48 : .32),
      }
    }
  }

  return {
    dayOfYear,
    worldYears,
    sunDeclination,
    siderealDay,
    waterLevel,
    cloudForm,
    lightning,
    villagePulse: {
      lampBase,
      lateSleep,
      laundryOut,
      coupletFade,
      houseLamp,
    },
  }
}
