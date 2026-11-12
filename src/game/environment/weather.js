// 云量控制日月能见度。雾气、降水与风力分别驱动远岸、近景和水面。
export const weatherTypes = {
  clear: { name: '晴天', cloudCover: .06, windStrength: .12 },
  cloudy: { name: '多云', cloudCover: .52, windStrength: .25 },
  overcast: { name: '阴天', cloudCover: .95, windStrength: .19, fog: .12 },
  wind: { name: '起风', cloudCover: .25, windStrength: .93 },
  rain: { name: '细雨', cloudCover: .85, windStrength: .35, rain: .58, fog: .23 },
  storm: { name: '暴风雨', cloudCover: 1, windStrength: .92, rain: 1, fog: .28,
    periods: ['noon', 'afternoon', 'dusk', 'evening', 'night'] },
  thunderstorm: { name: '雷暴', cloudCover: 1, windStrength: .95, rain: 1, thunderstorm: 1, fog: .32,
    periods: ['afternoon', 'dusk', 'evening', 'night'] },
  fog: { name: '有雾', cloudCover: .48, windStrength: .05, fog: 1,
    periods: ['predawn', 'dawn', 'early', 'morning'] },
  snow: { name: '飘雪', cloudCover: .78, windStrength: .26, snow: 1, fog: .24 },
  blizzard: { name: '暴风雪', cloudCover: 1, windStrength: .98, snow: 1, blizzard: 1, fog: .6 },
  hail: { name: '冰雹', cloudCover: .97, windStrength: .77, hail: 1, fog: .1,
    periods: ['noon', 'afternoon', 'dusk'] },
}

export function isSevereWeather(weather) {
  return weather === 'storm' || weather === 'thunderstorm' || weather === 'blizzard' || weather === 'hail'
}

// 闪电与雷声共用对局时钟，暂停期间不推进。
export function thunderPhase(tick) {
  return tick % 480 - 120
}

export function weatherAt(from, to = from, mix = 0) {
  const blend = key => (weatherTypes[from][key] ?? 0) * (1 - mix) + (weatherTypes[to][key] ?? 0) * mix
  const weather = mix < .5 ? from : to
  return {
    weather, shelter: isSevereWeather(weather) ? 1 : 0,
    cloudCover: blend('cloudCover'), windStrength: blend('windStrength'),
    rain: blend('rain'), snow: blend('snow'), hail: blend('hail'), fog: blend('fog'),
    blizzard: blend('blizzard'), thunderstorm: blend('thunderstorm'),
  }
}
