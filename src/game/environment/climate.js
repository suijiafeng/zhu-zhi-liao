import { clamp } from '../utils.js'

// 水温比气温变化缓慢。这里是用于挑选物候的水乡近似值，单位为摄氏度。
const climate = {
  spring: { low: 10, high: 21, water: 15 },
  summer: { low: 23, high: 34, water: 26 },
  autumn: { low: 10, high: 22, water: 18 },
  winter: { low: -4, high: 4, water: 4 },
}

const ordinary = { weight: 5, warmth: 0, moisture: 0, breeze: 1 }
const humid = { weight: 3, warmth: -2, moisture: .12, breeze: .76 }
const dry = { weight: 3, warmth: 2, moisture: -.12, breeze: 1.24 }
const clearing = { weight: 4, warmth: -1, moisture: .2, breeze: .9, afterRain: true }
const wetWeather = ['rain', 'snow', 'fog', 'hail', 'storm', 'blizzard', 'thunderstorm']

export function climateOptions({ season, weather }) {
  if (wetWeather.includes(weather)) return [ordinary, humid]
  if (season !== 'winter' && ['clear', 'cloudy'].includes(weather)) return [ordinary, humid, dry, clearing]
  return [ordinary, humid, dry]
}

export function localClimate(scene, air) {
  const { season, hour, cloudCover, windStrength, weather } = scene
  const { low, high, water } = climate[season]
  const warm = .5 + .5 * Math.cos((hour - 14) * Math.PI / 12)
  const degrees = low + (high - low) * warm + air.warmth - 3 * warm * cloudCover
  const wet = wetWeather.includes(weather)
  const moisture = .78 - .3 * warm + cloudCover * .14 + air.moisture
  return {
    temperature: Math.round(scene.snow ? Math.min(0, degrees) : degrees),
    waterTemperature: water + air.warmth * .5,
    humidity: clamp(moisture, wet ? .92 : air.afterRain ? .87 : .3, 1),
    afterRain: !!air.afterRain,
    windStrength: clamp(windStrength * air.breeze, 0, 1),
  }
}

export function moonPhases(scene, mod) {
  if (mod.moon) return ['full']
  if (!scene.night || scene.cloudCover >= .94) return [null]
  // 午夜前后看不到贴近日出的细月牙。
  return scene.hour >= 22 || scene.hour < 3
    ? ['new', 'gibbous', 'full']
    : ['new', 'crescent', 'half', 'gibbous', 'full']
}
