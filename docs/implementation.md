# 竹知了的技术实现

[返回项目首页与玩法说明](../README.md)

画圈时，同一个手势会影响两件事。游戏用转速判断光点有没有落在绿区，用竹蝉相对竿梢的实际转角决定什么时候发出一声“哇”。松手后，竹蝉还能凭惯性荡过一段弧线。理解这两套量的区别，就能分别调整得分难度和甩动手感。

## 一次画圈如何变成一帧画面

```mermaid
flowchart TD
    input["鼠标或触屏采样"] --> queue["按时间戳进入手势队列"]
    queue --> tick["固定步长更新，每秒 60 步"]
    tick --> speed["更新转速和断线风险"]
    speed --> rules["计分、事件和模式结算"]
    rules --> swing["更新竿梢、竹蝉姿态和绳结"]
    swing --> voice["实际转角和拉力 → 蝉鸣"]
    swing --> frame["前景画布 → 竹竿、绳子、竹蝉和速度弧线"]
    rules --> ui["React → 分数、按钮和结算界面"]
    rules --> landscape["开局场景与阵风 → 水乡背景，目标每秒 24 帧"]
```

[Game.jsx](../src/components/Game.jsx) 用 `useRef` 持有对局状态 `S`。每次浏览器请求绘制时，[游戏时钟](../src/game/clock.js) 先根据已过时间决定要推进多少步，再由 [stepGame](../src/game/simulation.js) 执行。一次回调最多补 6 步，超出部分对应的旧手势会被丢弃，避免页面卡顿后突然加速。

前景在模拟推进后绘制一次。分数、练习步骤和接蝉时机等发生变化时，React 更新对应界面。切到后台或窗口失去焦点会暂停对局，恢复时重新建立时钟。

### 菜单与对局弹窗

[首页菜单](../src/components/ModeSelect.jsx)和[对局菜单](../src/components/RoundMenu.jsx)共用 [TagMenu](../src/components/TagMenu.jsx) 的三横线按钮、原生 `<dialog>` 和串珠挂签。首页打开「我的图鉴」或「玩法说明」时，挂签会随菜单一起卸载。关掉图鉴或说明后，焦点回到首页右上角的菜单入口。

对局进入 `menu` 状态时保留画面和计时读数，停止模拟、背景动画和音效，并释放手势。收起菜单时按当前时间重建时钟，菜单停留时间不会计入本局。点「暂停」或「退出」可直接切到暂停或确认界面，闲甩退出时直接回到首页。首页和对局共用[全屏切换](../src/components/useFullscreenMenu.js)。首页对整个页面请求全屏，进入对局时保留。对局内开启全屏则只作用于对局容器。切换失败时菜单保持打开并显示提示。

对局中的开局、暂停、退出确认、练习完成和结算都由 [Game.jsx](../src/components/Game.jsx) 的 `phase` 决定。[Panel](../src/components/Silk.jsx) 提供标题、插画和挂绳，具体内容由各弹窗传入。以经典开局为例，[OverlayReady.jsx](../src/components/OverlayReady.jsx) 根据本局彩头选择插画，展示倍率和规则。点「开演」沿用这组彩头和风景，点「再来一局」才会重新抽取。

![横屏经典开局，左侧是纸船插画与最高分，右侧是静湖泛舟彩头、倍率、玩法入口和开演按钮](screenshots/ready.jpg)

- **日夜配色**　[Landscape.jsx](../src/components/Landscape.jsx) 根据首页的实时天光更新 `data-night`。对局读取[开局环境](../src/game/environment/time.js)的 `night` 标记。两处都在 `darkness >= 0.5` 时使用 [silk.css](../src/components/silk.css) 里的夜间配色。
- **横竖屏**　[roundPanels.css](../src/components/roundPanels.css) 在竖屏上把插画放在标题上方，在手机横屏上把插画移到左栏。开局和结算的正文可以独立滚动，展开说明或一次获得多枚印章时，主按钮仍在可见区域。
- **局内提示**　[Hud.jsx](../src/components/Hud.jsx) 在分数下方显示连击、护盾和狂欢。[PracticeHud.jsx](../src/components/PracticeHud.jsx) 用五颗珠子标记练习步骤。断线等短时提示由 [drawFeedback](../src/game/draw/effects.js) 绘制在竹蝉和底部仪表之间。

### 手势如何驱动竿梢

[useGameInput.js](../src/components/useGameInput.js) 用 Pointer Events 接收鼠标与触屏输入，把屏幕坐标换算到游戏坐标系。支持合并事件的浏览器会提供一批采样点，代码按各自的时间戳入队。只有开始画圈的那根手指能驱动竹竿，另一根手指可以按住「掐线」。

[clock.js](../src/game/clock.js) 分别保存指针位置和有效转角。沿半径拖动时，竿梢仍然跟手，但不会凭空加速。经过圆心时角度容易突变，因此这里过滤了过近的采样点、跨越圆心的直线和细微的反向抖动。

每个有效转角按弧度取绝对值，乘以 `SPIN_GAIN`（0.09）后累加到 `S.speed`。顺画和反画都能让竹蝉沿同一条椭圆轨道顺时针加速。停稳后再起甩，轨道从竹蝉实际悬挂的位置开始。

[physics.js](../src/game/physics.js) 每步先计算转速衰减，再用剩余转速推进 `S.angle`。默认每步保留 97.5% 的转速，掐线时保留 96.8%，部分彩头会改变衰减幅度。按住时停转阈值较低，慢慢画小圈也能积累转速。松手后转速逐步下降，竹蝉继续滑行。

## 竹竿、棉线与重心

首页和对局共用[握竿原画的掌心和线结坐标](../src/game/grip.js)。[首页](../src/components/useHomeToy.js)横向拖动时手腕绕线结轻转，下拉时手和线结一同下沉。松手后手腕先收回，竹蝉继续回摆，停稳后只保留 CSS 的轻微转腕。[对局](../src/game/draw/bamboo.js)沿竿轴把整张原画转正并缓存。袖口和手掌分开绘制，手指与握柄保持原比例，拇指上方的竿身分成八段，按同一条曲线弯曲。相邻两段重叠采样几行原画，避免甩动时竹节、红线和纤维之间露出背景。

| 位置 | 处理方式 |
| --- | --- |
| [握柄和竿梢](../src/game/rod.js) | 铜环跟随手势，小圈接近一比一，大圈逐渐限制位移。前臂顺着竿身推送，掌心绕腕骨转动，松手后随棉线的拉力收势。绘制时用腕骨和铜环确定握点，拉力仍按原来的静止握点计算。 |
| [竹蝉挂点](../src/game/swing.js) | 每步按轨道角度计算目标位置，用首版的弹簧系数 0.22 和阻尼系数 0.72 更新一次速度，再分 4 个子步计算重力和绳子拉力。转速降低时，弹簧牵引逐渐减弱，竹蝉回摆后垂到竿梢下方。 |
| [竹筒重心](../src/game/balance.js) | 背扣是系线点，重心偏向竹筒和蝉头。根据两点间的力臂、重力与挂点加速度计算转动。停稳后重心落在背扣下方。 |
| [绳身和漆珠](../src/game/draw/rope.js) | 14 段棉线由 15 个节点组成，两端连接铜环和背扣。每步从两端往返修正 3 轮段长。漆珠对应节点的修正权重更小，同样的拉力下移动更少。 |

调试时要区分三个量。

- `S.speed` 表示游戏转速，影响弧线光点、绿区判定和断线风险。
- `S.swing.pull` 表示当前模拟步的平均拉力，影响竿身弯曲、绳子下垂和音色。
- `S.tension` 记录超速积累的断线风险。达到阈值时，优先消耗护盾，否则断线。

断线后，竹蝉的重心沿抛物线移动，身体绕重心翻转。竿端剩下的短绳单独下坠。重新系好或放飞归来时，挂点从绳端回缩，随后重新进入摆动计算。

## 一圈一声的合成方法

[stepScene](../src/game/draw/scene.js) 更新摆动和棉线后，[cicadaTone.js](../src/audio/cicadaTone.js) 读取当前姿态，再由 [cicadaVoice.js](../src/audio/cicadaVoice.js) 驱动 Web Audio。

1. **定位这一声。** 以竿梢正上方为一圈的起点，把转角按甩动方向映射到 `[0, 1)`。每圈先起音、打开共鸣，再收声。跨过 `±π` 时相位仍然连续。
2. **决定力度。** 角速度和绳子张紧程度共同决定驱动力 `drive`。A1「轻摩擦」将发声力度限制在试听样本的最高值 0.704，继续加速时叫声更密。绳子拉紧会带出轻微沙响，松绳经过圆心时声音减弱。
3. **合成音色。** 在 24 kHz 下分别生成黏滑振动和竹筒基音，只有摩擦部分带轻微颤动。两组变化的带通滤波器形成“哇”的开合，另外两组固定在 1120 Hz 和 2160 Hz。每圈收声时保留峰值增益的 14%，让相邻两声自然衔接。
4. **收声。** 掐线、断线或放飞时，发声器取消后续参数变化并快速降低增益。暂停时也会停止野蝉回应和事件音效。首页没有对局时钟，点按竹知了时用同一套音色曲线单独播放一声。

开启系统的“减少动态效果”后，游戏简化回摆，声音改用游戏转角与转速。浏览器无法创建音频上下文时仍可无声游玩。守盹和驱猫直接读取游戏状态，关闭声音不会改变事件判定。

## 水乡如何动起来

首页与对局共用 [Landscape.jsx](../src/components/Landscape.jsx)。环境和游戏前景分别绘制在两张 Canvas 上。背景以每秒 24 帧为目标，限制在约 200 万像素以内。暂停、页面隐藏或开启“减少动态效果”时，背景停止连续重绘。

切换观看方式、进出对局或从后台回到水乡时，[画面过渡](../src/components/landscapeBlend.js)暂存刚才看到的一帧，在新画面上用 1.25 秒逐渐淡去。开启“减少动态效果”时缩短到 0.18 秒。中途再次切换会从眼前的混合画面继续，旧时钟不会在后台继续写入进度。

[首页快览](../src/game/environment/home.js)每季 75 秒，一轮五分钟，用四个昼夜展示一年。[片段组合](../src/game/environment/preview.js)把春晨、春午、各季夜空、天气和水流分成十组。各组有 4、3、3、4、3、3、3、3、3、2 个选项，合计 **69,984 种完整编排**。不同编排会共用片段。可对照[连续三轮快览](screenshots/preview-years.jpg)，从上到下每行是一年，从左到右分别取春晨、夏日和冬日的同一时刻。

种子决定第一轮的编号。每到春初，编号加 52,469 后对 69,984 取余。这两个数互质，所以连续播放 69,984 轮才走完一圈。单段天气和动作可以再次出现，角色年龄仍按年历往前走。

第一次进入水乡时，从第一年的 300 秒中均匀选取开场时刻。快览零点在春日早八点，春初凌晨四点对应第 −12.5 秒。四季的机会相同，开场位置不计入编排数量。轻点空白处进入[逐日观景](../src/game/environment/year.js)，首页按钮开始淡出时就停用。再次轻点空白处或按 Esc 回到快览。两种视图沿用同一日期和角色年龄，各自安排天光、天气与来客。逐日观景每秒推进一小时，365 天约需 146 分钟。转屏和切换全屏时保留进度。

[水乡时钟](../src/game/environment/worldClock.js)用 `zzl_world` 保存随机种子、连续日数和保存时的设备时间。场景把前两项作为 `worldSeed`、`worldDay` 传给角色，`yearIndex` 从春初算起，第一年为 0。离开首页进入对局、隐藏或关闭页面后，每经过现实 24 小时，年历增加 365 天。回来时直接算出日期，无需后台运行或回放错过的动画。动画播放时每 5 秒保存一次，隐藏和离开时再保存一次。多个页面共用同一种子时，保存和恢复都会比较日期，接着较晚的进度走。浏览器禁止写入时，进度只在当前页面内保留。

[季节表](../src/game/environment/seasons.js)以平年的 3、6、9、12 月初为换季点。夏天昼长，冬天夜长。[年历](../src/game/environment/almanac.js)按太阳时把每天划分成十个时段，一年有 3,650 个时段。逐日观景和对局共用 **25,877 种单时段候选组合**。同一场景可以重复出现，连贯出场还要看前后时段的条件。可对照[两个模拟年同一天的画面](screenshots/years.jpg)，上下两行相隔一年。

[全年天气](../src/game/environment/annualWeather.js)按年份和连续多日的干湿情况调整天气权重，雨后的水汽和雪后的积雪会延续到后面的时段。波峰按实际流速累积位移，水道切换时不会跳回原点。每到春初，[草木的花期与长势](../src/game/environment/phenology.js)重新安排，跨年的动物依照各自的生日继续长大。逐日观景的月相约 29.53 天一轮，跨年继续。这些都是模拟值，与设备日期和当地天气无关。

[对局](../src/game/environment.js) 每局自动组合一次风景。开演沿用预览，暂停、继续和旋转屏幕都保留同一组季节、时段和天气，云、水、枝叶与降水继续按各自的速度运动。只记录本次打开游戏后实际开演的上一局，返回首页再进、换模式或重开时，优先换季，再尽量错开时段和天气。

| 配置 | 决定什么 |
| --- | --- |
| [季节](../src/game/environment/seasons.js) | 当季能出现的天气和相对权重。春夏偶有冰雹，夏季有雷暴，冬季有飘雪和暴风雪。 |
| [时段](../src/game/environment/time.js) | 十个代表时刻对应的日月位置和天光。 |
| [天气](../src/game/environment/weather.js) | 云量、降水、雾气、风力和适用时段。河雾限于凌晨至上午，冰雹限于正午至黄昏。 |
| [彩头约束](../src/game/environment/rules.js) | 只限定相关条件。例如「中秋月圆」选秋季晴夜，「大雾天」仍能遇上不同季节。 |
| [水流](../src/game/environment/water.js) | 江河湖海彩头沿用指定水流。其余场景在有雾时偏静，遇强风时波浪加大。 |
| [对局气候](../src/game/environment/climate.js) | 根据季节、时刻和云量估算气温、水温、湿度和风力。雨后、无月夜等条件决定后续可选项。 |
| [大气现象](../src/game/environment/atmosphere.js)与[夜空](../src/game/environment/astronomy.js) | 共用一个天象名额。低角度阳光遇上雨后水汽，可以形成彩虹。晴夜遇到新月或细月牙，才有机会看到流星雨。 |
| [岸边与植被](../src/game/environment/vegetation.js) | 水面、檐口和枝叶上的细节。冬季低温、弱风、平缓水域可以形成岸冰。 |
| [动物](../src/game/environment/wildlife.js) | 按季节、时刻、温度、降水和栖息地选择来客。太阳雨会让晒背的龟和蜻蜓避开，岸冰会排除跃水的锦鲤。 |

### 逐日出场安排

[逐日年历](../src/game/environment/year.js)只在换日时调用 `planDay`，先取当天十个时段的天气、月相和候选景物。[出场安排](../src/game/environment/visits.js)再把相邻且满足同一条件的时段连起来。强天气前后会留出避雨时间，最后按太阳时判断谁在场。

| 对象 | 连续条件与动作 |
| --- | --- |
| 主要来客 | 凌晨、白天、入夜各至多安排一组。按太阳时计算，普通来客至少留 4 小时，鸭群至少 6 小时。若先选中的来客只能短暂停留，优先让能待满 6 小时的来客出场。 |
| 浅滩白鹭 | 退水日已有白鹭，就让它走近浅石。若白天只有雁、麻雀、蝴蝶、蜻蜓或没有来客，另找至少 4 个太阳小时的低水时段，避开渡船和风雨。`shallowEgret` 单独记录这趟行程的进度。 |
| 乌篷船 | 按实际入选的来客复查[水道条件](../src/game/environment/water.js)，为鸭群、白鹭和衔泥的燕子让路。至少连续 6 小时适航才安排一趟。 |
| 右岸钓客 | 找白天连续 7 小时以上的平静时段，排除降雪、浓雾、冰岸和低温。[钓鱼安排](../src/game/environment/fishing.js)再按年份、季节、天气和年龄决定是否出门。 |

来客动作按 `lifeProgress` 安排先后，`lifeAge` 和 `lifeDuration` 分别给出已经过的时间和总时长。快览按秒计，逐日观景按太阳时计。码头猫、燕巢和右岸钓客单独绘制，可以和来客同框。

[快览来客](../src/game/environment/previewGuests.js)按白额猫的 16 年排期，先给锦鲤和幼鹭留位，再从两端向中间逐轮分配。普通来客在连续三轮中只来一次，浅滩白鹭和龟背麻雀也算入名单。相隔三至五轮时，优先选更久没来的角色，尽量拆开上次同来的组合。

每代的头两年单独排好，上一代收尾时预留这两年的来客。缓存只存当前这一代，直接跳到任意年份也能还原同一份[来客与渡船安排](../test/preview-visits.test.js)。[渡船和钓客](../src/game/environment/fishing.js)按右岸一家的 60 年安排，保留第五年和第二十一年的招手，其他出场之间至少空出两轮。垂钓和坐摇椅算同一个人。

鸭群成长和白额等锦鲤可以跨年呼应，码头猫和燕巢随年历延续。景物单独计时，相邻两幕的[水面花瓣](../test/preview-petals.test.js)会连续漂流。首页为题字留白，冬季的两段落雪由[左岸柳树](../src/game/draw/willow.js)呈现。逐日观景仍可看见近景竹枝。

### 组合与扩展

[natureLayers](../src/game/environment/nature.js) 按顺序抽取，每层都能读取前面已经选定的条件。天象、岸边细节、动物和渡船各自最多一项，也可以留空。例如同一场春雨过后，天上出现虹，屋檐仍在滴水，燕子掠过河面衔泥。

首页保留码头和缩小的荷塘，逐日观景时展开竹枝与荷塘。经典、无尽和练习在游玩时给画圈留出空间，展开右上角菜单时定格当前画面，进入暂停界面才恢复近景。闲甩一直保留完整岸景，甩动时可以看到码头上的猫抬头。

![夏日闲甩，竹蝉划过河面，左下方的猫坐在码头上，右岸荷花与远处石桥映入水中](screenshots/leisure.jpg)

- **增加一种鸟**　在[出场条件](../src/game/environment/wildlife.js)中填入唯一的 `id`、名称、相对权重 `weight` 和 `when(scene)`。白天活动的鸟可加 `visibility: sunlit`，让它在日落时淡出。在[鸟类绘制](../src/game/draw/wildlife/birds.js)里画形体和动作，再到[动物绘制表](../src/game/draw/wildlife.js)登记。选 `water` 画在码头后，选 `near` 画在码头前。逐日观景和对局自动使用新规则。快览在[来客安排](../src/game/environment/previewGuests.js)里单独指定候选时段。只在快览出现的鸟可以省去逐日与对局的出场条件。
- **安排远近**　[透视换算](../src/game/draw/perspective.js)以对岸为 0、码头为 1。用 `waterDepth(scene, y)` 把水线换成深度，`depthScale` 控制体型和水花，`airFade` 让远处的颜色随雾气变淡。飞鸟升降时，以正下方的水面定远近。
- **增加一种植物**　参考[荷塘生长](../src/game/environment/pond.js)与[荷塘绘制](../src/game/draw/pond.js)。用季内进度和稳定的植株种子决定出水、开花、结实和凋零的时机，绘制时再叠加风和水波。
- **增加独立类别**　在 [detailLayers](../src/game/environment/nature.js) 的依赖项之后插入 `optionalLayer(key, items, quietWeight)`。第三个参数决定留空的相对权重。`pickDetails` 返回逐层选择的结果。在 [year.js](../src/game/environment/year.js) 传递标识并复用 `detailAlpha`，需要跨时段停留时在 [visits.js](../src/game/environment/visits.js) 安排，绘制按遮挡关系接入。
- **增加天气**　在[天气表](../src/game/environment/weather.js)配置强度和时段，在季节表填写对局权重，在全年天气的 `forecast` 里指定发生条件。

在项目根目录运行 `node scripts/count-scenes.mjs` 可查看每增加一个类别后的累计数量。[统计脚本](../scripts/scenes.mjs)复用游戏的筛选规则，遍历所有彩头，按季节、时段、天气、水流、月相、天象、岸边细节、动物和渡船去重，再比对逐日模式的候选集合。[快览统计](../scripts/count-scenes.mjs)对每轮五分钟取九个代表时刻，按整轮编排去重。气温、风速、角色年龄、相遇次数和动画帧都不单独计数。开局只抽取各层的一个选项，不会生成完整组合表。

### 绘制与互动

[waterside.js](../src/game/draw/waterside.js) 按遮挡关系从远到近绘制场景。

1. [天空](../src/game/draw/sky.js) 根据时刻计算日月轨迹。太阳向云边散出金光，月亮呈银白色，[月相](../src/game/draw/astronomy.js)同时控制亮面、月晕和水面反光。云层由多个随时间变化的球面叠成高度场，加入多尺度噪声，再按迎光方向估算明暗。两岸错开更新光照，每团云的漂移位置随背景帧更新。
2. [村落](../src/game/draw/village.js) 把山体、建筑、石桥和右岸的[桃树](../src/game/draw/peach.js)绘制到透明画布上复用。[岸景过渡](../src/game/draw/villageLayer.js)把日夜、季节和树色一起加权混合。花期和秋叶在交接日前后各用约两天渐变，屋顶雪色随积雪厚度变化。平日缓存两张岸景，交接结束后释放多余的图层。桃花和飘落的花瓣共用树冠坐标，冬天同一株树露出枝干，雪后再积雪。
3. [河面](../src/game/draw/river.js) 取当前帧的岸景上下翻转，按远近分条采样。近处波幅更大，远处倒影更完整。江、溪、湖、海分别配置流速和起伏，雨天增加落水涟漪，月影随盈亏改变方向和宽度。
4. [竹叶和枫枝](../src/game/draw/canopy.js)与[荷花和芦苇](../src/game/draw/pond.js)、[柳枝](../src/game/draw/willow.js)共用[风力函数](../src/game/environment/wind.js)。秋天右侧伸入一枝红枫，左侧竹叶仍是绿色。落叶入水后，水圈留在落点，叶子继续漂走。
5. [天气](../src/game/draw/weather.js) 把薄雾放在村落与柳枝之间，雨雪放在近景。冰雹打在木板上会弹起，入水时溅起水花和波圈。雷暴时，[闪电](../src/game/draw/atmosphere.js)和[雷声](../src/game/simulation.js)共用对局时钟，雷声比闪电约晚三分之二秒。打开菜单或暂停时，两者一起停下。

[渡船和游鸭](../src/game/draw/waterside.js)按各自的水线从远到近绘制。[码头猫](../src/game/draw/tabby.js)按脚下的板面位置确定大小与遮挡，叼起的幼猫跟随母猫。抬头、振翅和举桨不改变物体的远近。

[浅滩水位](../src/game/environment/pond.js)由晴暖时段和风雨涨退决定。木桩湿痕与[晒背石](../src/game/draw/stormPond.js)共用一条水线。最低水位刚好齐平石面，平水时整块石头在水下。[小龟和麻雀](../src/game/draw/wildlife/water.js)共用浅滩的透视比例，龟甲高度随年龄变化。逐日观景以第 0 秒为起点，种子 8 的 2359 秒能看到水中搭背，种子 22 的 2308 秒能看到退水后的石面。

退水时，[鸭群](../src/game/draw/wildlife/ducks.js)经过石边往河心绕，锦鲤也把靠石头的一段游线往外收。[白鹭和小橙鱼](../src/game/draw/wildlife/shallowEgret.js)在石头右侧相遇。快览种子 1 的 96.25 秒能看到白鹭扑空，种子 8 的 166 秒能看到幼鹭望着成鸟嘴里的鱼。逐日种子 0 的 4204 秒是原有白鹭，4324 秒能见到雁阵和白鹭同场。对局水位固定，低水时符合条件的白鹭抽取权重乘以三。

### 跨年的角色与痕迹

快览和逐日观景使用同一份日期与种子。角色按各自的年限求出代次，再计算年龄、亲缘和外观。即使离开多年，也只需要算眼前这一代和仍能看见的痕迹。具体角色见[水乡角色名册](characters.md)。

| 场景 | 日期决定什么 |
| --- | --- |
| [码头猫](../src/game/environment/cats.js) | 16 年一代。首代在第一年相遇、添丁，后来各代分三年登场。生日、离家和归来按日期确定，晚年步子放慢，白额小猫长圆后独坐看鱼。 |
| [鸭一家](../src/game/environment/ducks.js) | 6 年一代。第一年栗顶小鸭超到前面，第三年夏天黄绒带两只幼鸭，第五年栗顶回头等妈妈。下一代白鸭妈妈沿用其中一只幼鸭的身份和生日。[鸭群绘制](../src/game/draw/wildlife/ducks.js)根据水线和停留进度安排远近、换位和等待。 |
| [左岸旧巢](../src/game/environment/nest.js) | 3～7 年换一对燕子。只推算最近几圈泥痕，绒羽位置随代次变化。[巢口](../src/game/draw/swallowNest.js)和衔泥的燕子共用屋檐坐标。雏燕离巢后加入[远处燕群](../src/game/draw/wildlife/flock.js)。 |
| [河湾动物](../src/game/environment/riverLife.js) | 锦鲤、青蛙、石龟、白鹭分别按 32、5、66、16 年换代。初次登场的年龄由种子决定，斑纹随个体保留。白鹭捕鱼的成功率随成长提高，有一年会带幼鸟。 |
| [右岸钓位](../src/game/environment/fishing.js) | 60 年一轮。第 4～11 年可能有孩子同行，第 17～20 年钓位空着，第 21 年年轻人接过旧篓。人物和石阶先进入河面倒影，浮漂和水纹随后画在水上。 |
| [乌篷船](../src/game/environment/boatPass.js) | 船夫每 40 年交接，船板每 7 年修补，分别计年。船和[钓客](../src/game/draw/bankAngler.js)按同一条航线的距离先后收桨、挥手、抬帽。 |

对局里保留一只[码头橘猫](../src/game/draw/tabby.js)和白鸭带两只幼鸭的队形。锦鲤沿木桩和荷丛之间的水道跃起，猫跟着鱼的位置转头。首页风暴来临前，猫跑回岸边，等风雨减弱再走回来。对局遇到暴风雨、雷暴、暴风雪或冰雹，野猫和金蝉事件换成松香，野蝉对唱换成阵风。闲甩仍可触发回应，画面改为声波。

[互动状态](../src/game/environment/interactions.js) 按每秒 60 步记录起转、平稳甩动、惊动、停转和闲置。[坐标换算](../src/game/draw/reactions.js) 将竿梢和竹蝉重心从操作区域投影到背景画布，考虑手机安全区的偏移。蜻蜓会靠近竿梢，麻雀会被突然的加速惊飞。夏夜平稳甩动时，萤火虫会聚向竿梢。温暖无雨的挑战局里，持续甩动后停手，远处的野蝉偶尔回应一声，至少间隔十秒。掐线、放飞和断线都不会触发这声回应。

### 河湾六篇怎样接续

[分镜和实景](stories.md#河湾里的六件小事)中的四段观景故事共用年历，进度由这趟来访已经过去的时间决定。以下复现时刻以秒计，快览用 `homeEnvironment(t, seed)`，逐日用 `createYear(0, seed)(t)`。进入游戏时从浏览器里的日期接着走，实际等候时间会不同。

| 片段 | 一组可核对的画面 | 动作依据 |
| --- | --- | --- |
| 麻雀搭小龟 | 快览种子 1，95 秒打盹，108 秒回头 | [攀石和下水](../src/game/environment/pondVisits.js)共用同一次滑行进度，浮萍触脚后才醒。 |
| 幼鹭接水 | 快览种子 8，87.2 秒，逐日同种子 2472 秒看它低头 | [雨后浅滩](../src/game/draw/wildlife/lotusLesson.js)把荷叶、鱼和幼鸟画在同一平面。逐日先查来访前六个太阳小时内有没有下过雨。 |
| 锦鲤洗脸 | 快览种子 0，3936.55 和 4237.4 秒 | [鱼跃](../src/game/environment/koiVisit.js)给出落水和水珠飞行时间，鱼没跳时白额猫举爪等候。 |
| 第二次招手 | 快览种子 0，1230.44 和 6034.4 秒捏帽檐，各过一会儿再看船尾 | [春渡](../src/game/environment/boatPass.js)按整趟相遇时长选航线，第二十一年还要核对船夫上次交桨的年份。 |

闲甩的两段跟着本局的动作走。[扑影](../src/game/environment/shadowCat.js)按固定步长累计转角，不占用挑战局的事件。[老街声音](../src/audio/street.js)每次停手播放一段。两次回应至少相隔八秒，第二段长七秒。静音、暂停或提前起甩打断时，未听完的一段留到下次回应。

标题和竹知了本体沿用原有美术素材，水乡由代码绘制。[文档截图](screenshots/)使用项目组件和画布渲染，固定了场景、动作时机和示例收集进度。游戏运行时不加载这些截图。

## 计分和事件

[计分逻辑](../src/game/scoring.js) 每累计 30 个有效绿区步记一拍。一次完整的拍子会刷新连击宽限时间。掐线挡风、安静守盹和在亮橙区驱猫会保护已有连击，但不会凭空续上一拍。

[弦月速度表](../src/game/draw/gauge.js) 用同一条抛物线绘制色段和光点，横向位置与转速成正比。屏幕尺寸变化时，[画布布局](../src/components/useGameCanvas.js) 把弧线半宽和距底高度换算成 CSS 像素，让「放飞」和「掐线」紧靠弧线两端。按钮下方的[月牙](../src/components/ChargeArc.jsx)显示放飞蓄力或练习时掐线的进度。

[放飞](../src/game/state.js) 持续 170 步。飞行期间暂停常规计分和当前事件，经典模式的倒计时仍在走。[接蝉判定](../src/game/flight.js) 在最后 48 步开放，最后 18 步进入金区。速度弧线、按钮和加分共用这套判定，避免显示可接时按下却无效。

[彩头](../src/game/scenarios.js) 决定本局的倍率、绿区宽度、漂移间隔和天气等参数。[随机事件](../src/game/events.js) 在局内触发。经典与无尽共用 [结算逻辑](../src/game/modes/classic.js)，先登记本局彩头，再检查 [印章](../src/game/stamps.js)，因此集齐最后一个生肖的当局就能获得「十二生肖·集福」。

## 修改时从哪里入手

| 想调整的内容 | 主要入口 | 可对照的测试 |
| --- | --- | --- |
| 画圈加速、慢速起甩和惯性 | [clock.js](../src/game/clock.js)、[physics.js](../src/game/physics.js)、[swing.js](../src/game/swing.js) | [input.test.js](../test/input.test.js)、[orbit.test.js](../test/orbit.test.js) |
| 松手回摆、重心和绳子 | [swing.js](../src/game/swing.js)、[balance.js](../src/game/balance.js)、[rope.js](../src/game/draw/rope.js) | [swing.test.js](../test/swing.test.js)、[rope.test.js](../test/rope.test.js) |
| 竹蝉的起音、亮度和尾音 | [cicadaTone.js](../src/audio/cicadaTone.js)、[cicadaVoice.js](../src/audio/cicadaVoice.js) | [cicada-tone.test.js](../test/cicada-tone.test.js)、[audio-capability.test.js](../test/audio-capability.test.js) |
| 绿区节拍、放飞和接蝉 | [scoring.js](../src/game/scoring.js)、[flight.js](../src/game/flight.js) | [short-beats.test.js](../test/short-beats.test.js)、[flight.test.js](../test/flight.test.js) |
| 快览、逐日观景与离开后续接 | [worldClock.js](../src/game/environment/worldClock.js)、[year.js](../src/game/environment/year.js) | [world-clock.test.js](../test/world-clock.test.js)、[year.test.js](../test/year.test.js) |
| 跨年成长和出场安排 | [visits.js](../src/game/environment/visits.js)、[fishing.js](../src/game/environment/fishing.js) | [猫鸭](../test/families.test.js)、[燕巢](../test/nest.test.js)、[水族](../test/river-life.test.js)、[右岸](../test/riverbank.test.js) |

在仓库根目录可用 `node --test test/cicada-tone.test.js` 单独检查音色参数，或用 `npm test` 运行全部测试。实际听感可以在「闲甩」里比较慢甩、加速、松手和掐线。检查画面时，横屏和竖屏都要看竿梢与绳端是否相接、竹蝉下垂后是否遮挡速度弧线。
