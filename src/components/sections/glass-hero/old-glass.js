// GYLDLAB — main silhouette from /public/GYLDLAB-W.svg.
// The source viewBox is 2828 × 1773. The trims complete its bottom edge.
export const oldEmblemPath =
  'M2717.241,1772.38l-8.297,0c-1.276,-0.263 -1.414,-2.572 -2.69,-2.835c-0.893,-0.184 -1857.463,-0.032 -2018.982,-0.018c-5.541,0.001 -11.082,0.002 -16.623,0.003c-5.089,0.01 -4.548,2.357 -5.502,2.851l-8.297,0c-1.316,-0.356 -1.682,-2.427 -2.998,-2.783c-3.676,-0.996 -4.147,2.066 -22.11,-3.453c-47.185,-14.497 -46.132,-18.814 -224.072,-196.756c-376.345,-376.352 -378.432,-375.418 -391.463,-401.785c-18.571,-37.576 -16.099,-39.393 -16.099,-253.946c0,-358.274 -0.138,-358.636 1.075,-359.817c3.885,-3.784 421.978,2.748 456.372,-3.504c46.953,-8.535 98.337,-49.4 101.359,-117.944c1.23,-27.892 -1.547,-427.953 1.524,-431.08c1.391,-1.417 1.959,-1.308 2021.286,-1.301c9.853,0 13.059,-0.655 13.124,9.29c0.228,35.186 2.705,417.397 -1.479,439.831c-7.98,42.78 -45.043,103.674 -127.804,103.876c-213.521,0.522 -1781.56,-1.165 -1794.911,0.959c-129.056,20.53 -111.212,151.235 -111.212,177.16c-0,402.01 -0.364,403.524 2.901,404.75c5.217,1.959 1092.705,-0.78 1098.578,1.443c6.957,2.633 372.558,375.762 381.352,377.358c2.406,0.436 226.401,0.196 227.129,0.128c4.978,-0.467 4.359,-3.421 4.359,-222.256c0,-476.704 -0.128,-476.974 1.034,-478.413c1.661,-2.057 2.345,-1.832 519.883,-1.832c11.225,0 30.597,-2.039 31.61,4.229c0.112,0.691 0.1,0.57 0.1,799.594c0,10.819 15.247,115.629 -86.743,150.14c-14.848,5.024 -16.414,2.522 -19.382,3.345c-1.317,0.365 -1.706,2.405 -3.023,2.77Z';
const trim =
  'M2708.944,1772.38l-2043.797,0c0.954,-0.494 0.413,-2.841 5.502,-2.851c5.541,-0.001 11.082,-0.002 16.623,-0.003c161.519,-0.013 2018.089,-0.166 2018.982,0.018c1.276,0.263 1.414,2.572 2.69,2.835Z';
const path = oldEmblemPath;

// Adaptively sample the original cubic Béziers to subpixel precision.
// The source uses a single absolute move, then relative lines and cubics.
function outline(d) {
  const tokens = d.match(/[MclZ]|-?(?:\d+\.)?\d+/g);
  let i = 1,
    x = +tokens[i++],
    y = +tokens[i++],
    cmd;
  const pts = [[x, y]];
  function bezier(x0, y0, x1, y1, x2, y2, x3, y3, level = 0) {
    const dx = x3 - x0,
      dy = y3 - y0;
    const d1 = Math.abs(dx * (y1 - y0) - dy * (x1 - x0));
    const d2 = Math.abs(dx * (y2 - y0) - dy * (x2 - x0));
    if (level >= 12 || d1 + d2 <= 0.09 * Math.sqrt(dx * dx + dy * dy)) {
      pts.push([x3, y3]);
      return;
    }
    const ax = (x0 + x1) / 2,
      ay = (y0 + y1) / 2,
      bx = (x1 + x2) / 2,
      by = (y1 + y2) / 2;
    const cx = (x2 + x3) / 2,
      cy = (y2 + y3) / 2;
    const jx = (ax + bx) / 2,
      jy = (ay + by) / 2,
      kx = (bx + cx) / 2,
      ky = (by + cy) / 2;
    const mx = (jx + kx) / 2,
      my = (jy + ky) / 2;
    bezier(x0, y0, ax, ay, jx, jy, mx, my, level + 1);
    bezier(mx, my, kx, ky, cx, cy, x3, y3, level + 1);
  }
  while (i < tokens.length) {
    if (/[clZ]/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === 'Z') break;
    if (cmd === 'l') {
      x += +tokens[i++];
      y += +tokens[i++];
      pts.push([x, y]);
    } else if (cmd === 'c') {
      const ax = x + +tokens[i++],
        ay = y + +tokens[i++];
      const bx = x + +tokens[i++],
        by = y + +tokens[i++];
      const nx = x + +tokens[i++],
        ny = y + +tokens[i++];
      bezier(x, y, ax, ay, bx, by, nx, ny);
      x = nx;
      y = ny;
    } else throw new Error('Invalid GYLDLAB outline');
  }
  return pts.map(([x, y]) => [
    ((x - 1414) * 580) / 2828 + 290,
    ((y - 886.5) * 580) / 2828 + 187,
  ]);
}

// Bake one signed-distance texture once per module, not per frame.
const W = 960,
  H = 651,
  S = 1.5,
  PAD = 30,
  BAND = 34;
let field;
export function distanceField() {
  if (field) return field;
  const map = new Float32Array(W * H).fill(BAND * BAND);
  const rows = Array.from({ length: H }, () => []);
  const pts = outline(path);
  // The slim secondary fill runs along the center of the baseline.
  // Only its outer segment belongs to the exterior; avoid a false bevel
  // at the interior seam by taking the cross-section of the filled union.
  const base = outline(trim);
  const left = base[1][0],
    right = base[0][0],
    bottom = base[0][1];
  for (const p of pts)
    if (p[0] >= left - 0.001 && p[0] <= right + 0.001 && p[1] > bottom - 1)
      p[1] = bottom;
  for (let k = 0; k < pts.length; k++) {
    const [x1, y1] = pts[k],
      [x2, y2] = pts[(k + 1) % pts.length];
    const dx = x2 - x1,
      dy = y2 - y1,
      len = dx * dx + dy * dy;
    if (len < 1e-12) continue;
    const top = Math.min(y1, y2),
      bottom = Math.max(y1, y2);
    const start = Math.max(0, Math.ceil((top + PAD) * S - 0.5));
    const end = Math.min(H, Math.ceil((bottom + PAD) * S - 0.5));
    for (let j = start; j < end; j++)
      rows[j].push((x1 + (((j + 0.5) / S - PAD - y1) * dx) / dy + PAD) * S);
    const j0 = Math.max(0, Math.floor((top + PAD - BAND) * S));
    const j1 = Math.min(H, Math.ceil((bottom + PAD + BAND) * S));
    const i0 = Math.max(0, Math.floor((Math.min(x1, x2) + PAD - BAND) * S));
    const i1 = Math.min(W, Math.ceil((Math.max(x1, x2) + PAD + BAND) * S));
    for (let j = j0; j < j1; j++) {
      const y = (j + 0.5) / S - PAD - y1;
      for (let i = i0; i < i1; i++) {
        const x = (i + 0.5) / S - PAD - x1;
        const t = Math.max(0, Math.min(1, (x * dx + y * dy) / len));
        const u = x - t * dx,
          v = y - t * dy,
          dist2 = u * u + v * v;
        if (dist2 < map[j * W + i]) map[j * W + i] = dist2;
      }
    }
  }
  // High/low bytes keep subpixel precision under bilinear sampling.
  field = new Uint8Array(W * H * 2);
  for (let j = 0; j < H; j++) {
    const xs = rows[j].sort((a, b) => a - b);
    let n = 0;
    for (let i = 0; i < W; i++) {
      while (n < xs.length && i + 0.5 >= xs[n]) n++;
      const k = j * W + i;
      const v = Math.round(32768 + Math.sqrt(map[k]) * (n & 1 ? 512 : -512));
      field[2 * k] = v >> 8;
      field[2 * k + 1] = v & 255;
    }
  }
  return field;
}

const vs = `
attribute vec2 position;
void main(){gl_Position=vec4(position,0.,1.);}
`;
const fs = `
precision highp float;
uniform sampler2D sdf;
uniform vec2 resolution, lean;
uniform float clock;
const vec2 center=vec2(290.,187.);
float field(vec2 p){
  vec4 f=texture2D(sdf,(p+30.)/vec2(640.,434.));
  return dot(f.ra, vec2(127.5, .498046875))-64.;
}
float band(float n, float w){float a=n/w; return exp(-a*a);}
float light(vec2 delta,vec2 size){vec2 a=delta/size;return exp(-dot(a,a));}
float horizon(vec2 p) {
  // Curving boundary of the dark and champagne studio sweeps.
  return p.x+.8*p.y-408.-.00032*(p.y-180.)*(p.y-180.);
}
void main(){
  float px=max(620./resolution.x,394./resolution.y);
  vec2 st=(gl_FragCoord.xy-.5*resolution)*vec2(1.,-1.)*px;
  float t=clock;
  vec2 turn=vec2(.139*sin(.76*t),.073*cos(.97*t)) + lean*vec2(.15,.13);
  st.y+=6.4*sin(1.04*t);
  // Perspective projection of a finite thickness beveled extrusion.
  float perspective=1.+dot(st,turn)/1750.;
  vec2 xy=st*perspective;
  xy+=.5*dot(turn,xy)*turn;
  vec2 p=xy+center;
  vec2 travel=turn*39.+vec2(-3.5,4.);
  float d=field(p), back=field(p-travel), skin=max(d,back);
  float aa=max(.36,.62*px);
  if(skin < -aa){gl_FragColor=vec4(0.);return;}
  float coverage=smoothstep(-aa,aa,skin);
  vec2 base=p-travel*step(d,back)*step(d,0.);
  vec2 dx=vec2(1.6,0.);
  vec2 gradient=vec2(field(base-dx)-field(base+dx),field(base-dx.yx)-field(base+dx.yx));
  vec2 outwards=gradient/max(.01,length(gradient));
  float depth=max(d,0.);
  float a=1.-clamp(depth/23.,0.,1.);
  float roll=pow(a,1.55);
  vec3 normal=normalize(vec3(outwards*roll+turn,sqrt(max(.012,1.-roll*roll))));
  vec3 eye=normalize(vec3(st*.00036,-1.));
  vec3 bounce=reflect(eye,normal);
  vec3 ray=refract(eye,normal,1./1.49);
  float fresnel=.04+.96*pow(1.-max(0.,-dot(eye,normal)),4.);
  float drift=sin(.63*t)*38.+lean.x*22.;
  vec2 sampleAt=p+ray.xy*45.+turn*48.+drift*.53;
  float split=horizon(sampleAt);
  float side=smoothstep(-20.,24.,split);
  vec3 cool=vec3(.135,.151,.181),warm=vec3(.88,.816,.765);
  vec3 crystal=mix(cool,warm,side);
  // The wide reflected softbox and its smaller travelling companion.
  float axis=sampleAt.x+1.16*sampleAt.y+drift;
  float box=band(axis-503.,78.)+band(axis-865.,49.)*.85;
  crystal+=vec3(.27,.243,.223)*box;
  crystal-=vec3(.19,.182,.165)*side*(band(axis-594.,50.)+band(axis-812.,38.));
  crystal+=vec3(.07,.058,.05)*band(axis-266.,38.);
  crystal+=vec3(.04,.035,.035)*sin(.026*sampleAt.x-.026*sampleAt.y+.34*t);
  crystal+=vec3(.18,.19,.31)*band(split+4.,39.);
  crystal+=vec3(.34,.28,.28)*band(split,3.2);
  crystal+=vec3(.28,.095,.015)*band(split+3.4,2.1)+vec3(.053,.145,.32)*band(split-3.5,2.3);
  // Roll the studio environment onto the polished perimeter.
  float top=clamp(-outwards.y,0.,1.);
  float left=clamp(-outwards.x,0.,1.);
  float outer=band(depth-1.35,1.35);
  float rim=band(depth-5.,5.);
  float inner=band(depth-18.,7.);
  float hot=light(p-vec2(390.+drift,9.),vec2(87.,27.))+
            light(p-vec2(18.,254.-drift),vec2(59.,41.))+
            light(p-vec2(146.+drift,363.),vec2(79.,30.))+
            light(p-vec2(464.+drift,367.),vec2(97.,25.))+
            light(p-vec2(543.,177.+drift),vec2(38.,36.));
  float glow=band(horizon(p)+drift*.3,42.);
  vec3 edge=mix(vec3(.43,.62,.89),vec3(1.,.77,.56),smoothstep(-1.,1.,bounce.x-bounce.y));
  float strip=band(bounce.y+.65+.08*sin(t*.41),.21)+band(bounce.x+.7,.21);
  crystal=mix(crystal,edge*.6,.55*rim);
  crystal+=vec3(.46,.51,.57)*inner*(.22+.49*top+.16*left)*(.8+.2*cos(axis*.025));
  crystal+=vec3(.18,.19,.23)*strip*roll;
  crystal+=vec3(.68,.78,.94)*outer*(.26+.8*top+.28*left+.35*glow);
  crystal+=vec3(.62,.66,.75)*fresnel;
  crystal+=vec3(.95,.73,.49)*hot*(.26+.27*inner+.86*rim+.55*outer);
  crystal+=vec3(.26,.31,.49)*glow*(.35+rim+inner);
  // Back facet remains visible on the inner return and the lower/right edges.
  float rear=(1.-smoothstep(-aa,aa,d));
  vec3 rearColor=mix(vec3(.24,.3,.38),vec3(.85,.76,.73),side);
  rearColor+=vec3(.41,.52,.67)*band(back-1.,1.25);
  rearColor+=vec3(.35,.24,.13)*hot;
  crystal=mix(crystal,rearColor,rear);
  float alpha=coverage*clamp(.74+.15*rim+.24*outer+.12*inner+.23*hot+.11*rear,.0,1.);
  gl_FragColor=vec4(clamp(crystal,0.,1.)*alpha,alpha);
}
`;

export function mount(canvas) {
  delete canvas.dataset.rendered;
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) return () => {};
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let program,
    buffer,
    texture,
    clock,
    lean,
    resolution,
    frame = 0,
    last = 0,
    time = 0;
  let stopped = false,
    paused = canvas.dataset.motion === 'off',
    visible = true,
    lost = false,
    tx = 0,
    ty = 0,
    x = 0,
    y = 0;
  function release() {
    if (program) gl.deleteProgram(program);
    if (buffer) gl.deleteBuffer(buffer);
    if (texture) gl.deleteTexture(texture);
  }
  function init() {
    program = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(error);
      }
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );
    const a = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.LUMINANCE_ALPHA,
      W,
      H,
      0,
      gl.LUMINANCE_ALPHA,
      gl.UNSIGNED_BYTE,
      distanceField()
    );
    gl.uniform1i(gl.getUniformLocation(program, 'sdf'), 0);
    clock = gl.getUniformLocation(program, 'clock');
    lean = gl.getUniformLocation(program, 'lean');
    resolution = gl.getUniformLocation(program, 'resolution');
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
  }
  function schedule() {
    if (!frame && !stopped && !lost && visible && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (stopped || lost || document.hidden || !visible) return;
    const dt = last ? Math.min((now - last) * 0.001, 0.05) : 0;
    last = now;
    if (!reduce.matches && !paused) {
      time += dt;
      const blend = 1 - Math.exp(-dt * 5.7);
      x += (tx - x) * blend;
      y += (ty - y) * blend;
    } else if (reduce.matches) {
      x = y = time = 0;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(resolution, canvas.width, canvas.height);
    gl.uniform1f(clock, time);
    gl.uniform2f(lean, x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (canvas.dataset.rendered !== 'true') canvas.dataset.rendered = 'true';
    if (!reduce.matches && !paused) schedule();
  }
  function resize() {
    const dpr = Math.min(
      devicePixelRatio || 1,
      2,
      Math.sqrt(1250000 / Math.max(1, canvas.clientWidth * canvas.clientHeight))
    );
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)),
      h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    schedule();
  }
  function pointer(e) {
    if (e.pointerType === 'touch' || reduce.matches) return;
    tx = (e.clientX / innerWidth) * 2 - 1;
    ty = (e.clientY / innerHeight) * 2 - 1;
  }
  function reset() {
    tx = ty = 0;
  }
  function onLost(e) {
    e.preventDefault();
    lost = true;
    delete canvas.dataset.rendered;
  }
  function setup() {
    try {
      init();
      lost = false;
      resize();
    } catch (err) {
      release();
      lost = true;
      console.warn('Emblem: static rendering', err);
    }
  }
  const sizes = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', setup);
  window.addEventListener('pointermove', pointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', reset);
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener('change', schedule);
  sizes.observe(canvas);
  visibility.observe(canvas);
  setup();
  const cleanup = () => {
    stopped = true;
    delete canvas.dataset.rendered;
    cancelAnimationFrame(frame);
    sizes.disconnect();
    visibility.disconnect();
    window.removeEventListener('pointermove', pointer);
    document.documentElement.removeEventListener('pointerleave', reset);
    document.removeEventListener('visibilitychange', schedule);
    reduce.removeEventListener('change', schedule);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', setup);
    if (!lost) release();
  };
  cleanup.setPaused = (value) => {
    paused = Boolean(value);
    last = 0;
    schedule();
  };
  return cleanup;
}
