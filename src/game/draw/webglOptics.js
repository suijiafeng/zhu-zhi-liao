// 零依赖原生 WebGL 实时光学嫁接层：
// 1. renderWebGLWater：直接采样当前活水乡的岸景与天空，用 GPU 多层法线波纹与雨滴涟漪做逐像素物理折射倒影；
// 2. renderWebGLBloom：提取真实亮源（窗灯、灯笼、月光、闪电、萤火虫、日光），叠合柔光 Bloom 与日光大气微束。
// 任何不支持 WebGL 或服务端测试环境均自动返回 false，无感回退到原 Canvas 2D 路径。

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const WATER_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMirror;
uniform vec2 uSize;
uniform float uTime;
uniform float uWaveTime;
uniform float uTravel;
uniform float uChop;
uniform float uWind;
uniform float uRain;
uniform float uDarkness;
uniform float uTwilight;
uniform float uSunX;
uniform float uSunVis;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float waveHeight(vec2 uv, float z) {
  float persp = mix(3.4, 1.0, pow(z, 0.72));
  float flow = uTravel * 0.0045;
  vec2 p1 = vec2(uv.x * 13.0 * persp - flow, z * 24.0 - uWaveTime * 0.72);
  vec2 p2 = vec2(uv.x * 25.0 * persp + flow * 0.65, z * 44.0 + uWaveTime * 0.96);
  float w1 = noise(p1) * 0.62 + noise(p1 * 2.13 + vec2(7.3, 4.1)) * 0.28;
  float w2 = noise(p2) * 0.42;
  float swell = sin(sqrt(z * 160.0 + 16.0) * 4.2 - uWaveTime * 1.9 + uv.x * 8.0) * 0.16;
  return w1 + w2 + swell;
}

void main() {
  // vUv.y = 1 紧贴对岸水线，vUv.y = 0 为近水底沿；z = 0..1 表示离岸深度。
  float z = clamp(1.0 - vUv.y, 0.0, 1.0);
  float eps = 0.008;
  float h0 = waveHeight(vUv, z);
  float hx = waveHeight(vUv + vec2(eps, 0.0), z) - h0;
  float hy = waveHeight(vUv, min(1.0, z + eps)) - h0;

  // 雨天水面同心雨滴折射涟漪
  if (uRain > 0.03) {
    vec2 rp = vec2(vUv.x * 34.0, z * 20.0);
    vec2 cell = floor(rp);
    vec2 f = fract(rp) - 0.5;
    float rnd = hash21(cell);
    float age = fract(uTime * (0.95 + rnd * 0.55) + rnd * 19.0);
    float d = length(f);
    float ring = sin((d - age * 0.48) * 32.0) * exp(-d * 7.2) * (1.0 - age) * smoothstep(0.0, 0.08, age);
    vec2 dir = f / max(0.001, d);
    hx += dir.x * ring * 0.16 * uRain;
    hy += dir.y * ring * 0.22 * uRain;
  }

  float amp = clamp(uChop, 0.35, 2.2);
  float dx = hx * (0.018 + 0.055 * z) * amp + uWind * 0.0025 * z * sin(uWaveTime * 2.0 + z * 14.0);
  float dy = hy * (0.045 + 0.13 * z) * amp;

  // uMirror 纹理底部 (y=0) 是岸线，顶部 (y=1) 是高空，因此 refY = z 精准镜像对岸建筑与天空。
  vec2 refUv = clamp(vec2(vUv.x + dx, z + dy), vec2(0.002), vec2(0.998));
  vec2 refUv2 = clamp(vec2(vUv.x - dx * 0.45, z + dy * 1.45 + 0.004 * z), vec2(0.002), vec2(0.998));
  vec3 c1 = texture2D(uMirror, refUv).rgb;
  vec3 c2 = texture2D(uMirror, refUv2).rgb;
  vec3 refl = mix(c1, c2, 0.34);

  // 夜晚暖色灯火倒影在波峰拉出更通透的纵深曳影
  float lum = dot(refl, vec3(0.299, 0.587, 0.114));
  float warmLamp = clamp((refl.r - refl.b) * 2.4 * smoothstep(0.45, 0.85, lum), 0.0, 1.0) * uDarkness;

  // 岸脚接触微影（石墙与桥脚贴水处自然加深一毫米）
  float shoreAO = mix(0.82, 1.0, smoothstep(0.0, 0.055, z));
  refl *= shoreAO;

  // 波峰细碎光学微光（随太阳/月光方位与真实波面法线闪烁）
  float sunSpread = 0.06 + 0.16 * z;
  float sunBand = exp(-pow((vUv.x - uSunX) / sunSpread, 2.0)) * uSunVis * (1.0 - uRain * 0.85);
  float glint = pow(clamp(1.0 - abs(hx * 7.5 - 0.1), 0.0, 1.0), 12.0) * smoothstep(0.015, 0.11, abs(hy * 4.5));
  vec3 glintCol = mix(vec3(1.0, 0.97, 0.84), vec3(1.0, 0.72, 0.42), uTwilight);
  glintCol = mix(glintCol, vec3(0.76, 0.90, 1.0), uDarkness);
  refl += glintCol * glint * sunBand * (0.42 + 0.25 * z);

  // 物理菲涅尔透明度：近岸倒影清透锐利，远水柔和融入河底季节水色；亮灯倒影保留更久。
  float alpha = clamp(0.86 * exp(-z * 2.85) + warmLamp * 0.42 * (1.0 - z * 0.65) + glint * sunBand * 0.32, 0.0, 0.94);
  gl_FragColor = vec4(refl * alpha, alpha);
}
`

const BLOOM_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uFrame;
uniform vec2 uTexel;
uniform vec2 uSunUv;
uniform float uSunVis;
uniform float uDarkness;
uniform float uTwilight;
uniform float uCloudCover;
uniform float uFog;
uniform float uLightning;
uniform float uShoreUvY;

vec3 extractBright(vec2 uv) {
  vec3 c = texture2D(uFrame, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  // 夜晚对暖色窗灯、灯笼与萤火虫略降阈值，白天只提取真正强高光（太阳、波光、闪电）。
  float warm = clamp((c.r - c.b) * 1.4, 0.0, 1.0);
  float thresh = mix(0.85, 0.54 - warm * 0.12, uDarkness);
  float soft = smoothstep(thresh, thresh + 0.22, lum);
  return c * soft;
}

void main() {
  // 多半径星形采样实现柔和宽域光学柔辉（Bloom），完全不糊掉原画线条。
  vec3 b = extractBright(vUv) * 0.22;
  vec2 d1 = uTexel * 2.2;
  vec2 d2 = uTexel * 5.4;
  vec2 d3 = uTexel * 10.5;

  b += (extractBright(vUv + vec2(d1.x, 0.0)) + extractBright(vUv - vec2(d1.x, 0.0))
      + extractBright(vUv + vec2(0.0, d1.y)) + extractBright(vUv - vec2(0.0, d1.y))) * 0.11;
  b += (extractBright(vUv + vec2(d2.x, d2.y)) + extractBright(vUv + vec2(-d2.x, d2.y))
      + extractBright(vUv + vec2(d2.x, -d2.y)) + extractBright(vUv + vec2(-d2.x, -d2.y))) * 0.075;
  b += (extractBright(vUv + vec2(d3.x, 0.0)) + extractBright(vUv - vec2(d3.x, 0.0))
      + extractBright(vUv + vec2(0.0, d3.y)) + extractBright(vUv - vec2(0.0, d3.y))) * 0.045;

  float bloomGain = mix(0.26, 0.56, uDarkness) + uTwilight * 0.14 + uLightning * 0.25;
  vec3 outCol = b * bloomGain;

  // 日光 Mie 大气前向散射与极柔和丁达尔微束（仅晴朗/微雾白天与晨昏显现）
  if (uSunVis > 0.05 && uDarkness < 0.85) {
    vec2 aspect = vec2(uTexel.y / max(0.0001, uTexel.x), 1.0);
    vec2 sd = (vUv - uSunUv) * aspect;
    float dist = length(sd);
    float skyWeight = smoothstep(uShoreUvY - 0.08, uShoreUvY + 0.16, vUv.y);
    float scatter = exp(-dist * 2.6) * (0.14 + uTwilight * 0.12 + uFog * 0.08) * skyWeight;
    float ang = atan(sd.y, sd.x);
    float rays = pow(0.5 + 0.5 * sin(ang * 6.0 + 0.4), 5.0) * exp(-dist * 1.9) * 0.065 * skyWeight;
    vec3 sunCol = mix(vec3(1.0, 0.96, 0.84), vec3(1.0, 0.68, 0.36), uTwilight);
    float dayFactor = uSunVis * (1.0 - uDarkness * 0.88) * (1.0 - uCloudCover * 0.55);
    outCol += sunCol * (scatter + rays) * dayFactor;
  }

  gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), 1.0);
}
`

function compile(gl, type, src) {
  const sh = gl.createShader(type)
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh)
    return null
  }
  return sh
}

function link(gl, vsSrc, fsSrc) {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSrc)
  const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc)
  if (!vs || !fs) return null
  const prog = gl.createProgram()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function makeTexture(gl) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  return tex
}

function createWaterContext() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl || typeof gl.VERTEX_SHADER !== 'number' || typeof gl.createShader !== 'function') return null
  const prog = link(gl, VERT, WATER_FRAG)
  if (!prog) return null
  const strip = document.createElement('canvas')
  const stripCtx = strip.getContext('2d', { alpha: false })
  if (!stripCtx) return null

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

  const tex = makeTexture(gl)
  const names = ['uMirror', 'uSize', 'uTime', 'uWaveTime', 'uTravel', 'uChop', 'uWind', 'uRain', 'uDarkness', 'uTwilight', 'uSunX', 'uSunVis']
  const u = Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)]))
  const aPos = gl.getAttribLocation(prog, 'aPos')
  return { canvas, gl, prog, strip, stripCtx, quad, tex, u, aPos }
}

function createBloomContext() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
  if (!gl || typeof gl.VERTEX_SHADER !== 'number' || typeof gl.createShader !== 'function') return null
  const prog = link(gl, VERT, BLOOM_FRAG)
  if (!prog) return null

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

  const tex = makeTexture(gl)
  const names = ['uFrame', 'uTexel', 'uSunUv', 'uSunVis', 'uDarkness', 'uTwilight', 'uCloudCover', 'uFog', 'uLightning', 'uShoreUvY']
  const u = Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)]))
  const aPos = gl.getAttribLocation(prog, 'aPos')
  return { canvas, gl, prog, quad, tex, u, aPos }
}

const waterCache = new WeakMap()
const bloomCache = new WeakMap()

export function renderWebGLWater(ctx, scene, depth, t, waveTime, chop, travel) {
  let state = waterCache.get(ctx)
  if (state === undefined) {
    state = createWaterContext()
    waterCache.set(ctx, state)
  }
  if (!state) return false

  const { w, h, shore, darkness = 0, rain = 0, sun, windSpeed = 0 } = scene
  const { canvas, gl, prog, strip, stripCtx, quad, tex, u, aPos } = state
  const sy = ctx.canvas.height / Math.max(1, h)
  const outW = Math.max(1, Math.min(ctx.canvas.width, 1440))
  const outH = Math.max(1, Math.min(Math.ceil(depth * sy), 540))
  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW
    canvas.height = outH
  }
  const stripW = Math.max(1, Math.min(ctx.canvas.width, 1024))
  const stripH = Math.max(1, Math.min(Math.ceil(depth * sy), 420))
  if (strip.width !== stripW || strip.height !== stripH) {
    strip.width = stripW
    strip.height = stripH
  }

  // 把主画布岸线以上（天空、云、20年演变屋宇、桥客、摇椅、桃树与窗灯）拷入采样条。
  const srcY = Math.max(0, (shore - depth) * sy)
  const srcH = Math.max(1, Math.min(ctx.canvas.height - srcY, depth * sy))
  stripCtx.drawImage(ctx.canvas, 0, srcY, ctx.canvas.width, srcH, 0, 0, stripW, stripH)

  gl.viewport(0, 0, outW, outH)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, strip)
  gl.uniform1i(u.uMirror, 0)

  const twilight = 4 * darkness * (1 - darkness)
  gl.uniform2f(u.uSize, outW, outH)
  gl.uniform1f(u.uTime, t)
  gl.uniform1f(u.uWaveTime, waveTime)
  gl.uniform1f(u.uTravel, travel)
  gl.uniform1f(u.uChop, chop)
  gl.uniform1f(u.uWind, windSpeed)
  gl.uniform1f(u.uRain, rain)
  gl.uniform1f(u.uDarkness, darkness)
  gl.uniform1f(u.uTwilight, twilight)
  gl.uniform1f(u.uSunX, sun ? sun.x / Math.max(1, w) : 0.5)
  gl.uniform1f(u.uSunVis, sun?.visibility ?? 0)

  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

  ctx.save()
  ctx.globalAlpha = 1
  ctx.drawImage(canvas, 0, 0, w, depth)
  ctx.restore()
  return true
}

export function renderWebGLBloom(ctx, scene) {
  let state = bloomCache.get(ctx)
  if (state === undefined) {
    state = createBloomContext()
    bloomCache.set(ctx, state)
  }
  if (!state) return false

  const { w, h, shore, darkness = 0, cloudCover = 0, fog = 0, sun, natural, lightning = 0 } = scene
  const { canvas, gl, prog, quad, tex, u, aPos } = state
  const outW = Math.max(1, Math.min(Math.round(ctx.canvas.width * 0.5), 960))
  const outH = Math.max(1, Math.min(Math.round(ctx.canvas.height * 0.5), 540))
  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW
    canvas.height = outH
  }

  gl.viewport(0, 0, outW, outH)
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas)
  gl.uniform1i(u.uFrame, 0)

  const twilight = 4 * darkness * (1 - darkness)
  gl.uniform2f(u.uTexel, 1 / outW, 1 / outH)
  gl.uniform2f(u.uSunUv, sun ? sun.x / Math.max(1, w) : 0.5, sun ? 1 - sun.y / Math.max(1, h) : 0.8)
  gl.uniform1f(u.uSunVis, sun?.visibility ?? 0)
  gl.uniform1f(u.uDarkness, darkness)
  gl.uniform1f(u.uTwilight, twilight)
  gl.uniform1f(u.uCloudCover, cloudCover)
  gl.uniform1f(u.uFog, fog)
  gl.uniform1f(u.uLightning, natural?.lightning?.glare ?? lightning)
  gl.uniform1f(u.uShoreUvY, 1 - shore / Math.max(1, h))

  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = 0.85
  ctx.drawImage(canvas, 0, 0, w, h)
  ctx.restore()
  return true
}
