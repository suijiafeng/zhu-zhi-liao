// offset 表示相对满月提前或延后多少小时走过天空。盈月亮在右侧，亏月亮在左侧。
export const moonPhases = {
  new:            { light: 0, offset: 0 },
  crescent:       { light: .18, offset: 8 },
  half:           { light: .5, offset: 6 },
  gibbous:        { light: .76, offset: 3 },
  full:           { light: 1, offset: 0 },
  waningGibbous:  { light: .76, offset: -3 },
  lastQuarter:    { light: .5, offset: -6 },
  waningCrescent: { light: .18, offset: -8 },
}

const phases = Object.keys(moonPhases)

// 逐日观景时，同一类月相也会一夜比一夜圆或瘦。每月只留一晚朔、一晚望。
export function moonOnNight(night) {
  const age = night / 29.53 % 1
  const nearest = Math.round(age * 8)
  const moonPhase = phases[nearest % 8]
  const light = (1 - Math.cos(age * 2 * Math.PI)) / 2
  const offset = 12 - 24 * age
  if (Math.abs(offset) < 12 / 29.53) return { moonPhase: 'full', moonOrbit: moonPhases.full, fullMoon: true }
  if (Math.abs(offset) > 12 - 12 / 29.53) return { moonPhase: 'new', moonOrbit: moonPhases.new, fullMoon: false }
  return {
    moonPhase: moonPhase === 'new' ? (age < .5 ? 'crescent' : 'waningCrescent')
      : moonPhase === 'full' ? (age < .5 ? 'gibbous' : 'waningGibbous') : moonPhase,
    moonOrbit: { light, offset }, fullMoon: false,
  }
}

export function moonHour(hour, phase) {
  return (hour + 6) % 12 + phase.offset
}

export function moonOptions(scene, mod) {
  if (mod.moon) return ['full']
  if (!scene.night || scene.cloudCover >= .94) return [null]
  // 新月无光。其余月相只选在当前时刻已升起且还没落山的。
  return Object.keys(moonPhases).filter(id => {
    const hour = moonHour(scene.hour, moonPhases[id])
    return hour > 0 && hour < 12
  })
}

const deepNight = s => ['night', 'late', 'predawn'].includes(s.period)
const darkSky = s => deepNight(s) && s.weather === 'clear' && !s.fullMoon

export const astronomy = [
  { id: 'meteor', name: '流星', weight: 2, when: darkSky },
  { id: 'meteorShower', name: '流星雨', weight: .32,
    when: s => darkSky(s) && (s.moonOrbit ?? moonPhases[s.moonPhase])?.light <= .18 },
  { id: 'moonHalo', name: '月晕', weight: 1.4,
    when: s => deepNight(s) && s.weather === 'cloudy' && (s.moonOrbit ?? moonPhases[s.moonPhase])?.light >= .76 },
]
