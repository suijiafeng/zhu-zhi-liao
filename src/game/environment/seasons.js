// 数值表示同一季节内各种天气的相对机会。没有列出的天气不会抽到。
export const seasons = {
  spring: { name: '春', weights: { clear: 5, cloudy: 4, overcast: 2, wind: 2, fog: 5, rain: 5, storm: 1, hail: .6 } },
  summer: { name: '夏', weights: { clear: 6, cloudy: 4, overcast: 2, wind: 2, fog: 2, rain: 3, storm: 4, thunderstorm: 3, hail: 1 } },
  autumn: { name: '秋', weights: { clear: 7, cloudy: 3, overcast: 2, wind: 5, fog: 5, rain: 2, storm: 1 } },
  winter: { name: '冬', weights: { clear: 5, cloudy: 2, overcast: 2, wind: 2, fog: 3, snow: 7, blizzard: 2 } },
}
