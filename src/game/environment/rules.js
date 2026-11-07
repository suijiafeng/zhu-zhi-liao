// 彩头只约束题意需要的部分，空出的维度仍按季节和时段搭配。
const nights = ['evening', 'night', 'late', 'predawn']
const sunrise = ['dawn', 'early']
export const sceneRules = {
  dawn: { periods: sunrise },
  'z-rooster': { periods: sunrise },
  dusk: { periods: [...sunrise, 'dusk'], weather: ['clear', 'cloudy'] },
  newyear: { seasons: ['spring'] },
  plum: { seasons: ['spring', 'summer'], weather: ['rain'] },
  sun: { seasons: ['summer'], periods: ['morning', 'noon', 'afternoon'], weather: ['clear'] },
  thunder: { weather: ['storm'] },
  lightning: { weather: ['storm'] },
  rain: { periods: nights, weather: ['rain', 'storm'] },
  night: { seasons: ['summer'], periods: nights, weather: ['clear', 'cloudy'] },
  'z-dragon': { periods: nights, weather: ['clear', 'wind'] },
  fog: { weather: ['fog'] },
  autumn: { seasons: ['autumn'], weather: ['wind'] },
  wind: { weather: ['wind'] },
  moon: { seasons: ['autumn'], periods: ['night', 'late', 'predawn'], weather: ['clear'] },
  star: { periods: ['night', 'late', 'predawn'], weather: ['clear'] },
  lake: { weather: ['clear', 'cloudy', 'fog', 'snow'] },
}
