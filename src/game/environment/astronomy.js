const deepNight = s => ['night', 'late', 'predawn'].includes(s.period)
const darkSky = s => deepNight(s) && s.weather === 'clear' && !s.fullMoon

export const astronomy = [
  { id: 'meteor', name: '流星', weight: 2, when: darkSky },
  { id: 'meteorShower', name: '流星雨', weight: .32,
    when: s => darkSky(s) && (s.moonPhase === 'new' || s.moonPhase === 'crescent') },
  { id: 'moonHalo', name: '月晕', weight: 1.4,
    when: s => deepNight(s) && s.weather === 'cloudy' && (s.fullMoon || s.moonPhase === 'gibbous') },
]
