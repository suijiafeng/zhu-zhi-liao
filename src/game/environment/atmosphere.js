const drySky = s => s.weather === 'clear' || s.weather === 'cloudy'
const warmSeason = s => s.season === 'spring' || s.season === 'summer'
const early = s => s.period === 'dawn' || s.period === 'early'
const lowSun = s => s.period === 'early' || s.period === 'dusk'
const rainbow = s => warmSeason(s) && s.afterRain && lowSun(s) && drySky(s)

export const atmosphere = [
  { id: 'rainbow', name: '雨后彩虹', weight: 4, when: rainbow },
  { id: 'doubleRainbow', name: '双彩虹', weight: .4, when: rainbow },
  { id: 'distantStorm', name: '远山雷暴', weight: 3,
    when: s => s.season === 'summer' && ['afternoon', 'dusk'].includes(s.period) && s.weather === 'cloudy' },
  { id: 'heatHaze', name: '暑气蒸腾', weight: 3,
    when: s => s.season === 'summer' && s.temperature >= 29 && s.weather === 'clear' && ['noon', 'afternoon'].includes(s.period) },
  { id: 'goldenMist', name: '金色晨雾', weight: 3,
    when: s => early(s) && (s.weather === 'fog' || (s.humidity > .75 && drySky(s))) },
  { id: 'sunbeams', name: '林间晨光', weight: 2,
    when: s => ['early', 'morning'].includes(s.period) && drySky(s) && s.humidity > .55 },
  { id: 'fieryClouds', name: '火烧云', weight: 3,
    when: s => ['dusk', 'evening'].includes(s.period) && drySky(s) },
  { id: 'sunshower', name: '太阳雨', weight: 2, effects: { rain: .38 },
    when: s => s.season === 'summer' && s.weather === 'cloudy' && s.hour >= 9 && s.hour < 18 },
  { id: 'cloudRays', name: '云隙光', weight: 3,
    when: s => s.afterRain && s.weather === 'cloudy' && s.hour >= 7 && s.hour < 18 },
  { id: 'steamFog', name: '水面蒸汽雾', weight: 3,
    when: s => !warmSeason(s) && (early(s) || s.period === 'predawn') && s.waterTemperature > s.temperature + 3 &&
      s.windStrength < .32 && (drySky(s) || s.weather === 'fog') },
]
