import { seedFor } from './random.js'
import { previewClock, previewYear } from './seasons.js'
import { previewGuests } from './previewGuests.js'
import { previewOutings, riverFamily } from './fishing.js'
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
    ['rain', 'clear', { skyEvent: 'rainbow', waterside: 'eaveDrips' }],
    ['fog', 'clear', { skyEvent: 'goldenMist' }],
    ['rain', 'cloudy', { skyEvent: 'cloudRays', waterside: 'eaveDrips' }],
    ['cloudy', 'clear', { skyEvent: 'sunbeams' }],
  ],
  spring: [
    ['rain', { waterside: 'petalEddy' }, { waterside: 'eaveDrips' }],
    ['cloudy', { waterside: 'willowFluff' }, { skyEvent: 'fieryClouds' }],
    ['clear', { waterside: 'willowFluff' }, {}],
  ],
  springNight: [
    ['cloudy', 'waningGibbous', 'moonHalo'],
    ['clear', 'half', 'meteor'],
    ['cloudy', 'full', 'moonHalo'],
  ],
  summer: [
    ['storm', 'thunderstorm', 'rain', distantStorm],
    ['hail', 'storm', 'rain', distantStorm],
    ['rain', 'rain', 'cloudy', [34, 37.5, { waterside: 'lotusDrops' }]],
    ['cloudy', 'clear', 'clear', [36.5, 39.5, { skyEvent: 'fieryClouds' }]],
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

// 每代第一年看栗顶从落队到领游，第三年看黄绒带幼鸭，第四年看换位。
// 第五年春天栗顶回头等妈妈，有夏渡时再让船夫等一回。第二、六年留给别的来客。
function duckSeasons(round, summerFerry) {
  switch (round % 6) {
    case 0: return ['spring', 'summer', 'autumn']
    case 2: return ['summer']
    case 3: return ['spring', 'summer']
    case 4: return summerFerry ? ['spring', 'summer'] : ['spring']
    default: return []
  }
}

export function previewFor(seed, round) {
  const code = previewCode(seed, round)
  const weather = select(code)
  const {
    morning, spring, springNight, summer, summerNight, autumn, autumnNight, winter, winterNight,
    water: [calm, rough],
  } = weather
  const previous = select(previewCode(seed, round - 1))
  const next = select(previewCode(seed, round + 1))
  const previousMoon = !seed && !round ? winterNight : previous.winterNight
  const guests = previewGuests(seed, round, previous, weather, next)
  const { egretShower, drySummer, dryAutumn, shallows, noon } = guests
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
  const family = riverFamily(round)
  // 隔年行船。钓位空着的四年里有两次无声的春渡，直到提着旧竹篓的孩子回来。
  const springPass = { start: 11.25, end: 16.55 }
  const summerPass = duckPassage(25, 32.5)
  const autumnPass = { start: 58.3, end: 63.7 }
  const sailing = round % 2 === 0
  const summerFerry = sailing && family && noon !== 'egret' && plantSeed % 2 === 0
  const crossings = []
  if (sailing && (!round || !family || family.year === 4 || family.year === 20)) crossings.push(springPass)
  if (summerFerry) crossings.push(summerPass)
  if (family?.year === 4) crossings.push(autumnPass)
  if (sailing && !crossings.length) crossings.push(plantSeed % 4 < 2 ? springPass : autumnPass)
  const ducks = duckSeasons(round, summerFerry)
  const [from, to, summerScene] = summer[3]
  const scenes = [
    [3, 5.8, { ...morning[2], life: guests.early }],
    [5.8, 11.2, { waterside: 'petalEddy', life: ducks.includes('spring') && 'ducks' }],
    [11.2, 14, { ...spring[1], life: guests.afternoon }],
    [14, 17.6, { ...spring[2], life: guests.dusk }],
    [18, 20.5, { skyEvent: springNight[2] }],
    [25, summerPass.duckEnd, { waterside: 'lotusDrops', life: ducks.includes('summer') && 'ducks' }],
    [summerPass.duckEnd, 33, { skyEvent: 'heatHaze', life: noon, egretShower }],
    [from, to, { ...summerScene, life: guests.frog && summer[0] === 'rain' && 'frog' }],
    summer[2] === 'rain' ? [40, 43, { waterside: 'lotusDrops', life: guests.frog && 'frog' }]
      : [40, 42, { life: guests.bat && 'bat' }],
    [43, 46, { skyEvent: summerNight[2] }],
    [48, 49.7, { skyEvent: 'steamFog' }],
    [49.7, 55.6, { life: ducks.includes('autumn') && 'ducks' }],
    [55.6, 59.7, { waterside: 'reedTufts', life: guests.geese && 'geese', changeLead: autumn === 'wind' }],
    [60.3, 63.5, { skyEvent: 'fieryClouds' }],
    [74, 76.5, { waterside: snowy ? 'sunlitSnow' : null, life: guests.sparrow && 'sparrow' }],
    [77, 79, { waterside: snowy ? 'icicles' : 'shoreIce' }],
    [80, 86, { waterside: winter[3] }],
    [89, 93.5, { waterside: 'shoreIce' }],
  ]
  // 来客和景物分别计时。小龟能从午后晒到晚霞，鸭群和春燕交接时花瓣也继续漂。
  const highlights = [], visits = []
  for (const [start, end, { life, ...detail }] of scenes) {
    if (life) visits.push({ start, end: life === 'turtle' ? to : end, life })
    const previous = highlights.at(-1)
    if (detail.waterside && previous?.[1] === start && previous[2].waterside === detail.waterside &&
        !previous[2].skyEvent && !detail.skyEvent) {
      previous[1] = end
    } else highlights.push([start, end, detail])
  }
  // 从清晨四点起算。阵雨前留够收竿的时间，秋风很大的那天让石头空着。
  const waitForStern = family?.child || family?.year === 20
  const windows = [
    // 小猫走到石阶时晨雨已经停了。若等鱼期间还会下雨，就让它留在栈桥。
    { start: 1.65, end: waitForStern ? 19.25 : 18.15, dry: spring[0] !== 'rain' },
    { start: 1.6, end: isSevereWeather(summer[0]) ? 8.75 : 16.2, dry: !egretShower && summer[0] !== 'rain' },
    autumn === 'wind' ? null : { start: 2.35, end: 17.5, dry: autumn !== 'rain' },
    snowy ? null : { start: 3.4, end: 11.8 },
  ]
  return {
    ...previewOutings(seed, round, windows, crossings),
    fronts, highlights, snowy, moons: [previousMoon, springNight[1], summerNight[1], autumnNight, winterNight],
    plantSeed, crossings, visits, drySummer, dryAutumn, shallows,
  }
}
