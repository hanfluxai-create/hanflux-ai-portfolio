/* The /voice orb, sitting on a phone line. One quad, one fragment shader, no library.
   The line carries the voices: a caller's words travel in, the agent's travel out. */
const FRAG = `
precision highp float;
uniform vec2 res; uniform float dpr, t, lvl, agent, ph;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
vec3 hue(float x){
  vec3 sky = vec3(.392,.824,1.), blue = vec3(.039,.518,1.), ind = vec3(.369,.361,.902), vio = vec3(.749,.353,.949);
  x = clamp(x, 0., 1.) * 3.;
  return x < 1. ? mix(sky, blue, x) : x < 2. ? mix(blue, ind, x-1.) : mix(ind, vio, x-2.); }
float wave(float x, float k){
  float d = abs(x), a = lvl * .30 * exp(-d*1.15) * smoothstep(.0, .34, d);
  return a * (sin(d*(17.+k*5.) + ph + k*1.7)*.62 + sin(d*(31.-k*4.) + ph*1.35 + k)*.38) + .004*sin(x*5. + t*.9 + k*2.); }
void main(){
  vec2 p = (gl_FragCoord.xy - .5*res) / res.y;
  float px = 1./res.y, hw = .5*res.x/res.y;
  float R = .285 + .035*lvl*agent + .005*sin(t*1.6);
  float r = length(p), a = atan(p.y, p.x);
  float edge = R + .010*lvl*agent*(sin(a*4. + t*5.) + sin(a*7. - t*6.5)*.6);
  vec4 o = vec4(0.);
  float ex = smoothstep(hw, hw*.35, abs(p.x));
  for (int i = 0; i < 3; i++) {
    float k = float(i), y = wave(p.x, k), dy = (wave(p.x+.004, k) - y) / .004;
    float d = abs(p.y - y) / sqrt(1. + dy*dy);
    float al = smoothstep(1.5*dpr*px, .4*dpr*px, d) * ex * (i == 0 ? 1. : .5*smoothstep(0., .12, lvl));
    vec3 c = hue(.5 + p.x/hw*.55 + k*.08);
    o = vec4(c*al, al) + o*(1.-al);
  }
  float gl = exp(-max(r-R, 0.)*(8.5 - 2.5*lvl*agent)) * (.26 + .30*lvl*agent);
  gl *= smoothstep(.5, .34, abs(p.y));
  vec3 gc = hue(.5 + .5*sin(a + t*.35));
  o = o*(1.-gl*.4) + vec4(gc*gl, gl)*.8;
  float m = smoothstep(edge + px*dpr, edge - px*dpr, r);
  if (m > 0.) {
    vec2 q = p / R; float z = sqrt(max(0., 1. - dot(q, q)));
    vec2 s = q * (1.15 - .4*z);
    float f1 = n(s*1.7 + vec2(t*.16, -t*.11)), f2 = n(s*2.3 - vec2(t*.13, t*.17) + f1*1.8);
    float f = n(s*1.5 + vec2(f2, f1)*(1.5 + .9*lvl*agent) + t*.07);
    vec3 c = hue(smoothstep(.12, .9, f*.8 + .28*q.x - .16*q.y + .12));
    c = mix(c, vec3(1.), .62*smoothstep(.52, .92, f2)*(.5 + .5*z));
    c = mix(c, vec3(1.), .55*pow(1.-z, 2.6));
    float hl = smoothstep(.62, .0, length((q - vec2(-.34, .42))*vec2(1., 1.25)));
    c = mix(c, vec3(1.), .85*hl*hl);
    c -= .10*smoothstep(.2, 1., -q.y)*z*vec3(.6,.5,.1);
    o = vec4(c, 1.)*m + o*(1.-m);
  }
  gl_FragColor = o;
}`
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'

export type Orb = { signal: (level: number, agentSpeaking: boolean) => void }

export function mountOrb(host: HTMLElement): Orb | null {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const prog = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    gl.attachShader(prog, s)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(prog, 0, 'p')
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0)
  const u = Object.fromEntries(['res', 'dpr', 't', 'lvl', 'agent', 'ph'].map((k) => [k, gl.getUniformLocation(prog, k)]))

  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let target = 0, lvl = 0, wantAgent = 1, agent = 1, ph = 0, t = 6, last = 0, raf = 0, seen = true

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(host.clientWidth * dpr)
    canvas.height = Math.round(host.clientHeight * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(u.res, canvas.width, canvas.height)
    gl.uniform1f(u.dpr, dpr)
    draw()
  }
  const draw = () => {
    gl.uniform1f(u.t, t)
    gl.uniform1f(u.lvl, lvl)
    gl.uniform1f(u.agent, agent)
    gl.uniform1f(u.ph, ph)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    t += dt
    lvl += (target - lvl) * Math.min(1, dt * (target > lvl ? 16 : 7))
    agent += (wantAgent - agent) * Math.min(1, dt * 8)
    ph += dt * (agent > 0.5 ? -11 : 11)
    draw()
    raf = running() ? requestAnimationFrame(tick) : 0
  }
  // Still for people who asked for less motion, unless they started the call themselves.
  const running = () => seen && !document.hidden && (!calm.matches || target > 0 || lvl > 0.01)
  const wake = () => {
    if (raf || !running()) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(raf)
    seen = false
    canvas.remove()
    host.classList.remove('gl')
  })
  host.append(canvas)
  host.classList.add('gl')
  new ResizeObserver(size).observe(host)
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake() }).observe(host)
  document.addEventListener('visibilitychange', wake)
  calm.addEventListener('change', wake)
  size()
  wake()
  return {
    signal(level, agentSpeaking) {
      target = level
      wantAgent = agentSpeaking ? 1 : 0
      wake()
    },
  }
}
