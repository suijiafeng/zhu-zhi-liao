import { getCtx, isMuted } from './context.js'
import { visualRand } from '../game/utils.js'
import { cicadaTone, swingTone } from './cicadaTone.js'

// 只合成摩擦的原始振动。每次黏住和滑脱的时间略有差别，末尾刚好回到周期起点。
const BASE_HZ = 128
function frictionSource(ctx, seed) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let start = 0
  for (let i = 1; i <= BASE_HZ; i++) {
    const offset = i === BASE_HZ ? 0 : visualRand(seed, -.04, .04)
    const end = Math.round((i + offset) * data.length / BASE_HZ)
    for (let j = start; j < end; j++) {
      const phase = (j - start) / (end - start)
      const slip = Math.min(1, phase * 28)
      const grain = (1 - 2 * phase) * slip * slip * (3 - 2 * slip)
      data[j] = grain + .5 * Math.sin(2 * Math.PI * phase)
    }
    start = end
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

  const wood = loop(frictionSource(ctx, seed))
  const tremolo = ctx.createOscillator()
  tremolo.frequency.value = 24
  const depth = ctx.createGain()
  depth.gain.value = .25
  const grain = ctx.createGain()
  tremolo.connect(depth).connect(grain.gain)
  wood.connect(grain)

  const air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const samples = air.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = visualRand(seed, -1, 1)
  const noise = loop(air)
  const friction = ctx.createGain()
  friction.gain.value = .13
  const breath = band(1400, 1.3)
  noise.connect(friction).connect(breath)
  const source = ctx.createGain()
  grain.connect(source)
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
  resonance(source, 1120, 9.5, .88)
  const rasp = ctx.createGain()
  grain.connect(rasp)
  friction.connect(rasp)
  resonance(rasp, 2160, 7, .35)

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
    wood.playbackRate.setTargetAtTime(tone.pitch / BASE_HZ, t, .024)
    tremolo.frequency.setTargetAtTime(19 + tone.pitch * .045, t, .04)
    throat.setTargetAtTime(tone.throat, t, .012)
    mouth.setTargetAtTime(tone.mouth, t, .012)
    breath.frequency.setTargetAtTime(tone.throat + 780, t, .018)
    friction.gain.setTargetAtTime(tone.friction, t, .025)
    master.gain.setTargetAtTime(tone.gain, t, .012)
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
