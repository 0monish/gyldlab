import { distanceField } from '@/components/sections/glass-hero/old-glass.js';

import {
  DataTexture,
  Group,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  RGFormat,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const vertexShader = `
varying vec3 local, normalV, viewPos;
void main(){
  local=position;
  normalV=normalize(normalMatrix*normal);
  vec4 p=modelViewMatrix*vec4(position,1.);
  viewPos=p.xyz;
  gl_Position=projectionMatrix*p;
}`;
const fragmentShader = `
varying vec3 local, normalV, viewPos;
uniform float selected, sweep, level;
uniform sampler2D outline;
float lobe(float x, float width){return exp2(-x*x/(width*width));}
void main(){
  vec2 p=vec2(local.x,1.254206-local.y);
  vec2 rg=texture2D(outline,.5+p*vec2(145./640.,145./434.)).rg;
  float edge=(dot(rg,vec2(127.5,.498046875))-64.)/217.5;
  vec3 n=normalize(normalV);
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  float key=viewPos.x*.79+viewPos.y*.28+sweep+level*.35;
  float top=smoothstep(.21,.27,abs(local.z));
  float spec=lobe(r.x+.54,.18)+lobe(r.y-.89,.15)+lobe(key-.48,.19);
  float overhead=.5+.5*dot(n,normalize(vec3(-.7,.9,.42)));
  float polish=.20+.41*overhead+.5*lobe(key+.6,.8)-.16*lobe(key-1.,.45);
  float striation=.026*sin(p.y*330.+p.x*61.)+.019*grain;
  float grooves=.055*sin(local.z*133.);
  float front=mix(.1+.31*overhead+.23*spec+grooves,polish+striation,top);
  vec3 metal=vec3(.94,.94,.95)*front;
  metal*=.55+.43*top+.28*lobe(key+1.52,.23);
  vec3 finish=vec3(1.,.165,.047)*(.53+.34*overhead+.16*top+.26*lobe(key,.74));
  finish+=vec3(.08,.046,.02)*spec+grooves*(1.-top)*.6;
  vec3 color=mix(metal,finish,selected);
  // A cut line follows the perimeter of the actual G, including its openings.
  color*=1.-.46*lobe(edge-.049,.005)*top;
  color+=.33*lobe(edge-.059,.004)*top;
  color+=vec3(1.,.95,.88)*(.34*lobe(edge-.012,.008)+.12*spec+.16*lobe(key+.32,.055));
  color+=.10*grain;
  gl_FragColor=vec4(color,1.);
}`;

// One geometry, three instances and a shared outline texture. The controller
// only requests frames while the section, pointer or selection is moving.
export function mountStudio(canvas) {
  let renderer,
    geometry,
    texture,
    stopped = false,
    visible = false;
  const scene = new Scene(),
    head = new Group();
  const camera = new OrthographicCamera(-3, 3, 3, -3, 0.1, 40);
  camera.position.z = 12;
  scene.add(head);
  const plates = [];
  const abort = new AbortController();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let position = 0,
    choice = 0,
    aimX = 0,
    aimY = 0,
    x = 0,
    y = 0,
    frame = 0,
    last = 0;
  function schedule() {
    if (!frame && renderer && visible && !stopped && !document.hidden)
      frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    const factor = reduce.matches
      ? 1
      : 1 - Math.exp(-Math.min(70, now - last) * 0.012);
    last = now;
    x += (aimX - x) * factor;
    y += (aimY - y) * factor;
    const arc = Math.max(0, 1 - Math.abs(position - 0.5) / 0.36);
    const spread = reduce.matches ? 0.83 : arc * arc * (3 - 2 * arc);
    const turn = reduce.matches ? 0.5 : position;
    head.rotation.set(
      -0.23 - spread * 0.88 + 0.16 * y,
      0.17 - 0.39 * turn + 0.16 * x,
      -0.5 + turn * 1.12 + 0.17 * spread + 0.08 * x,
      'XYZ'
    );
    let moving = Math.abs(aimX - x) + Math.abs(aimY - y) > 0.001;
    plates.forEach((plate, i) => {
      const u = plate.material.uniforms;
      const target = choice === i ? 1 : 0;
      u.selected.value += (target - u.selected.value) * factor;
      u.sweep.value = (turn - 0.5) * 4 + x * 0.6;
      plate.position.z = (1 - i) * (0.265 + 1.23 * spread);
      plate.position.x = 0.09 * spread * u.selected.value;
      if (Math.abs(u.selected.value - target) > 0.002) moving = true;
    });
    renderer.render(scene, camera);
    if (canvas.dataset.rendered !== 'true') canvas.dataset.rendered = 'true';
    if (moving) schedule();
  }
  function size() {
    if (!renderer) return;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(
      1.75,
      devicePixelRatio,
      Math.sqrt(1300000 / (width * height))
    );
    const scale = Math.max(2.69, (2.52 * height) / width);
    camera.top = scale;
    camera.bottom = -scale;
    camera.right = (scale * width) / height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(
      Math.round(width * ratio),
      Math.round(height * ratio),
      false
    );
    schedule();
  }
  const resize = new ResizeObserver(size);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
  });
  const { signal } = abort;
  const reset = () => {
    aimX = aimY = 0;
    schedule();
  };
  const dispose = () => {
    if (stopped) return;
    stopped = true;
    abort.abort();
    cancelAnimationFrame(frame);
    intersection.disconnect();
    resize.disconnect();
    for (const plate of plates) plate.material.dispose();
    geometry?.dispose();
    texture?.dispose();
    renderer?.dispose();
    delete canvas.dataset.rendered;
  };
  async function start() {
    const resp = await fetch('/brand/glass/gyldlab-original.glb', { signal });
    if (!resp.ok) throw new Error('Missing emblem');
    const model = await new GLTFLoader().parseAsync(
      await resp.arrayBuffer(),
      ''
    );
    const mesh = model.scene.getObjectByProperty('isMesh', true);
    geometry = mesh.geometry;
    mesh.material.dispose();
    if (stopped) {
      geometry.dispose();
      return;
    }
    const context = canvas.getContext('webgl2', {
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    });
    if (!context) {
      dispose();
      return;
    }
    renderer = new WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
    });
    texture = new DataTexture(distanceField(), 960, 651, RGFormat);
    texture.magFilter = texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    for (let i = 0; i < 3; i++) {
      const material = new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          selected: { value: choice === i ? 1 : 0 },
          outline: { value: texture },
          level: { value: i },
          sweep: { value: 0 },
        },
      });
      const plate = new Mesh(geometry, material);
      plate.scale.z = 0.42;
      plate.position.y = -1.254206;
      head.add(plate);
      plates.push(plate);
    }
    canvas.addEventListener(
      'pointermove',
      (event) => {
        if (reduce.matches || event.pointerType === 'touch') return;
        aimX = (event.offsetX / canvas.clientWidth) * 2 - 1;
        aimY = (event.offsetY / canvas.clientHeight) * 2 - 1;
        schedule();
      },
      { signal, passive: true }
    );
    canvas.addEventListener('pointerleave', reset, { signal });
    canvas.addEventListener(
      'webglcontextlost',
      () => {
        delete canvas.dataset.rendered;
      },
      { signal }
    );
    canvas.addEventListener('webglcontextrestored', size, { signal });
    document.addEventListener('visibilitychange', schedule, { signal });
    reduce.addEventListener('change', reset, { signal });
    resize.observe(canvas);
    intersection.observe(canvas);
    size();
  }
  void start().catch(dispose);
  return {
    setProgress(v) {
      position = v;
      schedule();
    },
    select(i) {
      choice = i;
      schedule();
    },
    dispose,
  };
}
