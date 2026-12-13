import { Matrix4 } from 'three'
import { rooms, wrap } from './collection'
import { clamp } from './ui'
import { halls } from './architecture'
import { bay, entry, doorHalf, lintel, X, Y } from './plan'
import { fit } from './walk'

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 material;
uniform mat4 projection;
out vec3 p;
out vec4 surface;
void main(){
 gl_Position=projection*vec4(position,1.);
 p=position;
 surface=material;
}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D atlas;
uniform vec4 hall;
uniform vec3 eye;
uniform float wing;
in vec3 p;
in vec4 surface;
out vec4 color;
float mirrored(float n){return 1.-abs(mod(n,2.)-1.);}
void main(){
 float kind=surface.z, k=surface.w, H=hall.z, ref=hall.w;
 vec2 uv=surface.xy;
 float wall=min(hall.y-p.x,p.x-hall.x);
 float door=1.-smoothstep(180.,335.,abs(p.z-660.));
 float lengthwise = 1.-smoothstep(0.,395.,abs(hall.y-p.x));
 if(kind>4.5){
   float scale=1150./max(150.,-p.z);
   float edge=abs(p.x)*scale;
   float u = edge<836. ? edge : 836.-94.*mirrored((edge-836.)/145.);
   uv=vec2(836.+sign(p.x)*u,470.5+(ref-p.y)*min(scale,1.49));
   k*=1.-.6*smoothstep(-835.,-390.,p.z);
 }else if(kind>2.5){
   // Reproject the original parquet and ceiling onto horizontal planes.
   // Continue the material in world coordinates outside the reference frustum.
   bool floorPlane=kind<3.5;
   float rise=floorPlane?ref:H-ref;
   float reach=1150.*rise/470.5;
   float scale=1150./max(reach,-p.z);
   float over=max(0.,p.z+reach);
   float tile=mirrored(over/(floorPlane?260.:425.));
   float across=836.+p.x*scale;
   float h=rise*scale-tile*(470.5-rise)*.78;
   // Keep the chandelier in the centre of the Blue Salon.
   if(!floorPlane && abs(H-687.)<.5){
      across-=smoothstep(0.,148.,over)*292.;
      k*=1.-.48*smoothstep(0.,120.,over);
   }
   uv=vec2(mirrored(across/1672.)*1672.,470.5+(floorPlane?h:-h));
   float fade=smoothstep(0.,460.,over);
   k*=mix(1.,floorPlane?.74:.53,fade);
   k*=.58+.42*smoothstep(0.,114.,wall+door*230.);
   k*=.7+.3*smoothstep(0.,120.,990.-p.z);
   if(floorPlane){
      float reflected=.5+.5*cos(p.z*.00952);
      k+=lengthwise*(.26*reflected+.51*door);
      k*=1.-.35*smoothstep(0.,92.,p.x-hall.y);
   }
 }else if(wing>.5){
   uv=vec2(uv.x/1980.,(uv.y-hall.w-470.5+H)/H);
   k*=.73+.27*smoothstep(0.,51.,p.y);
 }
 if(wing<.5)uv/=vec2(1672.,941.);
 vec3 texel=texture(atlas,clamp(uv,.0004,.9996)).rgb;
 if(kind>1.5 && kind<2.5){
    vec3 v=normalize(eye-p);
    float sheen=1.-smoothstep(.015,.29,abs(mix(v.x,v.z,wing)-.22*v.y));
    k+=.14*sheen;
 }
 if(kind>2.5 && kind<3.5){
   float beam=lengthwise*door*.09;
   texel+=vec3(1.,.79,.55)*beam;
 }
 color=vec4(texel*k,1.);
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
    depth: true,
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
    eye = uniform('eye'),
    wing = uniform('wing'),
    hall = uniform('hall')
  function make(mesh: Float32Array) {
    const buffer = gl!.createBuffer()
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer)
    gl!.bufferData(gl!.ARRAY_BUFFER, mesh, gl!.STATIC_DRAW)
    return { buffer, count: mesh.length / 7 }
  }
  const geometry = halls.map((space) => [make(space.front), make(space.wing)])
  gl.enableVertexAttribArray(0)
  gl.enableVertexAttribArray(1)
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  gl.clearColor(0.045, 0.029, 0.021, 1)
  const matrix = new Float32Array(16)
  return {
    clear() {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    },
    free(texture: Surface) {
      if (texture.map) gl.deleteTexture(texture.map)
    },
    draw(texture: Surface, index: number, side: number, mvp: Matrix4, camera: Matrix4) {
      if (!texture.map) {
        texture.map = gl.createTexture()!
        gl.bindTexture(gl.TEXTURE_2D, texture.map)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture.image)
      } else gl.bindTexture(gl.TEXTURE_2D, texture.map)
      const { buffer, count } = geometry[index][side]
      const { L, R, H, eye: ref } = halls[index]
      const a = camera.elements
      gl.uniform3f(eye, a[12], a[13], a[14])
      gl.uniform4f(hall, L, R, H, ref)
      gl.uniform1f(wing, side)
      matrix.set(mvp.elements)
      gl.uniformMatrix4fv(projection, false, matrix)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0)
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12)
      gl.drawArrays(gl.TRIANGLES, 0, count)
    },
  }
}

export function renderer(container: HTMLElement, wake: () => void) {
  let canvas = document.createElement('canvas')
  const ready = new Map<string, Surface>()
  const waiting = new Map<string, HTMLImageElement>()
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
  const path = (i: number, side: number, small = false) => {
    const dir = side
      ? small
        ? 'draft'
        : smallDevice
          ? 'compact'
          : 'wings'
      : small
        ? 'preview'
        : smallDevice
          ? 'mobile'
          : 'gallery'
    return '/' + dir + '/' + rooms[i].id + '.webp'
  }
  const full = new Set<string>()
  let last = ''
  // Two detailed maps are sufficient, even inside a doorway. Prepare the
  // adjoining room as soon as the last painting is approached.
  function prepare(stop: number) {
    const i = wrap(Math.floor(stop / 3)),
      n = wrap(i + 1)
    const s = wrap(stop, 3)
    const key = i + ':' + (s >= 1.69 ? 'exit' : 'room')
    if (key === last) return
    last = key
    const wanted = s >= 1.69 ? [path(i, 1), path(n, 0)] : [path(i, 0), path(i, 1)]
    for (const url of full) {
      if (wanted.includes(url)) continue
      const item = ready.get(url)
      if (item) {
        gpu?.free(item)
        ready.delete(url)
      }
      const img = waiting.get(url)
      if (img) {
        waiting.delete(url)
        img.onload = img.onerror = null
        img.removeAttribute('src')
      }
      full.delete(url)
    }
    for (const url of wanted) {
      full.add(url)
      load(url)
    }
  }
  function texture(i: number, side: number) {
    return ready.get(path(i, side)) ?? ready.get(path(i, side, true))
  }
  load(path(0, 0, true))
  prepare(0)
  for (let i = 0; i < rooms.length; i++) {
    load(path(i, 0, true))
    load(path(i, 1, true))
  }
  const projected = new Matrix4(),
    localCamera = new Matrix4()
  function drawRoom(i: number, view: Matrix4, camera: Matrix4) {
    for (let part = 0; part < 2; part++) {
      const img = texture(i, part)
      if (img) gpu!.draw(img, i, part, view, camera)
    }
  }
  // The software path uses the same stops. Reveal the next gallery inside
  // a clipped opening, then expand it past the viewport without extra canvases.
  function flatWalk(ctx: CanvasRenderingContext2D, stop: number, w: number, h: number, sy: number) {
    const i = wrap(Math.floor(stop / 3)),
      local = wrap(stop, 3),
      slot = Math.floor(local),
      t = local - slot
    const next = wrap(i + 1),
      room = halls[i]
    const ease = (v: number) => {
      v = clamp(v, 0, 1)
      return v * v * (3 - 2 * v)
    }
    const mix = (a: number, b: number, f: number) => a + (b - a) * f
    const first = fit(i, 0, w, h),
      second = fit(i, 1, w, h),
      third = fit(i, 2, w, h),
      dest = fit(next, 0, w, h)
    function sheet(index: number, side: number, x: number, y: number, sx: number, sy: number) {
      const image = texture(index, side)?.image
      if (!image) return
      const W = (side ? bay * 3 : 1672) * sx,
        H = (side ? halls[index].H : 941) * sy
      const edge = Math.max(1, Math.round(image.height * 0.05))
      if (y > 0) ctx.drawImage(image, 0, 0, image.width, edge, x, 0, W, y + 0.5)
      if (y + H < h)
        ctx.drawImage(image, 0, image.height - edge, image.width, edge, x, y + H - 0.5, W, h - y - H + 1)
      ctx.drawImage(image, x, y, W, H)
    }
    if (slot === 0 && !t) {
      sheet(i, 0, w / 2 - X * first.sx, sy - Y * first.sy, first.sx, first.sy)
      return
    }
    const door = slot === 2
    const pan = door ? ease(t / 0.39) : 0
    const threshold = door ? ease((t - 0.25) / 0.43) : 0
    const limit = Math.max(w / (doorHalf * 2), h / (lintel - room.eye), h / room.eye)
    const sideScale = door
      ? mix(third.sx, limit, threshold)
      : slot === 1
        ? mix(second.sx, third.sx, t)
        : second.sx
    const shift = slot === 0 ? (1 - t) * (w * 0.72 + bay * 0.5 * second.sx) : 0
    const at = slot === 0 ? -bay : slot === 1 ? bay * (t - 1) : pan * bay
    const x = w * 0.5 + shift - (entry + at) * sideScale
    const portal = x + (entry + bay) * sideScale,
      top = sy - (lintel - room.eye) * sideScale
    // Give the first bay a continuous corner with the front wall.
    if (x > 0) {
      const sx = slot === 0 ? first.sx : Math.max(first.sx, x / (2 * X))
      const edge = slot === 0 ? Math.max(x, w / 2 + X * sx - w * t) : x
      sheet(i, 0, edge - 2 * X * sx, sy - Y * first.sy, sx, first.sy)
    }
    const right = x + bay * 3 * sideScale
    if (threshold < 1) {
      sheet(i, 1, x, sy - (room.H - room.eye) * sideScale, sideScale, sideScale)
      if (right < w) {
        const img = texture(i, 1)?.image
        if (img)
          ctx.drawImage(
            img,
            img.width * 0.955,
            0,
            img.width * 0.045,
            img.height,
            right - 0.5,
            0,
            w - right + 0.5,
            h,
          )
      }
    }
    if (portal - doorHalf * sideScale < w) {
      ctx.save()
      if (threshold < 1) {
        ctx.beginPath()
        ctx.rect(portal - doorHalf * sideScale, top, 2 * doorHalf * sideScale, lintel * sideScale)
        ctx.clip()
      }
      const f = ease((t - 0.33) / 0.67)
      const near = Math.max(0.56, Math.min(0.88, 0.52 + threshold * 0.42))
      const sx = Math.max(
        Math.min(w / 2, doorHalf * sideScale) / X,
        door ? dest.sx * mix(near, 1, f) : dest.sx * 0.56,
      )
      const yy = door ? dest.sy * mix(near, 1, f) : dest.sy * 0.56
      sheet(next, 0, portal - X * sx, sy - Y * yy, sx, yy)
      ctx.restore()
    }
  }
  return {
    get flat() {
      return !gpu
    },
    draw(stop: number, w: number, h: number, view: Matrix4, camera: Matrix4, sy: number) {
      prepare(stop)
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
      if (gpu) gpu.clear()
      else if (flat) {
        flat.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
        flat.fillStyle = '#0b0705'
        flat.fillRect(0, 0, w, h)
        flatWalk(flat, stop, w, h, sy)
      }
      if (!gpu) return
      const i = wrap(Math.floor(stop / 3))
      drawRoom(i, view, camera)
      const part = wrap(stop, 3)
      if (part > 1.18) {
        const transform = halls[i].next
        projected.multiplyMatrices(view, transform)
        localCamera.copy(transform).invert().multiply(camera)
        drawRoom(wrap(i + 1), projected, localCamera)
      }
    },
  }
}
