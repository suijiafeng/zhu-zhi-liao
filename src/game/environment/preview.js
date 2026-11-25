import { seedFor } from './random.js'
import { daysPerYear, previewClock, previewYear, seasons } from './seasons.js'
import { egretVisit } from './riverLife.js'
import { riverFamily } from './fishing.js'
import { isSevereWeather } from './weather.js'
import { duckPassage } from './boatPass.js'

// 编排和开场时刻分别抽取，整段快览里的每一刻都有同样的机会。
export function previewStartSeconds(seed) {
  const start = seedFor(seed, 1) / 2 ** 32 * previewYear
  // 快览零点已是早八点。抽到次年春初的凌晨时，回到首年同一时刻。
  return start - previewClock(start).round * previewYear
}

const distantStorm = [33, 34.5, { skyEvent: 'distantStorm' }]

// 每组只放能前后衔接的片段。夜空与当晚的云量、月相一起选，避免朔夜出现月晕。
const variants = {
  morning: [
    ['rain', 'clear', { skyEvent: 'rainbow', waterside: 'eaveDrips', life: 'butterfly' }],
    ['fog', 'clear', { skyEvent: 'goldenMist', life: 'egret' }],
    ['rain', 'cloudy', { skyEvent: 'cloudRays', waterside: 'eaveDrips', life: 'swallow' }],
    ['cloudy', 'clear', { skyEvent: 'sunbeams', life: 'butterfly' }],
  ],
  spring: [
    ['rain', { waterside: 'petalEddy', life: 'swallow' }, { waterside: 'eaveDrips', life: 'koi' }],
    ['cloudy', { waterside: 'willowFluff', life: 'butterfly' }, { skyEvent: 'fieryClouds' }],
    ['clear', { waterside: 'willowFluff', life: 'sparrow' }, { life: 'koi' }],
  ],
  springNight: [
    ['cloudy', 'waningGibbous', 'moonHalo'],
    ['clear', 'half', 'meteor'],
    ['cloudy', 'full', 'moonHalo'],
  ],
  summer: [
    ['storm', 'thunderstorm', 'rain', 'dragonfly', distantStorm],
    ['hail', 'storm', 'rain', 'koi', distantStorm],
    ['rain', 'rain', 'cloudy', 'egret', [34, 37.5, { waterside: 'lotusDrops', life: 'frog' }]],
    ['cloudy', 'clear', 'clear', 'dragonfly', [36.5, 39.5, { skyEvent: 'fieryClouds' }]],
  ],
  summerNight: [
    ['clear', 'new', 'meteorShower'],
    ['cloudy', 'full', 'moonHalo'],
    ['clear', 'gibbous', 'meteor'],
  ],
  autumn: ['wind', 'rain', 'cloudy'],
  autumnNight: ['full', 'gibbous', 'lastQuarter'],
  winter: [
    ['snow', 'blizzard', 'snow', 'bambooSnow'],
    ['snow', 'snow', 'cloudy', 'rime'],
    ['overcast', 'cloudy', 'clear', 'shoreIce'],
  ],
  winterNight: ['crescent', 'full', 'waningGibbous'],
  water: [['lake', 'river'], ['stream', 'sea']],
}

// 每一组是一位。步长在每位上各加一，与总数互质，整轮走完才重复。
const parts = Object.entries(variants)
export const previewCount = parts.reduce((n, [, options]) => n * options.length, 1)
const stride = parts.reduceRight((n, [, options]) => n * options.length + 1, 0)

function select(code) {
  const selected = {}
  for (const [name, options] of parts) {
    selected[name] = options[code % options.length]
    code = Math.floor(code / options.length)
  }
  return selected
}

function previewCode(seed, round) {
  // 默认从雨后彩虹开始，随机开场时所有组合都可作为起点。
  const origin = seed ? seedFor(seed, 0) % previewCount : 0
  // 春初的积雪会回看上一年的天气。
  return ((origin + round * stride) % previewCount + previewCount) % previewCount
}

export function plantSeedFor(seed, round) {
  const code = previewCode(seed, round)
  return code ? seedFor(1734, code) : 1734
}

export function previewFor(seed, round) {
  const code = previewCode(seed, round)
  const {
    morning, spring, springNight, summer, summerNight, autumn, autumnNight, winter, winterNight,
    water: [calm, rough],
  } = select(code)
  const previousMoon = !seed && !round ? winterNight : select((code + previewCount - stride) % previewCount).winterNight
  // 白鹭带幼鸟的那年，选一个清晨下过雨的夏日。阵雨在鸭群过桥前收住。
  const egretShower = egretVisit({
    titleScreen: true, life: 'egret', season: 'summer', yearIndex: round,
    worldSeed: seed, worldDay: round * daysPerYear + seasons.summer.start - 1,
  }).child
  const noon = egretShower ? 'egret' : summer[1] === 'clear' ? 'turtle' : summer[3]
  const fronts = [
    [0, 'fog'], [1.8, morning[0]], [3.6, morning[1]], [8, spring[0]], [12, 'clear'], [18, springNight[0]], [22, 'clear'],
    [24, egretShower ? 'rain' : 'clear'], [27, 'clear'], [33, 'cloudy'], [35, summer[0]], [37.5, summer[1]], [40, summer[2]], [43, summerNight[0]],
    [48, 'fog'], [52, 'clear'], [56, autumn], [58.3, 'clear'], [69, 'cloudy'],
    [72, 'clear'], [77, 'cloudy'], [80, winter[0]], [83, winter[1]], [85, winter[2]], [87, 'clear'], [94, 'fog'],
  ].map(([start, id]) => {
    const water = isSevereWeather(id) || id === 'wind' ? rough : calm
    return [start, id, id === 'fog' ? 'lake' : water]
  })
  const snowy = winter[0] === 'snow'
  const plantSeed = plantSeedFor(seed, round)
  // 夏天只在部分年份的清晨加一班船。正午白鹭要来探水，便把河道留给它。
  const crossings = [{ start: 11.25, end: 16.55 }, { start: 58.3, end: 63.7 }]
  const summerPass = duckPassage(25, 32.5)
  if (noon !== 'egret' && plantSeed % 2 === 0) crossings.push(summerPass)
  const scenes = [
    [3, 5.8, morning[2]],
    [5.8, 11.2, { waterside: 'petalEddy', life: 'ducks' }],
    [11.2, 14, spring[1]],
    // 白额猫独守码头前后的两个春天都能等到锦鲤，天光仍按当年编排。
    [14, 17.6, [13, 14].includes(round % 16) ? { ...spring[2], life: 'koi' } : spring[2]],
    [18, 20.5, { skyEvent: springNight[2] }],
    [25, summerPass.duckEnd, { waterside: 'lotusDrops', life: 'ducks' }],
    [summerPass.duckEnd, 33, { skyEvent: 'heatHaze', life: noon, egretShower }],
    summer[4],
    summer[2] === 'rain' ? [40, 43, { waterside: 'lotusDrops', life: 'frog' }] : [40, 42, { life: 'bat' }],
    [43, 46, { skyEvent: summerNight[2] }],
    [48, 49.7, { skyEvent: 'steamFog' }],
    [49.7, 55.6, { life: 'ducks' }],
    [55.6, 59.7, { waterside: 'reedTufts', life: 'geese', changeLead: autumn === 'wind' }],
    [60.3, 63.5, { skyEvent: 'fieryClouds' }],
    [74, 76.5, { waterside: snowy ? 'sunlitSnow' : null, life: 'sparrow' }],
    [77, 79, { waterside: snowy ? 'icicles' : 'shoreIce' }],
    [80, 86, { waterside: winter[3] }],
    [89, 93.5, { waterside: 'shoreIce' }],
  ]
  // 来客和景物分别计时。小龟能从午后晒到晚霞，鸭群和春燕交接时花瓣也继续漂。
  const highlights = [], visits = []
  for (const [start, end, { life, ...detail }] of scenes) {
    if (life) visits.push({ start, end: life === 'turtle' ? summer[4][1] : end, life })
    const previous = highlights.at(-1)
    if (detail.waterside && previous?.[1] === start && previous[2].waterside === detail.waterside &&
        !previous[2].skyEvent && !detail.skyEvent) {
      previous[1] = end
    } else highlights.push([start, end, detail])
  }
  // 晴夏等麻雀睡熟，秋天等鸭群入桥。浅滩这一趟在龟下水、秋渡开船前结束。
  const drySummer = !egretShower && summer[1] === 'clear'
  const dryAutumn = autumn === 'cloudy'
  const shallows = []
  if (drySummer) shallows.push({ start: 33.2, end: 36.4 })
  if (dryAutumn) shallows.push({ start: 55.6, end: 58.3 })
  // 从清晨四点起算。阵雨前留够收竿的时间，秋风很大的那天让石头空着。
  const family = riverFamily(round)
  const waitForStern = family?.child || family?.year === 20
  const fishing = [
    // 小猫走到石阶时晨雨已经停了。若等鱼期间还会下雨，就让它留在栈桥。
    { start: 1.65, end: waitForStern ? 19.25 : 18.15, dry: spring[0] !== 'rain' },
    { start: 1.6, end: isSevereWeather(summer[0]) ? 8.75 : 16.2, dry: !egretShower && summer[0] !== 'rain' },
    autumn === 'wind' ? null : { start: 2.35, end: 17.5, dry: autumn !== 'rain' },
    snowy ? null : { start: 3.4, end: 11.8 },
  ]
  return {
    fronts, highlights, fishing, snowy, moons: [previousMoon, springNight[1], summerNight[1], autumnNight, winterNight],
    plantSeed, crossings, visits, drySummer, dryAutumn, shallows,
  }
}
