import { ferryAt } from '../environment/boatPass.js'
import { fishingSpot } from '../environment/fishing.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { fill, lerp, line, oval } from './ink.js'
import { peachPosition, villageScale } from './village.js'
import { dragonfly } from './wildlife/insects.js'

// 以钓位的平石为原点。架竿时竿把离石面 13，前段压到叉口，提竿让船时自然离开。
const foot = -29
const fork = { x: -31, y: -18 }

export function branchPose(scene) {
  const { after, duration } = scene.stormStory
  const p = after / duration
  const tree = peachPosition(scene)
  const size = villageScale(scene)
  const spot = fishingSpot(scene)
  const root = (tree.x - spot) / size
  const fallen = root - 23 * tree.size / size
  const enter = ease(p / .16)
  const pick = ease((p - .2) / .1)
  const walk = ease((p - .31) / .22)
  const set = ease((p - .53) / .1)
  const leave = ease((p - .72) / .28)
  const stem = lerp(fallen, foot, walk)
  const bend = ease((p - .12) / .08) - pick + set - ease((p - .63) / .09)
  const high = pick - set
  const angle = -1.35 * (1 - pick) - .17 * high
  const y = lerp(-7, 0, walk) - 9 * high
  const x = stem + 18 + (1 - enter) * 58 + leave * Math.min(175, root + 52)
  const ground = -6 * ease((x - 24) / 63)
  const gait = Math.sin(x * .15) * Math.max(Math.sin(enter * Math.PI), Math.sin(walk * Math.PI), Math.sin(leave * Math.PI))
  const reach = ease((p - .12) / .08) * (1 - ease((p - .63) / .09))
  const turn = ease((p - .68) / .07)
  const handX = lerp(x - 7 * (1 - 2 * turn), stem - Math.cos(angle) + 10 * Math.sin(angle), reach)
  const handY = lerp(ground - 23, y - Math.sin(angle) - 10 * Math.cos(angle), reach)
  return { x, ground, spot, size, gait, bend, handX, handY, stem, y, angle, pick, set,
    turn, visible: ease(p / .062) * ease((1 - p) / .085) }
}

function branch(c, pose, story, dark, ink) {
  const { stem, y, angle, pick, set } = pose
  const wood = mixColor(mixColor('#ac602c', '#827266', story.weathered), '#392e38', dark)
  const pale = mixColor('#ffe2a2', '#a2836a', dark)
  c.save()
  c.translate(stem, y)
  c.rotate(angle)
  c.globalAlpha *= ease((story.seconds - 3) / 4) * story.remaining
  for (const side of [-1, 1]) {
    const dx = fork.x - foot + 6 * side
    const dy = fork.y - 8 + side
    line(c, ink, 5.2, 0, 0, 0, -7, -2, -17, dx, dy)
    line(c, wood, 3.4, 0, 0, 0, -7, -2, -17, dx, dy)
    oval(c, dx, dy, 1.7, 1.1, pale, side * .56)
  }
  line(c, pale, 1.1, -1, -4, -2.3, -10)
  // 剥去叶片，留下枝皮上一道浅痕，几年后仍能认出同一根桃枝。
  c.globalAlpha *= 1 - pick
  for (let i = 0; i < 5; i++) {
    oval(c, -6 - 2 * i, -28 - Math.sin(i * 2) * 4, 7, 3, i % 2 ? '#4d8d47' : '#94b953', i * .93)
  }
  c.restore()
  if (set) {
    c.save()
    c.globalAlpha *= set * story.remaining
    line(c, ink, 1.6, foot - 3, 0, foot, 2, foot - 2, 6)
    oval(c, foot + 1, 0, 3, 1.3, '#625c4f')
    c.restore()
  }
}

function ferryman(c, scene, pose, ink) {
  const { x, ground, gait, bend, handX, handY, turn, visible } = pose
  const crew = ferryAt(scene)
  const dark = scene.darkness
  const coat = mixColor(crew.successor ? '#367563' : '#276384', '#243450', dark)
  const skin = mixColor('#ffbe7e', '#da9560', dark)
  const facing = 1 - turn * 2
  const hip = ground - 24 + 9 * bend + Math.abs(gait) * 1.4
  const shoulder = x - (4 + 10 * bend) * facing
  const top = hip - 17 + 9 * bend
  c.save()
  c.globalAlpha *= visible
  oval(c, x, ground + 1, 16, 2.6, '#192e4366')
  for (const side of [-1, 1]) {
    const shoe = x + side * (4 + gait * 9)
    const height = ground - 2 - Math.max(0, side * gait) * 3
    line(c, ink, 6.3, x, hip, (x + shoe) / 2 - 6 * bend, hip + 10, shoe, height, shoe - 4 * facing, height)
  }
  const farHand = x - facing * (9 + 5 * bend)
  line(c, ink, 7, shoulder, top, farHand, hip - 6, farHand + gait * 6, hip)
  oval(c, farHand + gait * 6, hip, 2.8, 2.8, skin)
  line(c, ink, 18, x, hip - 2, shoulder, top)
  line(c, coat, 15, x, hip - 2, shoulder, top)
  line(c, '#e7c59a', 2.1, x - 8, hip - 2, x + 7, hip - 4)
  const head = shoulder - (2 + 3 * bend) * facing
  c.save()
  c.translate(head, top - 10 + 4 * bend)
  c.rotate(-.16 - .45 * bend)
  oval(c, 0, 0, 7, 8, skin, 0, ink)
  oval(c, 5 * facing, 0, 3.6, 6.7, mixColor(ink, '#dedbc5', crew.grey))
  oval(c, -3.8 * facing, 1.8, 1.3, 1.55, ink)
  if (crew.grey) oval(c, -3 * facing, 7, 4 * crew.grey, 4.5 * crew.grey, '#ede6ca')
  c.beginPath()
  c.moveTo(-16, -2)
  c.quadraticCurveTo(0, -24, 16, -2)
  c.quadraticCurveTo(1, 2, -16, -2)
  fill(c, mixColor('#e1a141', '#af7538', dark), ink, 1.6)
  line(c, '#ffdf9e', 1.6, -14, -2, 0, -12, 14, -2)
  c.restore()
  const elbow = (shoulder + handX) / 2 + 5 * facing
  const arm = (top + handY) / 2 + 5
  line(c, ink, 8, shoulder + 3 * facing, top, elbow, arm, handX, handY)
  line(c, coat, 5.5, shoulder + 3 * facing, top, elbow, arm, handX, handY)
  oval(c, handX, handY, 3.3, 3.3, skin, 0, ink)
  c.restore()
}

// 风起前蜻蜓停在低枝上。那个夏末，它绕过断口又找到了原来的枝杈。
function dragonflyVisit(c, scene, t, pose) {
  const { before, after, duration } = scene.stormStory
  const old = before <= 0
  const p = old ? (before + 7) / 7 : (after / duration - .7) / .3
  if (p < 0 || p > 1 || scene.shelter >= 1 || scene.night || scene.life === 'dragonfly' && scene.lifeAlpha) return
  const tree = peachPosition(scene)
  const settle = ease(p / .4) * (1 - ease((p - .81) / .19))
  const x = old ? tree.x - 79 * tree.size : pose.spot + (fork.x + 5) * pose.size
  const y = old ? tree.y - 90 * tree.size : scene.shore - 35 * pose.size
  const wing = (1 - settle) * pose.size
  const state = {
    x: x + wing * (p < .5 ? 74 : -114),
    y: y - 2 * pose.size - wing * (54 + Math.sin(4 * t) * 17),
    rest: settle, scale: .23 * pose.size,
    alpha: ease(Math.min(p, 1 - p) / .14) * (1 - scene.shelter),
  }
  c.save()
  dragonfly(c, { ...scene, perch: null }, t, state)
  c.restore()
}

export function drawBranchRest(c, scene, t) {
  const story = scene.stormStory
  if (!story?.duration || story.before < -7) return
  const pose = branchPose(scene)
  if (story.seconds > 3) {
    c.save()
    c.lineCap = c.lineJoin = 'round'
    c.translate(pose.spot, scene.shore - 9 * pose.size)
    c.scale(pose.size, pose.size)
    const ink = mixColor('#402c28', '#131927', scene.darkness)
    branch(c, pose, story, scene.darkness, ink)
    if (pose.visible) ferryman(c, scene, pose, ink)
    c.restore()
  }
  dragonflyVisit(c, scene, t, pose)
}
