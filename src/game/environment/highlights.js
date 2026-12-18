import { homeEnvironment } from './home.js'
import { stormCalendar } from './stormStory.js'

// 精选已实装的跨年多角色分镜，每段 16～22 秒，供纯风景「往事」高光连播与直达。
// 仅用于独立观赏，不读写用户的 zzl_world 年历存档。
export const STORY_HIGHLIGHTS = [
  {
    id: 'cat-alone',
    title: '初春独坐 · 一只小橘猫',
    year: '第 1 年 · 初春',
    note: '最初码头上只有一只小橘猫，在春光里无所事事地晒太阳、伸懒腰',
    seed: 0,
    start: 0,
    duration: 16,
  },
  {
    id: 'cats-couple',
    title: '仲春相遇 · 两只猫相伴',
    year: '第 1 年 · 仲春',
    note: '灰猫走上栈桥，两只猫相向而坐，在春风与暮色里你侬我侬',
    seed: 0,
    start: 21,
    duration: 16,
  },
  {
    id: 'cats-family',
    title: '初夏添丁 · 一家三口',
    year: '第 1 年 · 初夏',
    note: '白额小猫晃晃悠悠走出来，两只大猫一左一右守在身旁',
    seed: 0,
    start: 70,
    duration: 16,
  },
  {
    id: 'turtle-sparrow',
    title: '麻雀搭小龟',
    year: '第 1 年 · 夏',
    note: '晴夏退水露出晒背石，麻雀落在龟背上打盹',
    seed: 1,
    start: 90,
    duration: 22,
  },
  {
    id: 'egret-shower',
    title: '幼鹭接水珠',
    year: '第 1 年 · 夏',
    note: '雨后浅滩，幼鹭跟着成鸟学捕鱼、仰头接叶尖水珠',
    seed: 8,
    start: 78,
    duration: 16,
  },
  {
    id: 'autumn-shallow',
    title: '雁阵与浅滩白鹭',
    year: '第 1 年 · 秋',
    note: '秋日退水芦苇摇曳，雁阵南飞，白鹭在石边等小橙鱼',
    seed: 8,
    start: 156,
    duration: 18,
  },
  {
    id: 'two-greetings',
    title: '童伴垂钓 · 船夫两招手',
    year: '第 5 年 · 春',
    note: '孩子陪老爷爷在右岸钓鱼，乌篷船经过收桨并回身再招手',
    seed: 0,
    start: 1222,
    duration: 20,
  },
  {
    id: 'silver-gone',
    title: '灰猫远去 · 老橘与白额',
    year: '第 11 年 · 秋',
    note: '不知过了多少年，灰猫先离开了，只剩步子变慢的老橘猫陪着长圆的白额',
    seed: 0,
    start: 3148,
    duration: 16,
  },
  {
    id: 'koi-wash',
    title: '白额胖猫 · 锦鲤洗脸',
    year: '第 14 年 · 春',
    note: '两只老猫相继离开后，白额独坐码头，锦鲤跃水溅珠，胖猫举湿爪抹脸',
    seed: 0,
    start: 3928,
    duration: 18,
  },
  {
    id: 'cat-alone-again',
    title: '又剩一只猫 · 晴夏打盹',
    year: '第 15 年 · 夏',
    note: '最后码头上又只剩这一只猫，无所事事地晒着太阳打盹，像极了第一年春天',
    seed: 0,
    start: 4274,
    duration: 16,
  },
  {
    id: 'peach-storm',
    title: '夏日风暴 · 衔猫折枝',
    year: '第 19 年 · 夏',
    note: '暴风雨抵岸前灰猫叼走幼猫、橘猫断后，强风吹折右岸桃枝',
    seed: 4,
    start: 5484,
    duration: 18,
  },
  {
    id: 'nest-repair',
    title: '雨后清晨 · 拾枝补巢',
    year: '第 19 年 · 夏',
    note: '船夫上岸拾桃枝插作木叉，春燕贴水衔走鸭羽修补泥巢',
    seed: 4,
    start: 5520,
    duration: 18,
  },
  {
    id: 'basket-return',
    title: '旧竹篓归来 · 重逢招手',
    year: '第 21 年 · 春',
    note: '空置四年的钓位迎来提旧竹篓的年轻人，船夫认出故人再招手',
    seed: 0,
    start: 6025,
    duration: 20,
  },
  {
    id: 'rocking-chair',
    title: '柳下摇椅 · 六十年后',
    year: '第 60 年 · 夏',
    note: '当年陪钓的孩子坐上左岸柳下摇椅，水乡流转一甲子',
    seed: 0,
    start: 17775,
    duration: 18,
  },
]

export function createHighlightClock(index, startTime, onAdvance) {
  const chapter = STORY_HIGHLIGHTS[index] ?? STORY_HIGHLIGHTS[0]
  let advanced = false
  return {
    at(t) {
      const elapsed = Math.max(0, t - startTime)
      if (!advanced && elapsed >= chapter.duration) {
        advanced = true
        onAdvance?.((index + 1) % STORY_HIGHLIGHTS.length)
      }
      const frame = homeEnvironment(chapter.start + Math.min(elapsed, chapter.duration), chapter.seed)
      frame.previewDay = frame.worldDay
      frame.worldDay = stormCalendar(frame.previewDay, chapter.seed)
      return frame
    },
    stop() {},
    resume() { return false },
  }
}
