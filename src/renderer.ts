import { Matrix4 } from 'three'
import { rooms, type Room } from './collection'
import { clamp } from './ui'

export const W = 1672,
  H = 941,
  X = W / 2,
  Y = H / 2
export const step = (2 * Math.PI) / rooms.length
export const focal = X / Math.tan(step / 2)

// A calibrated perspective texture. The third coordinate is reciprocal
// depth, so lines on the ceiling and floor stay straight during a camera turn.
export function roomMesh(room: Room) {
  const vertices: number[] = []
  type Vertex = [number, number, number]
  function face(...points: Vertex[]) {
    for (let i = 1; i + 1 < points.length; i++) vertices.push(...points[0], ...points[i], ...points[i + 1])
  }
  const [l, t, r, b] = room.bounds
  const kl = X / (X - l),
    kr = X / (r - X)
  const tl: Vertex = [l, t, 1],
    tr: Vertex = [r, t, 1],
    bl: Vertex = [l, b, 1],
    br: Vertex = [r, b, 1]
  const lt: Vertex = [0, Y + (t - Y) * kl, kl],
    lb: Vertex = [0, Y + (b - Y) * kl, kl]
  const rt: Vertex = [W, Y + (t - Y) * kr, kr],
    rb: Vertex = [W, Y + (b - Y) * kr, kr]
  const top = (u: number): Vertex => [u, -1250, (Y + 1250) / (Y - t)]
  const base = (u: number): Vertex => [u, H + 1250, (Y + 1250) / (b - Y)]
  face(top(0), top(W), rt, tr, tl, lt)
  face(base(0), base(W), rb, br, bl, lb)
  face(lt, tl, bl, lb)
  face(tr, rt, rb, br)
  face(tl, tr, br, bl)
  // A lifted frame with a bevel and recessed canvas.
  const rim = (rect: number[], depth: number): Vertex[] => {
    const [x, y, right, bottom] = rect
    return [
      [x, y, depth],
      [right, y, depth],
      [right, bottom, depth],
      [x, bottom, depth],
    ]
  }
  const band = (outer: Vertex[], inner: Vertex[]) => {
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4
      face(outer[i], outer[next], inner[next], inner[i])
    }
  }
  const edge = room.frame.map((v, i) => v + (i < 2 ? -3 : 3))
  const lip = room.canvas.map((v, i) => v + (i < 2 ? -3 : 3))
  const frame = rim(room.frame, 1.062)
  const inner = rim(lip, 1.062)
  const canvas = rim(room.canvas, 1.045)
  band(rim(edge, 1), frame)
  band(frame, inner)
  band(inner, canvas)
  face(...canvas)
  return new Float32Array(vertices)
}

export const vertex = `#version 300 es
layout(location=0) in vec3 plane;
uniform mat4 projection;
uniform vec2 viewport;
out vec2 coord;
void main(){
  vec4 position = projection * vec4(plane.x-836.,470.5-plane.y,-${focal},plane.z);
  gl_Position = vec4((position.xy*2.0/viewport-position.w)*vec2(1.,-1.),0.,position.w);
  coord = plane.xy / vec2(1672.,941.);
}`

export const fragment = `#version 300 es
precision highp float;
uniform sampler2D atlas;
uniform float turn;
uniform float movement;
uniform vec4 frame;
in vec2 coord;
out vec4 color;
void main(){
  vec2 uv = clamp(coord,0.,1.);
  float extra = abs(coord.y-uv.y);
  uv.y += (coord.y<0. ? 1. : -1.)*extra*.128;
  vec3 texel=texture(atlas,uv).rgb;
  // Grazing light on the gilding and the varnished floor.
  vec2 d=min(coord-frame.xy,frame.zw-coord)*vec2(1.777,1.);
  float edge=min(d.x,d.y);
  float gilding=step(0.,edge)*(1.-smoothstep(.016,.047,edge));
  float sweep=1.-smoothstep(.0,.24,abs(uv.x-.5-movement*.33+uv.y*.11));
  float gloss=gilding*sweep*.22+smoothstep(.8,.98,coord.y)*movement*(uv.x-.5)*.3;
  texel+=texel*texel*gloss*vec3(1.,.93,.72);
  float seam=smoothstep(.012,.126,min(uv.x,1.-uv.x));
  float light=mix(1.,seam,turn)*(1.-smoothstep(.00,.35,extra));
  color=vec4(mix(vec3(.04,.026,.019),texel,light),1.);
}`

type Surface = { image: HTMLImageElement; map?: WebGLTexture }
const smallDevice = matchMedia('(pointer:coarse), (max-width: 900px)').matches
export const resolution = (w: number, h: number, dpr: number, compact: boolean) => {
  const scale = Math.min(
    dpr,
    compact ? 1.8 : 2,
    Math.sqrt((compact ? 950000 : 3200000) / (w * h)),
    3840 / Math.max(w, h),
  )
  return [Math.max(1, Math.floor(w * scale)), Math.max(1, Math.floor(h * scale))]
}

function device(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    depth: false,
    antialias: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'low-power',
  })
  if (!gl) return null
  function compile(type: number, source: string) {
    const shader = gl!.createShader(type)!
    gl!.shaderSource(shader, source)
    gl!.compileShader(shader)
    return shader
  }
  const program = gl.createProgram()!
  for (const shader of [compile(gl.VERTEX_SHADER, vertex), compile(gl.FRAGMENT_SHADER, fragment)]) {
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const projection = uniform('projection'),
    viewport = uniform('viewport'),
    turn = uniform('turn'),
    movement = uniform('movement'),
    frame = uniform('frame')
  const geometry = rooms.map((room) => {
    const mesh = roomMesh(room)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW)
    return { buffer, count: mesh.length / 3 }
  })
  gl.enableVertexAttribArray(0)
  gl.clearColor(0.04, 0.026, 0.019, 1)
  const matrix = new Float32Array(16)
  return {
    clear(w: number, h: number) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(viewport, w, h)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    free(texture: Surface) {
      if (texture.map) gl.deleteTexture(texture.map)
    },
    draw(texture: Surface, index: number, mvp: Matrix4, offset: number, travel: number) {
      if (!texture.map) {
        texture.map = gl.createTexture()!
        gl.bindTexture(gl.TEXTURE_2D, texture.map)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture.image)
      } else gl.bindTexture(gl.TEXTURE_2D, texture.map)
      const { buffer, count } = geometry[index]
      const [l, t, r, b] = rooms[index].frame
      gl.uniform4f(frame, l / W, t / H, r / W, b / H)
      gl.uniform1f(turn, clamp((Math.abs(offset) - 0.008) * 7, 0, 1))
      gl.uniform1f(movement, travel)
      matrix.set(mvp.elements)
      gl.uniformMatrix4fv(projection, false, matrix)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLES, 0, count)
    },
  }
}

export function renderer(container: HTMLElement, wake: () => void) {
  let canvas = document.createElement('canvas')
  const ready = new Map<string, Surface>()
  const waiting = new Map<string, HTMLImageElement>()
  const folder = smallDevice ? 'mobile' : 'gallery'
  let gpu: ReturnType<typeof device> = null
  let flat: CanvasRenderingContext2D | null = null
  let width = 0,
    height = 0
  let sizedAt = 0
  // A lost graphics context should degrade gracefully, without a page refresh.
  function fallback() {
    gpu = null
    sizedAt = 0
    for (const item of ready.values()) item.map = undefined
    canvas.width = canvas.height = 1
    canvas = document.createElement('canvas')
    container.replaceChildren(canvas)
    flat = canvas.getContext('2d', { alpha: false })
    wake()
  }
  container.replaceChildren(canvas)
  try {
    gpu = device(canvas)
  } catch {
    gpu = null
  }
  if (!gpu) fallback()
  else canvas.addEventListener('webglcontextlost', fallback, { once: true })

  function load(path: string) {
    if (ready.has(path) || waiting.has(path)) return
    const img = new Image()
    waiting.set(path, img)
    img.decoding = 'async'
    img.onload = () => {
      if (waiting.get(path) !== img) return
      waiting.delete(path)
      ready.set(path, { image: img })
      wake()
    }
    img.onerror = () => {
      if (waiting.get(path) === img) waiting.delete(path)
    }
    img.src = path
  }
  const path = (i: number, dir = folder) => '/' + dir + '/' + rooms[i].id + '.webp'
  // Tiny previews cover intermediate rooms even while a full texture downloads.
  load(path(0))
  for (let i = 0; i < rooms.length; i++) load(path(i, 'preview'))
  function prepare(index: number) {
    const current = path(index)
    // A rapid reversal may return to a cached room with a previous load in flight.
    for (const [url, img] of waiting)
      if (!url.startsWith('/preview/') && url !== current) {
        waiting.delete(url)
        img.onload = img.onerror = null
        img.removeAttribute('src')
      }
    if (ready.has(current)) {
      const data = ready.get(current)!
      ready.delete(current)
      ready.set(current, data)
      return
    }
    const full = Array.from(ready.keys()).filter((p) => !p.startsWith('/preview/'))
    while (full.length >= 2) {
      const stale = full.shift()!
      gpu?.free(ready.get(stale)!)
      ready.delete(stale)
    }
    load(current)
  }
  return {
    prepare,
    begin(w: number, h: number) {
      // Keep the backing buffer stable as Safari's address bar slides in and out.
      // The projection still tracks the actual viewport on every frame.
      const resize = !smallDevice || !sizedAt || width !== w || Math.abs(sizedAt - h) > sizedAt * 0.23
      width = w
      height = h
      const [cw, ch] = resolution(w, h, devicePixelRatio, smallDevice)
      if (resize) {
        sizedAt = h
        // Shrink first so rotating a portrait screen never allocates a square buffer.
        if (canvas.height > ch) canvas.height = ch
        if (canvas.width !== cw) canvas.width = cw
        if (canvas.height < ch) canvas.height = ch
      }
      if (gpu) gpu.clear(w, h)
      else if (flat) {
        flat.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
        flat.fillStyle = '#0b0705'
        flat.fillRect(0, 0, w, h)
      }
    },
    draw(i: number, mvp: Matrix4, offset: number, travel: number, span: number, rise: number, sy: number) {
      const texture = ready.get(path(i)) ?? ready.get(path(i, 'preview'))
      if (!texture) return
      if (gpu) gpu.draw(texture, i, mvp, offset, travel)
      else if (flat) {
        const alpha = clamp(1 - Math.abs(offset), 0, 1)
        const w = (W * width) / span,
          h = (H * height) / rise
        const x = (width - w) / 2 + offset * width * 0.4
        const y = sy - h / 2
        flat.globalAlpha = alpha
        flat.drawImage(texture.image, x, y, w, h)
        // Carry the ceiling and parquet into the portrait margins without
        // allocating another image or applying a full-screen blur.
        if (y > 0 || y + h < height) {
          flat.save()
          flat.translate(x, y)
          flat.scale(1, -1)
          const edge = Math.max(1, Math.round(texture.image.height * 0.06))
          if (y > 0) flat.drawImage(texture.image, 0, 0, texture.image.width, edge, 0, 0, w, y)
          if (y + h < height)
            flat.drawImage(
              texture.image,
              0,
              texture.image.height - edge,
              texture.image.width,
              edge,
              0,
              y - height,
              w,
              height - y - h,
            )
          flat.restore()
        }
        flat.globalAlpha = 1
      }
    },
  }
}
