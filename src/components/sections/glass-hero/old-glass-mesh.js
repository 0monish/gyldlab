import { lightStudy } from '@/components/sections/glass-hero/light-study';
// Only the original mark is visible. The room supplies a reflection probe.
import {
  distanceField,
  mount as mountVector,
} from '@/components/sections/glass-hero/old-glass.js';

import {
  Box3,
  Color,
  CubeCamera,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  PerspectiveCamera,
  RGFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLCubeRenderTarget,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const meshURL = '/brand/glass/gyldlab-original.glb';
const vertexShader = `
varying vec2 localFace;
varying vec3 worldNormal;
varying vec3 worldPosition;
void main(){
  localFace=vec2(position.x,1.254206-position.y);
  vec4 wp=modelMatrix*vec4(position,1.);
  worldNormal=mat3(modelMatrix)*normal;
  worldPosition=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}`;

const fragmentShader = `
uniform samplerCube roomMap;
uniform sampler2D edgeMap;
// Distance to the original vector outline in model units.
float edge(vec2 local){
  vec2 rg=texture2D(edgeMap,vec2(.5)+local*vec2(145./640.,145./434.)).rg;
  return (dot(rg,vec2(127.5,.498046875))-64.)/217.5;
}
uniform float time, ior, thickness, roughness, transmission, attenuationDistance;
uniform vec2 pointer, contact, resolution;
uniform float proximity, pressure;
uniform float studioTime, frameRatio, travel;
${lightStudy}
uniform vec3 tint, attenuationColor;
varying vec2 localFace;
varying vec3 worldNormal;
varying vec3 worldPosition;
float stripe(float d,float width){float v=d/width;return exp(-v*v);}
float spot(vec2 p,vec2 size){vec2 v=p/size;return exp(-dot(v,v));}
void main(){
  vec3 N=normalize(worldNormal);
  vec3 V=normalize(cameraPosition-worldPosition);
  vec3 R=reflect(-V,N);
  float nv=clamp(dot(N,V),0.,1.);
  float r0=(ior-1.)/(ior+1.);
  float fresnel=r0*r0+(1.-r0*r0)*pow(1.-nv,5.);
  vec3 T=refract(-V,N,1./ior);
  float distanceInGlass=thickness/max(.65,abs(dot(T,N)));
  vec3 extinction=pow(max(attenuationColor,vec3(.01)),vec3(distanceInGlass/max(.01,attenuationDistance)));
  vec2 onFace=worldPosition.xy*vec2(1.,-1.);
  vec2 p=onFace+T.xy*vec2(1.,-1.)*distanceInGlass*.67;
  // Trace the folded studio surface through both planes of the glass.
  float drift=.19*sin(.63*time)+.12*pointer.x;
  vec2 plane=vec2(p.x,-p.y);
  vec2 uv=plane/frameRatio;
  vec2 offset=(N.xy*.64 + T.xy*.28)/frameRatio;
  // Track light in screen space, so the point of contact stays under
  // the finger even while the model turns. Only mesh fragments refract.
  vec2 delta=(gl_FragCoord.xy-contact*resolution)/resolution.y;
  float radius=length(delta);
  float lens=proximity*exp(-dot(delta,delta)*12.);
  float front=edge(localFace);
  float bevel=1.-smoothstep(.0,.096,front);
  vec2 bend=delta*lens*(.28+.76*pressure)*(1.+bevel);
  vec3 transmitted=studioLight(uv+offset+bend,studioTime,pointer,travel);
  float sweep=p.x-.76*p.y+drift+R.x*.7;
  float warmth=smoothstep(-.48,.68,sweep);
  vec3 color=transmitted*extinction*tint*.77+vec3(.055,.056,.057);
  color+=vec3(.14,.145,.15)*stripe(sweep+.14,.65);
  color+=vec3(.46,.43,.38)*stripe(sweep-1.71,.27);
  color+=vec3(.17,.19,.21)*stripe(sweep+2.,.27);
  color+=vec3(.39,.36,.34)*stripe(sweep+.37,.016);
  float rim=1.-smoothstep(.53,.999,nv);
  vec3 wash=textureCube(roomMap,R,1.+roughness*15.).rgb;
  vec3 face=textureCube(roomMap,T,3.+roughness*7.).rgb;
  vec3 spec=mix(vec3(.82,.88,.93),vec3(1.,.88,.77),smoothstep(-.68,.68,R.x+R.y));
  float key=R.y-.62-.13*sin(time*.73);
  float fill=R.x+.72+.12*cos(time*.83);
  float strip=stripe(key,.21)+stripe(fill,.165);
  float filament=stripe(key-.09,.032)+stripe(fill+.03,.039);
  // A long light source reflected by the face and caught on the edges.
  // Translation and reflection each contribute independent parallax.
  float ribbon=onFace.x-.49*onFace.y+.76*R.x-.38*R.y
              +2.38*sin(.69*time-.6)+.28*pointer.y;
  float sheen=.22*stripe(ribbon,.43)+.15*stripe(ribbon-.16,.066);
  vec3 light=mix(vec3(.9,.93,1.),vec3(1.,.85,.67),warmth);
  float hot=spot(onFace-vec2(.76+drift,-1.23),vec2(.56,.21))
           +spot(onFace-vec2(-1.93,.48-drift),vec2(.34,.28))
           +spot(onFace-vec2(-1.+drift,1.21),vec2(.51,.24))
           +spot(onFace-vec2(1.15+drift,1.22),vec2(.55,.14))
           +spot(onFace-vec2(1.79,-.07+drift),vec2(.29,.16));
  color+=face*.052;
  color=mix(color,spec*.3+wash*.52,rim*.65);
  color+=mix(vec3(.136,.168,.21),vec3(.092,.088,.076),warmth)*strip;
  color+=spec*(.36*filament+.79*fresnel+.19*rim);
  color+=wash*(.24*rim+.032)+vec3(1.,.74,.54)*hot*(.22+.73*rim+.35*strip);
  color+=vec3(.15,.21,.32)*stripe(sweep,.29)*rim;
  color+=light*(sheen*(1.+3.*rim)+.28*rim*stripe(sweep-.19,.057));
  // The rear edge shifts as light travels through the glass. Sample
  // the front and exit contours independently to resolve the inner rim.
  float rear=edge(localFace+thickness*vec2(T.x,-T.y)*.78);
  float band=stripe(rear-.032,.046);
  float bounce=.5+.5*cos(localFace.x*4.8+localFace.y*3.9+drift*4.);
  color*=1.-.52*bevel-.36*band;
  color+=light*stripe(front-.013,.009)*(.38+.68*bounce);
  color+=vec3(.47,.68,1.)*stripe(rear-.054,.009)*(.12+.38*bounce);
  color+=vec3(1.,.58,.32)*stripe(rear-.065,.009)*(.12+.38*bounce);
  color+=spec*stripe(rear-.021,.009)*(.13+.42*(1.-bounce));
  color += transmitted * (.55*band+.86*bevel);
  // A narrow highlight follows the silhouette; a wider pool travels
  // across the face and relaxes when pressure is released.
  float catchLight=lens*(.48+.65*pressure);
  color+=vec3(.93,.97,1.)*catchLight*(.19+bevel+band*.38+fresnel);
  color+=vec3(.82,.91,1.)*pressure*lens*stripe(radius-.16,.037)*.48;
  // Compress only the top of the dynamic range so small details in the
  // white facets stay visible on a white background. Colors are display RGB.
  vec3 over=max(color-.77,vec3(0.));
  color=min(color,vec3(.77))+.23*(1.-exp(-over*4.63));
  float reflection=max(color.r,max(color.g,color.b));
  float alpha=clamp(1.-transmission*.68+.61*reflection+.57*bevel+rim*.32+hot*.19+fresnel,.0,1.);
  gl_FragColor=vec4(clamp(color,0.,1.)*alpha,alpha);
}`;

function disposeModel(root) {
  root?.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    for (const material of [].concat(node.material)) material.dispose();
  });
}

export function mount(canvas, clock) {
  let stopped = false,
    paused = canvas.dataset.motion === 'off',
    visible = true,
    lost = false;
  let renderer, camera, world, capture, model, fallback, uniforms, edges;
  let frame = 0,
    last = 0,
    elapsed = 0,
    travel = 0,
    frameHeight = 0;
  const contact = new Vector2(0.5, 0.5);
  const destination = contact.clone();
  let inside = false,
    held = null,
    pressure = 0,
    velocity = 0,
    proximity = 0;
  const frameWidth = 4.4;
  const controller = new AbortController();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const target = new Vector2(),
    pointer = new Vector2();
  delete canvas.dataset.rendered;
  function schedule() {
    if (
      !stopped &&
      !lost &&
      model &&
      renderer &&
      visible &&
      !document.hidden &&
      !frame
    )
      frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (stopped || lost || !visible || document.hidden || !model) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (reduce.matches) {
      pointer.set(0, 0);
      elapsed = travel = 0;
    } else if (!paused) {
      const follow = 1 - Math.exp(-dt * 6);
      pointer.lerp(target, follow);
      const scroll = Math.min(1, Math.max(0, window.scrollY / innerHeight));
      travel += (scroll - travel) * follow;
      elapsed += dt;
      contact.lerp(destination, 1 - Math.exp(-dt * 21));
      proximity +=
        ((inside || held !== null ? 1 : 0) - proximity) *
        (1 - Math.exp(-dt * 12));
      // Short substeps keep the return spring stable on slower screens.
      for (let remaining = dt; remaining > 0; remaining -= 0.008) {
        const step = Math.min(0.008, remaining);
        velocity +=
          ((Number(held !== null) - pressure) * 380 - 27 * velocity) * step;
        pressure += velocity * step;
      }
    }
    if (reduce.matches) pressure = velocity = proximity = 0;
    uniforms.pressure.value = pressure;
    uniforms.proximity.value = proximity;
    world.scale.setScalar(1 - 0.046 * pressure);
    uniforms.time.value = elapsed;
    uniforms.studioTime.value = clock();
    uniforms.travel.value = travel;
    // An oblique approach settles into a slow orbit. Scrolling turns the
    // emblem away and gives the near edge room to clear the frame.
    const entry = reduce.matches
      ? 0
      : Math.exp(-2.7 * elapsed) * Math.cos(3.1 * elapsed);
    world.rotation.set(
      0.093 * Math.cos(0.97 * elapsed) + pointer.y * 0.135 + 0.12 * travel,
      0.235 * Math.sin(0.69 * elapsed + 0.72) +
        pointer.x * 0.22 -
        0.53 * entry +
        0.32 * travel,
      0.042 * Math.sin(0.62 * elapsed) - 0.048 * entry,
      'YXZ'
    );
    world.position.y = 0.061 * Math.sin(1.04 * elapsed);
    world.position.z =
      0.17 * Math.sin(0.64 * elapsed) - 1.55 * entry - 1.15 * travel;
    renderer.render(world, camera);
    if (canvas.dataset.rendered !== 'true') canvas.dataset.rendered = 'true';
    if (!paused && !reduce.matches) schedule();
  }
  function resize() {
    if (!renderer || !camera || stopped) return;
    const w = Math.max(canvas.clientWidth, 1),
      h = Math.max(canvas.clientHeight, 1);
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(1300000 / (w * h))
    );
    renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    uniforms.resolution.value.set(canvas.width, canvas.height);
    camera.aspect = w / h;
    const screenRatio =
      (Math.min(innerWidth, innerHeight) / w) *
      Math.max(frameWidth, frameHeight * camera.aspect);
    uniforms.frameRatio.value = screenRatio;
    const viewHeight = Math.max(frameHeight, frameWidth / camera.aspect);
    camera.fov =
      (2 * Math.atan(viewHeight / (2 * camera.position.z)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    schedule();
  }
  function move(e) {
    if (!paused && !reduce.matches && visible)
      target.set(
        Math.max(-1, Math.min(1, (e.clientX / innerWidth) * 2 - 1)),
        Math.max(-1, Math.min(1, (e.clientY / innerHeight) * 2 - 1))
      );
  }
  function reset() {
    target.set(0, 0);
  }
  function track(e) {
    if (
      paused ||
      reduce.matches ||
      !visible ||
      (held !== null && held !== e.pointerId)
    )
      return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    destination.set(x, y);
    if (proximity < 0.05 || e.type === 'pointerdown') contact.copy(destination);
  }
  function press(e) {
    if (!e.isPrimary || e.button !== 0 || paused || reduce.matches) return;
    track(e);
    held = e.pointerId;
    velocity = 8;
    canvas.setPointerCapture(e.pointerId);
  }
  function leave() {
    inside = false;
  }
  function release(e) {
    if (e.pointerId !== held) return;
    held = null;
    if (e.pointerType === 'touch' || e.type === 'pointercancel') {
      leave();
      reset();
    }
  }
  function blur() {
    held = null;
    leave();
    reset();
  }
  function onLost(e) {
    e.preventDefault();
    lost = true;
    delete canvas.dataset.rendered;
  }
  function onRestore() {
    lost = false;
    fillRoom();
    resize();
  }
  function fillRoom() {
    const room = new RoomEnvironment();
    try {
      new CubeCamera(0.1, 100, capture).update(renderer, room);
    } finally {
      room.dispose();
    }
  }
  const resizeObserver = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  function disconnect() {
    resizeObserver.disconnect();
    intersection.disconnect();
    window.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerdown', press);
    canvas.removeEventListener('pointermove', track);
    canvas.removeEventListener('pointerleave', leave);
    canvas.removeEventListener('lostpointercapture', release);
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
    window.removeEventListener('blur', blur);
    document.documentElement.removeEventListener('pointerleave', reset);
    document.removeEventListener('visibilitychange', schedule);
    reduce.removeEventListener('change', schedule);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestore);
    cancelAnimationFrame(frame);
    disposeModel(model);
    model = null;
    capture?.dispose();
    edges?.dispose();
    renderer?.dispose();
    renderer = null;
  }
  function integrate(root) {
    const bounds = new Box3().setFromObject(root);
    const size = bounds.getSize(new Vector3());
    if (!size.x || !size.y || size.x < size.y)
      throw new Error('Invalid emblem bounds');
    root.position.sub(bounds.getCenter(new Vector3()));
    const scale = 4 / size.x;
    // Leave clearance for the corners at full tilt and maximum bob.
    frameHeight = size.y * scale * 1.2;
    root.scale.multiplyScalar(scale);
    root.position.multiplyScalar(scale);
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setClearColor(0, 0);
    capture = new WebGLCubeRenderTarget(128, {
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
    });
    fillRoom();
    world = new Scene();
    camera = new PerspectiveCamera(12, 1, 0.1, 80);
    camera.position.z = 16;
    world.add(root);
    edges = new DataTexture(distanceField(), 960, 651, RGFormat);
    edges.magFilter = edges.minFilter = LinearFilter;
    edges.needsUpdate = true;
    root.traverse((node) => {
      if (!node.isMesh) return;
      const glass = node.material;
      uniforms = {
        roomMap: { value: capture.texture },
        edgeMap: { value: edges },
        studioTime: { value: 0 },
        frameRatio: { value: 1 },
        travel: { value: 0 },
        time: { value: 0 },
        pointer: { value: pointer },
        resolution: { value: new Vector2() },
        contact: { value: contact },
        proximity: { value: 0 },
        pressure: { value: 0 },
        ior: { value: glass.ior || 1.5 },
        thickness: { value: (glass.thickness || size.z) * scale },
        roughness: { value: glass.roughness ?? 0.052 },
        transmission: { value: glass.transmission ?? 1 },
        tint: { value: glass.color?.clone() || new Color(1, 1, 1) },
        attenuationColor: {
          value: glass.attenuationColor?.clone() || new Color(0.33, 0.73, 0.83),
        },
        attenuationDistance: {
          value: Number.isFinite(glass.attenuationDistance)
            ? glass.attenuationDistance
            : 4.545,
        },
      };
      node.material = new ShaderMaterial({
        name: 'GYLDLAB • optical studio',
        vertexShader,
        fragmentShader,
        uniforms,
      });
      glass.dispose();
    });
    if (!uniforms) throw new Error('No mesh in emblem');
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestore);
    window.addEventListener('pointermove', move, { passive: true });
    canvas.addEventListener('pointerdown', press);
    canvas.addEventListener('pointermove', track);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('lostpointercapture', release);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', blur);
    document.documentElement.addEventListener('pointerleave', reset);
    document.addEventListener('visibilitychange', schedule);
    reduce.addEventListener('change', schedule);
    resizeObserver.observe(canvas);
    intersection.observe(canvas);
    resize();
  }
  // Do not acquire a context until after parsing the binary. A slow or
  // unavailable GLB can then cleanly fall through to the WebGL1 emblem.
  async function load() {
    try {
      const res = await fetch(meshURL, { signal: controller.signal });
      if (!res.ok) throw new Error('GLB HTTP ' + res.status);
      const glb = await new GLTFLoader().parseAsync(
        await res.arrayBuffer(),
        ''
      );
      if (stopped) {
        disposeModel(glb.scene);
        return;
      }
      model = glb.scene;
      integrate(model);
    } catch (error) {
      if (stopped) return;
      disconnect();
      console.warn('GYLDLAB: using vector glass', error);
      fallback = mountVector(canvas);
      fallback?.setPaused?.(paused);
    }
  }
  void load();
  const cleanup = () => {
    stopped = true;
    controller.abort();
    disconnect();
    fallback?.();
    delete canvas.dataset.rendered;
  };
  cleanup.setPaused = (value) => {
    paused = Boolean(value);
    if (paused) blur();
    last = 0;
    fallback?.setPaused?.(paused);
    schedule();
  };
  return cleanup;
}
