import { getCtx, isMuted } from './context.js'
import { visualRand } from '../game/utils.js'
import { cicadaTone, swingTone } from './cicadaTone.js'

// 与 A1 试听共用采样率，让纸膜平滑系数和摩擦声在不同设备上保持一致。
const SOURCE_RATE = 24000
const BASE_HZ = 128

function frictionSource(ctx, samples) {
  const buffer = ctx.createBuffer(2, SOURCE_RATE, SOURCE_RATE)
  const grain = buffer.getChannelData(0)
  const body = buffer.getChannelData(1)
  // 先累计带细微滑差的相位，再对齐完整周期，避免循环交界处跳音。
  let cycles = 0, rough = 0, jitter = 0
  for (let i = 0; i < SOURCE_RATE; i++) {
    rough += .006 * (samples[i] - rough)
    const step = BASE_HZ * (1 + jitter + rough * .19) / SOURCE_RATE
    if (cycles % 1 + step >= 1) jitter = samples[i] * .035
    body[i] = cycles
    cycles += step
  }
  // 从上一周期的锯齿末端开始平滑，首个周期也有相同的滑脱声。
  let value = -1
  for (let i = 0; i < SOURCE_RATE; i++) {
    const phase = (body[i] * BASE_HZ / cycles) % 1
    const slip = Math.min(1, phase * 28)
    const target = (1 - 2 * phase) * slip * slip * (3 - 2 * slip)
    value += .36 * (target - value)
    grain[i] = value
    body[i] = .5 * Math.sin(2 * Math.PI * phase)
  }
  return buffer
}

export function createCicadaVoice() {
  const ctx = getCtx()
  if (!ctx) return null
  const seed = { visualSeed: 8424 }
  function loop(buffer) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    return source
  }
  function band(hz, q) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = q
    return filter
  }

  const air = ctx.createBuffer(1, SOURCE_RATE, SOURCE_RATE)
  const samples = air.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = visualRand(seed, -1, 1)
  const noise = loop(air)
  const wood = loop(frictionSource(ctx, samples))
  // 只调制摩擦振动，竹筒的基音保持稳定。
  const parts = ctx.createChannelSplitter(2)
  wood.connect(parts)
  const tremolo = ctx.createOscillator()
  tremolo.frequency.value = 26
  const depth = ctx.createGain()
  depth.gain.value = .17
  const grain = ctx.createGain()
  tremolo.connect(depth).connect(grain.gain)
  parts.connect(grain, 0)
  const vibration = ctx.createGain()
  grain.connect(vibration)
  parts.connect(vibration, 1)

  const friction = ctx.createGain()
  friction.gain.value = .085
  const breath = band(1198, 1.3)
  noise.connect(friction).connect(breath)
  const source = ctx.createGain()
  vibration.connect(source)
  breath.connect(source)

  // 两道变化的共振峰塑造「哇」，另两道固定共鸣保留竹筒和纸膜的质感。
  const mix = ctx.createGain()
  function resonance(input, hz, q, amount) {
    const filter = band(hz, q)
    const volume = ctx.createGain()
    volume.gain.value = amount
    input.connect(filter).connect(volume).connect(mix)
    return filter.frequency
  }
  const throat = resonance(source, 418, 5.5, 1)
  const mouth = resonance(source, 980, 6, .74)
  resonance(source, 1120, 7.5, .61)
  const rasp = ctx.createGain()
  vibration.connect(rasp)
  friction.connect(rasp)
  resonance(rasp, 2160, 7, .2)
  const direct = ctx.createGain()
  direct.gain.value = .03
  vibration.connect(direct).connect(mix)

  const saturate = ctx.createWaveShaper()
  saturate.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.6))
  const master = ctx.createGain()
  master.gain.value = 0
  mix.connect(saturate).connect(master).connect(ctx.destination)

  const sources = [wood, tremolo, noise]
  const controls = [wood.playbackRate, tremolo.frequency, throat, mouth, breath.frequency, friction.gain, master.gain]
  let quiet = true
  function play(tone, t) {
    // 控制量在音频线程内平滑过渡，掐线时只需几毫秒即可收住。
    wood.playbackRate.setTargetAtTime(tone.pitch / BASE_HZ, t, .012)
    tremolo.frequency.setTargetAtTime(tone.tremolo + 1.22 * Math.cos(t * 17), t, .018)
    throat.setTargetAtTime(tone.throat, t, .008)
    mouth.setTargetAtTime(tone.mouth, t, .008)
    breath.frequency.setTargetAtTime(tone.throat + 780, t, .008)
    friction.gain.setTargetAtTime(tone.friction, t, .025)
    master.gain.setTargetAtTime(tone.gain, t, .026)
    quiet = false
  }

  function silence() {
    if (quiet) return
    const now = ctx.currentTime
    for (const param of controls) param.cancelScheduledValues(now)
    master.gain.setTargetAtTime(0, now, .004)
    quiet = true
  }

  function stop() {
    master.disconnect()
    for (const node of sources) {
      try { node.stop() } catch { /* 部分音源可能尚未启动。 */ }
    }
  }

  try {
    for (const node of sources) node.start()
  } catch {
    stop()
    return null
  }

  return {
    set(state) {
      const tone = !isMuted() && swingTone(state)
      if (!tone) return silence()
      play(tone, ctx.currentTime)
    },
    // 首页没有物理时钟，点按时按同一条发声曲线走完一圈。
    chirp(drive) {
      silence()
      if (isMuted()) return
      const start = ctx.currentTime
      const duration = .43 - drive * .2
      for (let i = 0; i < 24; i++) {
        play(cicadaTone(i / 24, drive, drive), start + duration * i / 24)
      }
      master.gain.setTargetAtTime(0, start + duration, .006)
    },
    silence,
    stop,
  }
}
