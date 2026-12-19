import { homeEnvironment } from './home.js'
import { stormCalendar } from './stormStory.js'
import { growingYear, previewAtDay, previewSeconds, previewYear, seasonOrder, seasons } from './seasons.js'
import { previewFor } from './preview.js'
import { CAT_COAT_NAMES, catLifecycleAt, dockCats } from './cats.js'
import { nestAt } from './nest.js'
import { ferryYear, fishingAt, riverFamily } from './fishing.js'
import { chairVisit } from './rockingChair.js'
import { ferryAt, yearsAfloat } from './boatPass.js'
import { bridgeHistory, dockHistory, peachHistory, villageRefreshSummary } from './bankHistory.js'
import { peachStorm } from './peachStorm.js'
import { riverResident } from './riverLife.js'
import { inheritanceAt } from './inheritance.js'
import { weatherTypes } from './weather.js'
import { winterCover } from '../draw/foliage.js'
import { bridgeTraveler, teahouseSmokeStrength } from '../draw/villageLife.js'

export const TIMELINE_YEARS = 100
export const TIMELINE_SPAN = TIMELINE_YEARS * previewYear
export const TIMELINE_OFFSET = 4 * previewSeconds / 24
export const TIMELINE_SPEEDS = [1, 4, 12]

const seasonNames = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }

export function centuryOf(seconds) {
  return Math.max(0, Math.floor((seconds + TIMELINE_OFFSET) / TIMELINE_SPAN))
}

export function centuryBounds(century) {
  const min = century === 0 ? 0 : century * TIMELINE_SPAN - TIMELINE_OFFSET
  const max = (century + 1) * TIMELINE_SPAN - TIMELINE_OFFSET - 1
  return { min, max, startYear: century * TIMELINE_YEARS + 1, endYear: (century + 1) * TIMELINE_YEARS }
}

export function formatTimelineStamp(scene) {
  const year = (scene.yearIndex ?? 0) + 1
  const season = seasonNames[scene.season] ?? '春'
  const weather = weatherTypes[scene.weather]?.name ?? ''
  return `第 ${year} 年 · ${season}${weather ? ' · ' + weather : ''}`
}

function realBoatSecond(seed, fromYear, maxYear) {
  for (let yr = fromYear; yr <= maxYear; yr++) {
    if (!ferryYear(seed, yr)) continue
    const p = previewFor(seed, yr)
    const crossing = p.crossings[0]
    if (!crossing) continue
    const midClock = crossing.start + (crossing.end - crossing.start) * .35
    return { year: yr + 1, seconds: yr * previewYear + midClock * previewSeconds / 24 - TIMELINE_OFFSET }
  }
  return null
}

function realChairSecond(seed, yr) {
  const p = previewFor(seed, yr)
  const season = p.rest ?? 'summer'
  const idx = seasonOrder.indexOf(season)
  const hour = season === 'autumn' ? 13 : season === 'spring' ? 8.5 : 5.5
  return yr * previewYear + (idx * 24 + hour) * previewSeconds / 24 - TIMELINE_OFFSET
}

function stormInRange(seed, fromYear, toYear) {
  for (let yr = fromYear; yr <= toYear; yr++) {
    const day = peachStorm(seed, yr)
    if (day != null && growingYear(day) === yr) return day
  }
  return null
}

// 为指定百年卷动态算出该百年内真实存在的转折刻度（猫历、船夫交桨、第 60 年摇椅、桃树枯荣与风暴）。
export function chronicleMilestones(seed, century = 0) {
  const startYr = century * TIMELINE_YEARS
  const endYr = startYr + TIMELINE_YEARS - 1
  const list = []

  if (century === 0) {
    const cat = catLifecycleAt(seed, seasons.spring.start - 1, 0)
    const silverYr = growingYear(cat.silverLeavesDay + 20) + 1
    const soloYr = growingYear(cat.gingerLeavesDay + 20) + 1
    list.push(
      { year: 1, seconds: 2, label: '第 1 年 · 独猫初春' },
      { year: 1, seconds: Math.max(4, previewAtDay(cat.meetDay) + 2), label: '第 1 年 · 两猫相遇' },
      { year: 1, seconds: Math.max(60, previewAtDay(cat.birthDay) + 3), label: '第 1 年 · 添丁三口' },
      { year: 5, seconds: 4 * previewYear + 14, label: '第 5 年 · 回头鸭与童伴招手' },
      { year: silverYr, seconds: Math.max(0, previewAtDay(cat.silverLeavesDay + 30)), label: `第 ${silverYr} 年 · 灰猫远去` },
      { year: soloYr, seconds: Math.max(0, previewAtDay(cat.gingerLeavesDay + 30)), label: `第 ${soloYr} 年 · 白额独坐` },
      { year: 17, seconds: 16 * previewYear + 24, label: '第 17 年 · 空位四年与次代猫' },
      { year: 21, seconds: 20 * previewYear + 24, label: '第 21 年 · 旧篓归来与新藤椅' },
    )
  } else {
    const catGen = Math.ceil(startYr / 16)
    const catYr = catGen * 16
    if (catYr <= endYr) {
      list.push({ year: catYr + 1, seconds: catYr * previewYear + 12, label: `第 ${catYr + 1} 年 · 第 ${catGen + 1} 代新猫初来` })
    }
    const emptyYr = Math.ceil((startYr - 16) / 60) * 60 + 16
    if (emptyYr >= startYr && emptyYr <= endYr) {
      list.push({ year: emptyYr + 1, seconds: emptyYr * previewYear + 24, label: `第 ${emptyYr + 1} 年 · 空位四年` })
    }
    const returnYr = Math.ceil((startYr - 20) / 60) * 60 + 20
    if (returnYr >= startYr && returnYr <= endYr) {
      list.push({ year: returnYr + 1, seconds: returnYr * previewYear + 24, label: `第 ${returnYr + 1} 年 · 旧篓归来与新藤椅` })
    }
  }

  // 本百年内的船夫交桨后第一趟真实出船
  const offset = yearsAfloat(0, seed)
  const firstSwitch = Math.ceil((startYr + offset) / 40) * 40 - offset
  if (firstSwitch >= startYr && firstSwitch <= endYr) {
    const boat = realBoatSecond(seed, firstSwitch, Math.min(endYr, firstSwitch + 6))
    if (boat) list.push({ year: boat.year, seconds: boat.seconds, label: `第 ${boat.year} 年 · 新船夫接桨` })
  }

  // 本百年内的六十年柳下摇椅（按真实 rest 季定位，不再落空）
  const chairYr = Math.ceil((startYr - 59) / 60) * 60 + 59
  if (chairYr >= startYr && chairYr <= endYr) {
    list.push({ year: chairYr + 1, seconds: realChairSecond(seed, chairYr), label: `第 ${chairYr + 1} 年 · 柳下摇椅听竹蝉` })
  }

  // 本百年内的桃树枯荣新苗
  const peachCycle = peachHistory(seed, 0).cycle
  const peachGen = Math.max(1, Math.ceil(startYr / peachCycle))
  const saplingYr = peachGen * peachCycle + 1
  if (saplingYr >= startYr && saplingYr <= endYr) {
    list.push({ year: saplingYr + 1, seconds: saplingYr * previewYear + 12, label: `第 ${saplingYr + 1} 年 · 老桩抽出新桃苗` })
  }

  // 本百年内首次夏日折枝风暴
  const stormDay = stormInRange(seed, Math.max(16, startYr), endYr)
  if (stormDay != null) {
    const stormYear = growingYear(stormDay) + 1
    list.push({ year: stormYear, seconds: Math.max(0, previewAtDay(stormDay) - 12), label: `第 ${stormYear} 年 · 折枝风暴` })
  }

  return list.sort((a, b) => a.seconds - b.seconds)
}

// 读取同一时刻、同一座水乡里所有角色与背景的真实处境（在 prepareStormStory 之后采样）。
export function chronicleCast(scene) {
  const year = scene.yearIndex ?? 0
  const seed = scene.worldSeed ?? 0
  const worldDay = scene.worldDay ?? seasons.spring.start - 1
  const s = { ...scene, titleScreen: true }

  const cats = dockCats(s)
  const catsLiveHere = dockCats({ ...s, shelter: 0 }).length > 0
  const catIds = cats.map(c => c.id)
  const catLife = catLifecycleAt(seed, worldDay, year)
  const catGen = catLife.generation + 1
  const leadCoat = CAT_COAT_NAMES[catLife.coats.ginger] ?? '橘猫'
  const mateCoat = CAT_COAT_NAMES[catLife.coats.silver] ?? '灰猫'
  const snowyDock = (s.snowCover ?? winterCover(s)) > .18
  let catTag = snowyDock ? (catsLiveHere ? '雪地猫印' : '雪地雀印') : '空码头'
  let catLine = snowyDock
    ? (catsLiveHere
      ? '大雪盖住栈桥，木板上留着猫走过的梅花脚印与麻雀爪痕，天晴便会慢慢化去。'
      : '今年码头还没有新猫来住，积雪的木板上只有几枚麻雀找食留下的细碎爪印。')
    : '此刻码头空着，老木板留着旧爪痕，静静等下一回踏上栈桥的猫。'
  if (s.shelter >= 1) {
    catTag = '避雨中'
    catLine = catsLiveHere
      ? '风雨太大，码头的猫一家早已退回屋檐下躲着，等雨势缓了再走回来。'
      : '暴风雨打在空荡荡的木码头上，这一年暂时还没有猫搬来这里。'
  } else if (s.life === 'otter' && cats.length > 0) {
    catTag = '与水獭对望'
    catLine = `码头外的河面探出一只抱贝壳的水獭，栈桥上的${leadCoat}停下打盹，转头好奇盯了它好一会儿。`
  } else if (catIds.length === 1 && catIds[0] === 'ginger') {
    catTag = catGen > 1 ? `1 只 · ${leadCoat}` : '1 只 · 独坐'
    catLine = `第 ${catGen} 代${leadCoat}独自占着栈桥，无所事事地晒太阳、舔毛、看河面发呆。`
  } else if (catIds.length === 2 && catIds.includes('silver') && catIds.includes('ginger')) {
    if (catLife.born) {
      catTag = '2 只 · 留守'
      catLine = `长大的小猫正出门闲逛，${leadCoat}与${mateCoat}静静守在栈桥上等它回来。`
    } else {
      catTag = '2 只 · 相伴'
      catLine = `${mateCoat}也上了栈桥，与${leadCoat}相向而坐，在风声与水影里静静你侬我侬。`
    }
  } else if (catIds.length === 3) {
    catTag = catGen > 1 ? `第 ${catGen} 代一家` : '3 只 · 一家'
    catLine = `第 ${catGen} 代一家三口挤在栈桥上，两只大猫守在两侧，中间的小猫一天天长圆。`
  } else if (catIds.length === 2 && catIds.includes('blaze')) {
    if (catLife.silverGone) {
      catTag = '2 只 · 相守'
      catLine = `${mateCoat}已经离开，步子变慢的老${leadCoat}仍和早已长大的孩子守在同一块木板上。`
    } else {
      catTag = '2 只 · 等伴归'
      catLine = `${mateCoat}晚年时常出去走走，老${leadCoat}和长大的孩子守着栈桥，过些日子它还会回来。`
    }
  } else if (catIds.length === 1 && catIds[0] === 'blaze') {
    catTag = '1 只 · 独守'
    catLine = '两只老猫相继离开，长圆的独苗胖猫独自坐在码头上无所事事地打盹，像极了最初那年春天。'
  }

  const duckGen = Math.floor(year / 6) + 1
  const duckYear = year % 6
  const duckHere = s.life === 'ducks'
  const duckLine = duckYear === 0
    ? `第 ${duckGen} 代白鸭妈妈正领着两只小鸭学游水，不时回头等队尾的栗顶。`
    : duckYear === 2
      ? '当年紧跟妈妈的黄绒小鸭已经长大，这个夏天轮到它带着两只新幼鸭游过石桥。'
      : duckYear >= 4
        ? '白鸭妈妈老了、渐渐落到队尾，这回换成长大的栗顶放慢脚步回头等妈妈。'
        : `第 ${duckGen} 代鸭一家在河湾里各自长大，羽毛渐丰，水路也熟了。`

  const family = riverFamily(year)
  const fish = s.fishing ?? fishingAt(s)
  const chair = s.chairVisit ?? chairVisit(s)
  const owner = inheritanceAt(worldDay)
  const bankHere = Boolean(fish || chair)
  const secondCycle = owner.generation >= 1
  let bankTag = `第 ${owner.generation + 1} 代`
  let bankLine
  if (owner.handover) {
    bankTag = '冬末传竿'
    bankLine = '一甲子将尽，老人在岁末把竹知了交到系红绳的小手（回到首页可看到两代人同握竹竿）。'
  } else if (!family) {
    bankTag = '空椅随风'
    bankLine = '老爷爷不在后的四年里，右岸平石一直空着；起风时左岸无人的空摇椅会轻轻晃两下，慢慢停稳。'
  } else if (family.year === 59) {
    bankTag = '摇椅听蝉'
    bankLine = chair
      ? '当年陪钓的孩子早已满头白发，正坐在左岸柳下摇椅里，看新一代红衣孩子举起竹知了。'
      : '一甲子将满，当年石阶旁的孩子如今已白发，常在左岸柳荫里摇椅打盹。'
  } else if (family.child) {
    bankTag = '老少同游'
    bankLine = fish
      ? `${secondCycle ? '当年接过竹竿的孩子已成白发老人，如今' : '老爷爷'}在右岸看漂，身旁的红绳孩子悄悄记住了旧竹篓的模样。`
      : `这一年，${secondCycle ? '新一代白发老人' : '老爷爷'}常带着孩子去右岸看漂，也在左岸柳下摇椅打盹。`
  } else if (!family.elder) {
    bankTag = family.year >= 49 ? '晚年摇椅' : family.year < 26 ? '故人归来 · 新藤' : '故人归来'
    bankLine = chair
      ? '当年在石阶旁看漂的孩子也老了，如今坐上了左岸柳下包浆温润的同一把摇椅。'
      : family.year < 26
        ? '当年的孩子长大后提着旧竹篓坐回平石，左岸那把老木摇椅也换上了浅色新藤条。'
        : '当年的孩子长大后，提着那只旧竹篓重新坐回了右岸平石。'
  } else {
    bankTag = secondCycle ? '白发新一代' : '老爷爷'
    bankLine = chair
      ? `${secondCycle ? '六十年前那个孩子如今已白发，' : '老爷爷'}在左岸柳荫里摇着椅子打盹，风吹过柳条，蝉声还在耳边。`
      : `${secondCycle ? '六十年前那个孩子如今已成白发老人，' : '老爷爷'}提着旧竹篓来去，右岸平石与左岸摇椅记着他半辈子的晴雨。`
  }

  const nest = s.nest ?? nestAt(s)
  const layerCount = nest?.layers?.length ?? 1
  const nestTag = nest?.single ? '孤燕独守' : `${layerCount} 层泥痕`
  const nestLine = nest?.single
    ? `换代前的一年，左岸屋檐下只剩一只老燕独自飞回，守着 ${layerCount} 层旧泥修补巢口。`
    : `左岸屋檐下的旧巢已叠了 ${layerCount} 圈深浅不一的泥痕，成对春燕年年回来添泥育雏。`

  const ferry = ferryAt(s)
  const afloat = yearsAfloat(year, seed)
  const boatGen = Math.floor(afloat / 40) + 1
  const patchAge = (year + 2) % 7
  const boatHere = Boolean(s.boat)
  const coatName = ferry?.successor ? '青绿衣' : '靛蓝衣'
  const elderBoat = (ferry?.grey ?? 0) > .55
  const boatLine = boatHere
    ? `穿${coatName}的第 ${boatGen} 代${elderBoat ? '老' : ''}船夫正戴着斗笠摇橹经过河心，船身补了 ${patchAge} 年的木板已渐渐被河水浸深。`
    : `穿${coatName}的第 ${boatGen} 代${elderBoat ? '白发' : ''}船夫常在远侧水道往返，每七年补一块新板，四十年换一双手掌桨。`

  const turtle = riverResident({ ...s, life: 'turtle' })
  const turtleAge = Math.floor(turtle?.age ?? 0)
  const turtleLine = s.life === 'turtle'
    ? `这只 ${turtleAge} 岁的石龟正借着暖光爬上浅滩晒背，它活得比岸上的猫与人都久，背甲纹路逐年加深。`
    : `河湾深处住着一只 ${turtleAge} 岁的石龟，平时藏在水下，只在退水暖日露面晒背。`

  const koi = riverResident({ ...s, life: 'koi' })
  const koiAge = Math.floor(koi?.age ?? 0)
  const koiLine = s.life === 'koi'
    ? `这条 ${koiAge} 岁的红白锦鲤正跃出木桩与荷叶间的水道，身上的缺口红斑陪它走过了许多年。`
    : `木桩与荷丛间游着一条 ${koiAge} 岁的锦鲤，三十二年一轮，静静陪过码头上两代猫。`

  const egret = riverResident({ ...s, life: 'egret' })
  const egretAge = Math.floor(egret?.age ?? 0)
  const egretHere = s.life === 'egret' || s.shallowEgret != null
  const egretLine = egretHere
    ? `这只 ${egretAge} 岁的白鹭正立在浅水边凝神等鱼，年轻时常扑空，如今出喙越来越稳。`
    : `河湾里的白鹭如今 ${egretAge} 岁，十六年换一代，退水时会走近晒背石旁等小橙鱼。`

  const peach = peachHistory(seed, year, worldDay)
  const peachTag = peach.stump > .2 || peach.prop > .2
    ? `第 ${peach.generation + 1} 株 · 新苗`
    : peach.senile > .45
      ? '老树苍疏'
      : peach.sprouting ? '断口抽芽' : peach.scar > .08 ? '留疤愈合' : `第 ${peach.generation + 1} 株 · ${peach.localAge + 1} 年`
  const peachLine = peach.stump > .2 || peach.prop > .2
    ? `上一代老桃树枯去后留下一截苍老旧桩，旁边已靠木棍扶起第 ${peach.generation + 1} 株新桃苗，正一点点长出花枝。`
    : peach.senile > .45
      ? `这株桃树已长到第 ${peach.localAge + 1} 年，树皮苍灰、花势渐疏，正慢慢把岸边留给下一株新苗。`
      : peach.stormDay != null && worldDay >= peach.stormDay
        ? '那场夏日强风刚吹折了一根低枝，树身留下浅色新疤，折枝落进水里成了别人的故事。'
        : peach.sprouting
          ? '去年折断的枝口今年抽出了两片嫩绿新芽，其余花枝照常在春风里落瓣入水。'
          : peach.scar > .08
            ? '树干越长越粗，当年风暴留下的断口正在一年年慢慢长合。'
            : `右岸这第 ${peach.generation + 1} 株桃树已长了 ${peach.localAge + 1} 年，春落花瓣、夏遮浓荫、冬枝挂雪。`

  const dock = dockHistory(seed, year, worldDay)
  const freshPlanks = dock.planks.filter(p => p.fresh > .35).length
  const mossyPlanks = dock.planks.filter(p => p.moss > .25).length
  const dockTag = freshPlanks ? `新换 ${freshPlanks} 板` : dock.ropeFresh > .45 ? '新缠麻绳' : mossyPlanks ? '老木生苔' : '岁月木板'
  const dockLine = freshPlanks
    ? `栈桥刚分批换上 ${freshPlanks} 块色泽温暖的新木板，与旁边发灰生苔的老板交错并存，还会一同慢慢变旧。`
    : dock.ropeFresh > .45
      ? '木桩上刚重新缠紧了两匝金黄新麻绳，十块老木板在河风与爪痕里沉静发灰。'
      : mossyPlanks
        ? `十块码头木板经十余年日晒雨淋已发灰变旧，${mossyPlanks} 块板缘爬上了淡绿青苔，等着下一轮换新。`
        : '十块木板与三根木桩在河汽与日照里慢慢变老，每隔十几年换几块新板，周而复始。'

  const stones = bridgeHistory(seed, year)
  const freshCount = stones.filter(st => st.fresh > .25).length
  const mossLevel = Math.round(stones.reduce((sum, st) => sum + st.moss, 0) / stones.length * 100)
  const houses = villageRefreshSummary(seed, year)
  const passer = bridgeTraveler(s)
  const smoke = teahouseSmokeStrength(s) > .25
  const passerDesc = passer?.kind === 'umbrella' ? '有人撑着油纸伞缓缓走过石拱桥，伞影也落进河里。'
    : passer?.kind === 'lantern' ? '夜色里有人提着一盏暖黄小灯笼过桥，灯影在水面上轻轻摇晃。'
      : passer?.kind === 'pair' ? '一对大人牵着小孩慢慢走过石桥，成了桥下渡船与河岸的风景。'
        : passer?.kind === 'porter' ? '挑担的过客踩着石阶缓缓过桥，担子随步子微微起伏。'
          : passer ? '一位独行的过客慢慢走过石桥，在桥头停了一瞬又走远。' : null
  const bridgeTag = passer ? '桥上有客' : houses.fresh ? '白墙新刷' : smoke ? '茶铺炊烟' : freshCount ? `新补 ${freshCount} 石` : `青苔 ${mossLevel}%`
  const bridgeLine = passerDesc
    ? passerDesc + (smoke ? '岸边茶铺屋脊正飘起淡淡炊烟。' : '')
    : houses.fresh
      ? `两岸有 ${houses.fresh} 户民居刚重新粉刷过雪白墙面，与旁边经年斑驳洇渍的老墙错落相邻，石桥青苔已达 ${mossLevel}%。`
      : smoke
        ? `岸边茶铺升起一缕随风斜飘的炊烟，老墙根覆着梅雨水渍，石桥桥脚留着 ${mossLevel}% 青苔与四季石缝细草。`
        : freshCount
          ? `石拱桥桥脚有 ${freshCount} 处刚换过浅色新石料，两岸白墙在泛黄与翻新间轮回，默默看着百年船来船往。`
          : `无人细看时，石桥桥脚的青苔已爬到 ${mossLevel}%，两岸白墙在梅雨里渐生斑驳，见证了桥下众生的循环往复。`

  const guestHere = ['otter', 'magpie', 'kingfisher', 'frog'].includes(s.life)
  const guestTag = s.life === 'otter' ? '水獭抱贝'
    : s.life === 'magpie' ? '喜鹊衔果'
      : s.life === 'kingfisher' ? '翠鸟扎水'
        : s.life === 'frog' ? '荷叶青蛙' : '偶逢来客'
  const guestLine = s.life === 'otter'
    ? '水獭从码头外探出圆脑袋抱起贝壳，朝栈桥望了一眼，又把宝贝抱回水底。'
    : s.life === 'magpie'
      ? '喜鹊掠过左岸柳梢兜了半圈，嘴里的红果偶有滑落水面，漾开一圈亮涟漪。'
      : s.life === 'kingfisher'
        ? '蓝背橙腹的翠鸟悬停在河心盯紧水面，忽然扎下去带起几颗晶亮水珠。'
        : s.life === 'frog'
          ? '荷叶上的小青蛙鼓着腮帮伏在叶心，来年或许会换一片新叶子落脚。'
          : '水獭、喜鹊、翠鸟与荷叶青蛙各自按自己的节气来去，虽只是过客，也各有自己的晴雨。'

  return [
    { id: 'cats', label: '码头猫', present: cats.length > 0, tag: catTag, line: catLine },
    { id: 'ducks', label: '鸭一家', present: duckHere, tag: `第 ${duckGen} 代`, line: duckLine },
    { id: 'bank', label: '右岸一家', present: bankHere, tag: bankTag, line: bankLine },
    { id: 'nest', label: '旧燕巢', present: true, tag: nestTag, line: nestLine },
    { id: 'boat', label: '乌篷船', present: boatHere, tag: `第 ${boatGen} 代`, line: boatLine },
    { id: 'guests', label: '水獭喜鹊', present: guestHere, tag: guestTag, line: guestLine },
    { id: 'turtle', label: '石龟', present: s.life === 'turtle', tag: `${turtleAge} 岁`, line: turtleLine },
    { id: 'koi', label: '锦鲤', present: s.life === 'koi', tag: `${koiAge} 岁`, line: koiLine },
    { id: 'egret', label: '白鹭', present: egretHere, tag: `${egretAge} 岁`, line: egretLine },
    { id: 'peach', label: '桃树', present: true, tag: peachTag, line: peachLine },
    { id: 'dock', label: '木码头', present: true, tag: dockTag, line: dockLine },
    { id: 'bridge', label: '石桥白墙', present: Boolean(passer || smoke || houses.fresh), tag: bridgeTag, line: bridgeLine },
  ]
}

// 单一时间主线时钟：与绘制时钟 t 同步变速与暂停，支持原地 seek 而不重建画布。
export function createChronicleClock(seed, anchorSeconds, startTime) {
  let baseTime = startTime
  let baseSeconds = Math.max(-TIMELINE_OFFSET, anchorSeconds)

  return {
    at(t) {
      const sec = Math.max(-TIMELINE_OFFSET, baseSeconds + (t - baseTime))
      const frame = homeEnvironment(sec, seed)
      frame.previewDay = frame.worldDay
      frame.worldDay = stormCalendar(frame.previewDay, seed)
      frame.timelineSeconds = sec
      return frame
    },
    seek(targetSeconds, t) {
      baseSeconds = Math.max(-TIMELINE_OFFSET, targetSeconds)
      baseTime = t
    },
    stop() {},
    resume() { return false },
  }
}
