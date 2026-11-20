import { visualRand } from '../game/utils.js'

// 闲甩的两次停手各用一条音轨。掌声的间隙和远处的两下回礼都跟随音频时钟，
// 收声时只需停一个音源，不留定时器。与竹蝉共用 24 kHz 的合成采样率。
const rate = 24000
const tau = Math.PI * 2
export const STREET_LAST_CALL_SECONDS = 5.35

export function streetBuffer(ctx, second) {
  const track = ctx.createBuffer(1, rate * (second ? 7 : 1.5), rate)
  const out = track.getChannelData(0)
  const seed = { visualSeed: 0x2716 }
  const rand = (lo, hi) => visualRand(seed, lo, hi)

  function mix(start, duration, volume, sample) {
    const offset = Math.round(start * rate)
    for (let i = 0; i < duration * rate; i++) {
      const t = i / rate
      out[offset + i] += volume * sample(t, t / duration)
    }
  }

  // 掌心的短促共鸣、指尖稍晚到的拍击，以及巷子里很轻的一次反射。
  const hands = Array.from({ length: 4 }, () => {
    let body = 0
    const hz = rand(790, 1120)
    const palm = new Float32Array(.13 * rate)
    for (let i = 0; i < palm.length; i++) {
      const t = i / rate
      const noise = rand(-1, 1)
      body += .42 * (noise - body)
      palm[i] = (.8 * body + .25 * noise + .23 * Math.sin(t * tau * hz)) * Math.exp(-54 * t)
    }
    return palm
  })
  function clap(at, volume) {
    const palm = hands[Math.floor(rand(0, hands.length))]
    const offset = Math.round(at * rate)
    const fingers = offset + Math.round(.009 * rate)
    const reflection = offset + Math.round(.046 * rate)
    for (let i = 0; i < palm.length; i++) {
      const value = volume * palm[i]
      out[offset + i] += value
      out[fingers + i] += value * .54
      out[reflection + i] += value * .17
    }
  }

  function applause(start, people, count) {
    for (let i = 0; i < people; i++) {
      let at = start + rand(0, .13)
      const pace = rand(.17, .26)
      for (let j = 0; j < count; j++) {
        clap(at, rand(.12, .21) * (1 - .48 * j / count))
        at += pace + rand(-.035, .035)
      }
    }
  }

  function cicada(at, duration, level) {
    let phase = 0
    mix(at, duration, level, (t, u) => {
      const pulse = .54 + .46 * Math.sin(tau * t * (64 - 10 * u))
      phase += tau * (1380 + 110 * pulse + 150 * Math.sin(Math.PI * u) + rand(-470, 470)) / rate
      const voice = Math.sin(phase) + .81 * Math.sin(phase * 2) + .39 * Math.sin(phase * 3) + .4 * rand(-1, 1)
      return voice * pulse * Math.min(1, u * 12, (1 - u) * 4)
    })
  }

  if (!second) {
    applause(0, 5, 4)
    cicada(.63, .65, .033)
    return track
  }

  clap(.07, .31)
  cicada(.58, 1.04, .052)
  // 等树梢收声才喝彩。每个人起声的时机和嗓音略有差别。
  applause(1.91, 8, 5)
  for (let i = 0; i < 6; i++) {
    const hz = rand(205, 375)
    let phase = 0
    mix(1.93 + i * .052, rand(.4, .72), .026, (t, u) => {
      const open = Math.sin(Math.PI * u)
      phase += tau * hz * (1 + .42 * open - .15 * u) / rate
      return open * (Math.sin(phase) + .46 * Math.sin(phase * 2) + .2 * rand(-1, 1))
    })
  }

  // 脚跟先着地，鞋底擦过石板，过了街角只剩一点低响。
  for (let i = 0; i < 7; i++) {
    let grit = 0
    const hz = i % 2 ? 120 : 163
    mix(3.08 + i * .31 + rand(-.034, .034), .24, (i % 2 ? .11 : .16) * .79 ** i, t => {
      grit += .17 * (rand(-1, 1) - grit)
      const heel = Math.sin(tau * t * hz) * Math.exp(-57 * t)
      return heel + 1.38 * grit * Math.exp(-35 * Math.abs(t - .051))
    })
  }
  cicada(STREET_LAST_CALL_SECONDS, .61, .034)
  clap(6.3, .16)
  clap(6.62, .13)
  return track
}
