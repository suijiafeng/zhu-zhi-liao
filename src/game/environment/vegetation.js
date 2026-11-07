// 先看实物能否出现（开花、结冰），再看光线、水气和风是否适合。
const morning = s => s.hour >= 5 && s.hour < 10.5
const fair = s => s.cloudCover < .7 && !s.night && !s.rain && !s.hail
const winter = s => s.season === 'winter'
const quietWater = s => s.waterId === 'lake' || s.waterId === 'stream'

export const vegetation = [
  { id: 'willowFluff', name: '柳絮纷飞', weight: 3,
    when: s => s.season === 'spring' && fair(s) && !s.afterRain && s.humidity < .85 },
  { id: 'petalEddy', name: '桃花流水', weight: 4,
    when: s => s.season === 'spring' && s.windStrength < .55 && s.waterId !== 'sea' },
  { id: 'lotusDrops', name: '荷叶滚珠', weight: 5,
    when: s => s.season === 'summer' && s.windStrength < .6 && s.waterId !== 'sea' && (s.afterRain || s.rain > 0 || morning(s) && s.humidity > .75) },
  { id: 'reedTufts', name: '芦苇飞絮', weight: 4,
    when: s => s.season === 'autumn' && fair(s) && s.windStrength > .1 && !s.afterRain },
  { id: 'bambooSnow', name: '竹枝落雪', weight: 4,
    when: s => winter(s) && (s.snow > 0 || s.windStrength > .45) },
  { id: 'icicles', name: '檐冰消融', weight: 3,
    when: s => winter(s) && !s.night && !s.snow && s.temperature >= 0 && s.temperature <= 5 },
  { id: 'shoreIce', name: '河岸薄冰', weight: 4,
    when: s => winter(s) && s.temperature < -1 && quietWater(s) && s.windStrength < .4 },
  { id: 'sunlitSnow', name: '雪后初晴', weight: 4,
    when: s => winter(s) && s.weather === 'clear' && !s.night },
  { id: 'rime', name: '雾凇', weight: 5,
    when: s => winter(s) && s.temperature < 0 && s.humidity >= .82 && s.windStrength < .35 },
  { id: 'dew', name: '晨露', weight: 3,
    when: s => morning(s) && fair(s) && s.humidity >= .74 && s.temperature > 2 && s.windStrength < .35 && !winter(s) },
  { id: 'eaveDrips', name: '雨后檐滴', weight: 3,
    when: s => s.afterRain && !winter(s) && s.rain < .15 },
]
