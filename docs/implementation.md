# 竹知了的技术实现

[返回项目首页与玩法说明](../README.md)

画圈时，同一个手势会影响两件事。游戏用转速判断指针有没有落在绿区，用竹蝉相对杆梢的实际转角决定什么时候发出一声“哇”。松手后，竹蝉还能凭惯性荡过一段弧线。理解这两套量的区别，就能分别调整得分难度和甩动手感。

## 一次画圈如何变成一帧画面

```mermaid
flowchart TD
    input["鼠标或触屏采样"] --> queue["按时间戳进入手势队列"]
    queue --> tick["固定步长更新，每秒 60 步"]
    tick --> speed["更新转速和断线风险"]
    speed --> rules["计分、事件和模式结算"]
    rules --> swing["更新杆梢、竹蝉姿态和绳结"]
    swing --> voice["实际转角和拉力 → 蝉鸣"]
    swing --> frame["前景画布 → 竹竿、绳子、竹蝉和扇面"]
    rules --> ui["React → 分数、按钮和结算界面"]
    rules --> landscape["彩头与阵风 → 水乡背景，目标每秒 24 帧"]
```

[Game.jsx](../src/components/Game.jsx) 用 `useRef` 持有对局状态 `S`。每次浏览器请求绘制时，[游戏时钟](../src/game/clock.js) 先根据已过时间决定要推进多少步，再由 [stepGame](../src/game/simulation.js) 执行。一次回调最多补 6 步，超出部分对应的旧手势会被丢弃，避免页面卡顿后突然加速。

前景在模拟推进后绘制一次。分数、练习步骤和接蝉时机等发生变化时，React 更新对应界面。切到后台或窗口失去焦点会暂停对局，恢复时重新建立时钟。

### 手势如何驱动杆梢

[useGameInput.js](../src/components/useGameInput.js) 用 Pointer Events 接收鼠标与触屏输入，把屏幕坐标换算到游戏坐标系。支持合并事件的浏览器会提供一批采样点，代码按各自的时间戳入队。只有开始画圈的那根手指能驱动竹竿，另一根手指可以按住「掐线」。

[clock.js](../src/game/clock.js) 分别保存指针位置和有效转角。沿半径拖动时，杆梢仍然跟手，但不会凭空加速。经过圆心时角度容易突变，因此这里过滤了过近的采样点、跨越圆心的直线和细微的反向抖动。

[orbit.js](../src/game/orbit.js) 每转过四分之一圈就记录一段手势的边界，用最近一圈的宽高判断横竖。画到四分之三圈时，长边达到短边的 1.5 倍以上就能提前识别。画满一圈后，判定比例降到 1.25。接近正圆时保持原轨道。杆梢、引导圈、竹蝉和放飞落点共用逐步变化的轨道尺寸。

起甩时，手势直接决定顺逆方向。甩起来后，连续反画约 52° 才会换向。换向时转速保留 76%，绷紧的棉线牵着竹蝉减速、回转。每个有效转角的绝对值乘以 `SPIN_GAIN` 后累加到 `S.speed`。[physics.js](../src/game/physics.js) 再处理自然减速、掐线、阵风、护盾和断线。

## 竹竿、棉线与重心

| 位置 | 处理方式 |
| --- | --- |
| [握柄和杆梢](../src/game/rod.js) | 握柄固定，杆梢铜环跟随手势。小圈接近一比一，大圈逐渐限制位移。松手后杆梢回中，拉力还会使竿身弯曲。 |
| [竹蝉挂点](../src/game/swing.js) | 每个模拟步拆成 4 个子步，计算重力、阻尼和绳长约束。棉线拉紧时才会沿切向补充速度。松绳后，挂点可以穿过杆梢下方并自然回摆。 |
| [竹筒重心](../src/game/balance.js) | 背扣是系线点，重心偏向竹筒和蝉头。根据两点间的力臂、重力与挂点加速度计算转动。停稳后重心落在背扣下方。 |
| [绳身和漆珠](../src/game/draw/rope.js) | 14 段棉线由 15 个节点组成，两端连接铜环和背扣。每步从两端往返修正 3 轮段长。漆珠对应节点的修正权重更小，同样的拉力下移动更少。 |

调试时要区分三个量。

- `S.speed` 表示游戏转速，影响扇面指针、绿区判定和断线风险。
- `S.swing.pull` 表示当前模拟步的平均拉力，影响杆身弯曲、绳子下垂和音色。
- `S.tension` 记录超速积累的断线风险。达到阈值时，优先消耗护盾，否则断线。

断线后，竹蝉的重心沿抛物线移动，身体绕重心翻转。竿端剩下的短绳单独下坠。重新系好或放飞归来时，挂点从绳端回缩，随后重新进入摆动计算。

## 一圈一声的合成方法

[stepScene](../src/game/draw/scene.js) 更新摆动和棉线后，[cicadaTone.js](../src/audio/cicadaTone.js) 读取当前姿态，再由 [cicadaVoice.js](../src/audio/cicadaVoice.js) 驱动 Web Audio。

1. **定位这一声。** 以杆梢正上方为一圈的起点，把转角按甩动方向映射到 `[0, 1)`。每圈先起音、打开共鸣，再收声。跨过 `±π` 时相位仍然连续。
2. **决定力度。** 角速度影响音高，拉力带出摩擦声。松绳时按当前半径和绳长的比例衰减，防止竹蝉穿过圆心时突然尖叫。
3. **合成音色。** 用周期略有变化的黏滑振动和噪声模拟摩擦。两组变化的带通滤波器形成“哇”的开合，另外两组固定在 1120 Hz 和 2160 Hz，保留竹筒与纸膜的共鸣。
4. **收声。** 掐线、断线或放飞时，发声器取消后续参数变化并快速降低增益。暂停时也会停止野蝉回应和事件音效。首页没有对局时钟，点按竹知了时用同一套音色曲线单独播放一声。

开启系统的“减少动态效果”后，游戏简化回摆，声音改用游戏转角与转速。浏览器无法创建音频上下文时仍可无声游玩。守盹和驱猫直接读取游戏状态，关闭声音不会改变事件判定。

## 水乡如何动起来

首页与对局共用 [Landscape.jsx](../src/components/Landscape.jsx)。环境和游戏前景分别绘制在两张 Canvas 上。背景以每秒 24 帧为目标，限制在约 200 万像素以内。暂停、页面隐藏或开启“减少动态效果”时，背景停止连续重绘。

[waterside.js](../src/game/draw/waterside.js) 按遮挡关系从远到近绘制场景。

1. [云层](../src/game/draw/sky.js) 由多个随时间变化的球面叠成高度场，加入多尺度噪声，再按迎光方向估算明暗。两岸错开更新光照，每团云的漂移位置随背景帧更新。
2. [村落](../src/game/draw/village.js) 把山体、建筑和石桥绘制到透明画布上复用。风沿横向传播，柳条末端比根部摆得更远。
3. [河面](../src/game/draw/river.js) 取当前帧的岸景上下翻转，按远近分条采样。近处波幅更大，远处倒影更完整。江、溪、湖、海分别配置流速和起伏，雨天增加落水涟漪。
4. [竹叶与灯笼](../src/game/draw/canopy.js) 和 [码头、猫、荷花](../src/game/draw/dock.js) 共用风力函数。落叶入水后，水圈留在落点，叶子继续漂走。竹蝉甩快时，码头上的猫会抬头。

标题和竹知了本体沿用原有美术素材。水乡由代码绘制，文档里的截图只用于展示。

## 计分和事件

[计分逻辑](../src/game/scoring.js) 每累计 30 个有效绿区步记一拍。一次完整的拍子会刷新连击宽限时间。掐线挡风、安静守盹和在亮橙区驱猫会保护已有连击，但不会凭空续上一拍。

[放飞](../src/game/state.js) 持续 170 步。飞行期间暂停常规计分和当前事件，经典模式的倒计时仍在走。[接蝉判定](../src/game/flight.js) 在最后 48 步开放，最后 18 步进入金区。扇面、按钮和加分共用这套判定，避免显示可接时按下却无效。

[彩头](../src/game/scenarios.js) 决定本局的倍率、绿区宽度、漂移间隔和天气等参数。[随机事件](../src/game/events.js) 在局内触发。经典与无尽共用 [结算逻辑](../src/game/modes/classic.js)，先登记本局彩头，再检查 [印章](../src/game/stamps.js)，因此集齐最后一个生肖的当局就能获得「十二生肖·集福」。

## 修改时从哪里入手

| 想调整的内容 | 主要入口 | 可对照的测试 |
| --- | --- | --- |
| 画圈灵敏度、掉帧后的输入 | [clock.js](../src/game/clock.js)、[constants.js](../src/game/constants.js) | [input.test.js](../test/input.test.js)、[simulation.test.js](../test/simulation.test.js) |
| 松手回摆、重心和绳子 | [swing.js](../src/game/swing.js)、[balance.js](../src/game/balance.js)、[rope.js](../src/game/draw/rope.js) | [swing.test.js](../test/swing.test.js)、[rope.test.js](../test/rope.test.js) |
| 竹蝉的起音、亮度和尾音 | [cicadaTone.js](../src/audio/cicadaTone.js)、[cicadaVoice.js](../src/audio/cicadaVoice.js) | [cicada-tone.test.js](../test/cicada-tone.test.js)、[audio-capability.test.js](../test/audio-capability.test.js) |
| 绿区节拍、放飞和接蝉 | [scoring.js](../src/game/scoring.js)、[flight.js](../src/game/flight.js) | [short-beats.test.js](../test/short-beats.test.js)、[flight.test.js](../test/flight.test.js) |

在仓库根目录可用 `node --test test/cicada-tone.test.js` 单独检查音色参数，或用 `npm test` 运行全部测试。实际听感可以在「闲甩」里比较慢甩、加速、松手和掐线。检查画面时，横屏和竖屏都要看杆梢与绳端是否相接、竹蝉下垂后是否遮挡扇面。
