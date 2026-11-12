const warm = s => s.season === 'spring' || s.season === 'summer'
const drizzle = s => s.rain > 0 && s.rain < .6
const fair = s => (s.weather === 'clear' || s.weather === 'cloudy') && !drizzle(s)
const dry = s => fair(s) || s.weather === 'overcast'
const daylight = s => s.hour >= 6 && s.hour < 18
const calmWater = s => s.waterId !== 'sea' && s.windStrength < .55 && s.waterside !== 'shoreIce'

// 只选一位来客。急流中不歇脚，强降水里不放飞鸟群。
export const wildlife = [
  { id: 'ducks', name: '小鸭跟游', weight: 5,
    when: s => warm(s) && daylight(s) && s.waterTemperature >= 15 && calmWater(s) && s.waterId !== 'river' && (dry(s) || drizzle(s)) },
  { id: 'koi', name: '锦鲤跃水', weight: 3,
    when: s => s.waterTemperature >= 12 && calmWater(s) && (dry(s) || drizzle(s)) },
  { id: 'frog', name: '荷塘青蛙', weight: 3,
    when: s => warm(s) && s.temperature >= 14 && calmWater(s) && (dry(s) || drizzle(s)) },
  { id: 'egret', name: '白鹭捕鱼', weight: 2,
    when: s => daylight(s) && s.waterTemperature > 4 && calmWater(s) && (dry(s) || s.weather === 'fog') },
  { id: 'turtle', name: '石上晒背', weight: 2,
    when: s => s.hour >= 9 && s.hour < 16 && s.temperature >= 16 && s.weather === 'clear' && !drizzle(s) && calmWater(s) },
  { id: 'butterfly', name: '花间蝶', weight: 5,
    when: s => s.season === 'spring' && daylight(s) && fair(s) && s.temperature >= 12 },
  { id: 'dragonfly', name: '蜻蜓点水', weight: 5,
    when: s => s.season === 'summer' && daylight(s) && dry(s) && calmWater(s) },
  { id: 'sparrow', name: '檐下麻雀', weight: 2,
    when: s => daylight(s) && (dry(s) || s.weather === 'snow') },
  { id: 'bat', name: '暮色蝙蝠', weight: 5,
    when: s => s.season === 'summer' && s.hour >= 18 && s.hour < 22 && dry(s) },
  { id: 'swallow', name: '春燕衔泥', weight: 5,
    when: s => s.season === 'spring' && daylight(s) && (dry(s) || drizzle(s)) },
  { id: 'geese', name: '雁阵南飞', weight: 5,
    when: s => s.season === 'autumn' && daylight(s) && (dry(s) || s.weather === 'wind') },
]
