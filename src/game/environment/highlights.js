import { homeEnvironment } from './home.js'
import { stormCalendar } from './stormStory.js'

export const STORY_ARCS = [
  { id: 'all', label: '全部' },
  { id: 'cats', label: '猫一家' },
  { id: 'ducks', label: '鸭一家' },
  { id: 'bank', label: '右岸' },
  { id: 'storm', label: '风暴' },
  { id: 'river', label: '众生' },
]

// 精选已实装的跨年多角色分镜，按角色线分组，供纯风景「往事」按线连播与直达。
// 仅用于独立观赏，不读写用户的 zzl_world 年历存档。
export const STORY_HIGHLIGHTS = [
  // 码头猫一家（16 年完整轮回）
  {
    id: 'cat-alone',
    arc: 'cats',
    title: '初春独坐 · 一只小橘猫',
    year: '第 1 年 · 初春',
    note: '最初码头上只有一只小橘猫，在春光里无所事事地晒太阳、伸懒腰',
    seed: 0,
    start: 0,
    duration: 16,
  },
  {
    id: 'cats-couple',
    arc: 'cats',
    title: '仲春相遇 · 两只猫相伴',
    year: '第 1 年 · 仲春',
    note: '灰猫走上栈桥，两只猫相向而坐，在春风与暮色里你侬我侬',
    seed: 0,
    start: 21,
    duration: 16,
  },
  {
    id: 'cats-family',
    arc: 'cats',
    title: '初夏添丁 · 一家三口',
    year: '第 1 年 · 初夏',
    note: '白额小猫晃晃悠悠走出来，两只大猫一左一右守在身旁',
    seed: 0,
    start: 70,
    duration: 16,
  },
  {
    id: 'silver-gone',
    arc: 'cats',
    title: '灰猫远去 · 老橘与白额',
    year: '第 11 年 · 秋',
    note: '不知过了多少年，灰猫先离开了，只剩步子变慢的老橘猫陪着长圆的白额',
    seed: 0,
    start: 3148,
    duration: 16,
  },
  {
    id: 'koi-wash',
    arc: 'cats',
    title: '白额胖猫 · 锦鲤洗脸',
    year: '第 14 年 · 春',
    note: '两只老猫相继离开后，白额独坐码头，锦鲤跃水溅珠，胖猫举湿爪抹脸',
    seed: 0,
    start: 3928,
    duration: 18,
  },
  {
    id: 'cat-alone-again',
    arc: 'cats',
    title: '又剩一只猫 · 晴夏打盹',
    year: '第 15 年 · 夏',
    note: '最后码头上又只剩这一只猫，无所事事地晒着太阳打盹，像极了第一年春天',
    seed: 0,
    start: 4274,
    duration: 16,
  },

  // 河湾鸭一家（6 年成长反转）
  {
    id: 'duck-lead',
    arc: 'ducks',
    title: '初春游湾 · 妈妈等栗顶',
    year: '第 1 年 · 春',
    note: '白鸭妈妈领着两只小鸭游过石桥，不时回头等一等队尾的栗顶小鸭',
    seed: 0,
    start: 8,
    duration: 16,
  },
  {
    id: 'duck-next-gen',
    arc: 'ducks',
    title: '盛夏新雏 · 黄绒带两只小鸭',
    year: '第 3 年 · 夏',
    note: '当年紧跟妈妈的黄绒小鸭长大了，这个夏天自己带着两只新幼鸭下水',
    seed: 0,
    start: 670,
    duration: 18,
  },
  {
    id: 'duck-wait-mom',
    arc: 'ducks',
    title: '五年回头 · 栗顶等老妈妈',
    year: '第 5 年 · 春',
    note: '五年过去，白鸭妈妈游到了队尾，这回轮到长大的栗顶回头等妈妈',
    seed: 0,
    start: 1208,
    duration: 16,
  },

  // 右岸六十年（钓客、渡船与摇椅）
  {
    id: 'two-greetings',
    arc: 'bank',
    title: '童伴垂钓 · 船夫两招手',
    year: '第 5 年 · 春',
    note: '孩子陪老爷爷在右岸钓鱼，乌篷船经过收桨并回身再招手',
    seed: 0,
    start: 1222,
    duration: 20,
  },
  {
    id: 'empty-bank',
    arc: 'bank',
    title: '石阶空置 · 无声春渡',
    year: '第 17 年 · 春',
    note: '老爷爷不在后的四年里，右岸平石一直空着，乌篷船静静划过河湾',
    seed: 0,
    start: 4822,
    duration: 18,
  },
  {
    id: 'basket-return',
    arc: 'bank',
    title: '旧竹篓归来 · 重逢招手',
    year: '第 21 年 · 春',
    note: '空置四年的钓位迎来提旧竹篓的年轻人，船夫认出故人再招手',
    seed: 0,
    start: 6025,
    duration: 20,
  },
  {
    id: 'rocking-chair',
    arc: 'bank',
    title: '柳下摇椅 · 六十年后',
    year: '第 60 年 · 夏',
    note: '当年陪钓的孩子坐上左岸柳下摇椅，水乡流转一甲子',
    seed: 0,
    start: 17775,
    duration: 18,
  },

  // 那年夏日风暴（跨角色因果链）
  {
    id: 'peach-storm',
    arc: 'storm',
    title: '夏日风暴 · 衔猫折枝',
    year: '第 19 年 · 夏',
    note: '暴风雨抵岸前灰猫叼走幼猫、橘猫断后，强风吹折右岸桃枝',
    seed: 4,
    start: 5484,
    duration: 18,
  },
  {
    id: 'nest-repair',
    arc: 'storm',
    title: '雨后清晨 · 拾枝补巢',
    year: '第 19 年 · 夏',
    note: '船夫上岸拾桃枝插作木叉，春燕贴水衔走鸭羽修补泥巢',
    seed: 4,
    start: 5520,
    duration: 18,
  },

  // 水乡众生相（浅滩、石龟、白鹭与旧燕巢）
  {
    id: 'turtle-sparrow',
    arc: 'river',
    title: '晒背石 · 麻雀搭小龟',
    year: '第 1 年 · 夏',
    note: '晴夏退水露出晒背石，六十六年寿命的石龟爬上石头，麻雀在龟背打盹',
    seed: 1,
    start: 90,
    duration: 22,
  },
  {
    id: 'egret-shower',
    arc: 'river',
    title: '雨后浅滩 · 幼鹭接水珠',
    year: '第 1 年 · 夏',
    note: '雨后浅滩，幼鹭跟着成鸟学捕鱼、仰头接叶尖滚落的水珠',
    seed: 8,
    start: 78,
    duration: 16,
  },
  {
    id: 'autumn-shallow',
    arc: 'river',
    title: '秋日退水 · 雁阵与白鹭',
    year: '第 1 年 · 秋',
    note: '秋日退水芦苇摇曳，雁阵南飞，白鹭在浅石边等候小橙鱼',
    seed: 8,
    start: 156,
    duration: 18,
  },
  {
    id: 'single-swallow',
    arc: 'river',
    title: '屋檐旧巢 · 孤燕独守',
    year: '第 3 年 · 春',
    note: '换代前的一年，左岸屋檐下只剩一只老燕独自回来守着三层泥痕的旧巢',
    seed: 0,
    start: 608,
    duration: 16,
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
