import { lightStudy } from '@/components/sections/glass-hero/light-study';

const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(2.*uv-1.,0.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
uniform float time, scroll;
uniform vec2 pointer, size;
in vec2 uv;
out vec4 pixel;
${lightStudy}
void main(){
  vec2 coords = (uv-.5)*size/min(size.x,size.y);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  vec3 plate = studioLight(coords, time, pointer, scroll);
  plate *= 1.-.65*smoothstep(.24,.62,length(uv-.5));
  pixel=vec4(plate + grain*(.019+.034*plate), 1.);
}`;

function createSheet(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) return;
  function attach(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);

  const clock = gl.getUniformLocation(program, 'time');
  const cursor = gl.getUniformLocation(program, 'pointer');
  const depth = gl.getUniformLocation(program, 'scroll');
  const size = gl.getUniformLocation(program, 'size');

  return {
    draw(t: number, x: number, y: number, scroll: number) {
      const { drawingBufferWidth: w, drawingBufferHeight: h } = gl;
      gl.viewport(0, 0, w, h);
      gl.uniform1f(clock, t);

      gl.uniform2f(cursor, x, y);
      gl.uniform1f(depth, scroll);
      gl.uniform2f(size, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}

export function mountBackdrop(canvas: HTMLCanvasElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let sheet: ReturnType<typeof createSheet>;
  let paused = false;
  let visible = false;
  let frame = 0;
  let elapsed = 0;
  let last = 0;
  let x = 0,
    y = 0,
    scroll = 0;
  let targetX = 0,
    targetY = 0;

  function tick(now: number) {
    if (!sheet) return;
    const dt = last ? Math.min(0.06, (now - last) / 1000) : 0;
    last = now;
    elapsed += dt;
    const follow = 1 - Math.exp(-4 * dt);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    scroll += (Math.min(1, window.scrollY / innerHeight) - scroll) * follow;
    sheet.draw(elapsed, x, y, scroll);
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!visible || document.hidden) return;
    if (!sheet) {
      const gl = canvas.getContext('webgl2', {
        antialias: false,
        depth: false,
        powerPreference: 'low-power',
      });
      if (gl && !gl.isContextLost()) sheet = createSheet(gl);
      if (sheet) canvas.dataset.rendered = 'true';
    }
    if (paused || reduced.matches) sheet?.draw(elapsed, x, y, scroll);
    else if (sheet) frame = requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const scale = Math.min(
      devicePixelRatio,
      1.6,
      Math.sqrt(2200000 / (width * height))
    );
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    schedule();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  function move(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    targetX = (2 * event.clientX) / innerWidth - 1;
    targetY = (2 * event.clientY) / innerHeight - 1;
  }
  function reset() {
    targetX = targetY = 0;
  }
  function lost(event: Event) {
    event.preventDefault();
    cancelAnimationFrame(frame);
    delete canvas.dataset.rendered;
    sheet = undefined;
  }

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener('webglcontextlost', lost, { signal });
  canvas.addEventListener('webglcontextrestored', schedule, { signal });
  document.addEventListener('visibilitychange', schedule, { signal });
  window.addEventListener('pointermove', move, { signal, passive: true });
  document.documentElement.addEventListener('pointerleave', reset, { signal });
  reduced.addEventListener('change', schedule, { signal });
  resize.observe(canvas);
  visibility.observe(canvas);

  function cleanup() {
    events.abort();
    resize.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
    delete canvas.dataset.rendered;
    sheet?.dispose();
  }
  // The glass samples the same light at the same instant, including after pause.
  cleanup.clock = () => elapsed;
  cleanup.setPaused = (value: boolean) => {
    paused = value;
    schedule();
  };
  return cleanup;
}
