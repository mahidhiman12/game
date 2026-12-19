'use strict';
// Metro Drive · WebGL renderer, scene, lights, sky shader and environment map.
// =====================================================================
// renderer, scene, sky
// =====================================================================
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
// dynamic resolution: start at a sensible cap, then lower/raise the pixel ratio from the measured frame time
const PR_MAX = Math.min(window.devicePixelRatio || 1, HIGH ? 1.5 : 1.25), PR_MIN = Math.min(PR_MAX, .6);
let prCur = PR_MAX, prAvg = 16.7, prCool = 2;
renderer.setPixelRatio(prCur);
function adaptResolution(ms, dt){
  if (!(ms > 0) || ms > 250) return; // ignore tab switches and one-off hitches
  prAvg += (ms - prAvg) * .05; prCool -= dt; if (prCool > 0) return;
  let next = prCur;
  if (prAvg > 21) next = Math.max(PR_MIN, prCur - .1);         // under ~48 fps: render fewer pixels
  else if (prAvg < 14.5) next = Math.min(PR_MAX, prCur + .05); // comfortably fast: claw quality back
  if (Math.abs(next - prCur) > .001){ prCur = next; renderer.setPixelRatio(prCur); prCool = 1; } else prCool = .5;
}
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = HIGH;
renderer.shadowMap.type = THREE.PCFShadowMap;
const MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const scene = new THREE.Scene();
scene.background = col(0xbcd7ee);
scene.fog = new THREE.FogExp2(col(0xbcd7ee), .0022);
const camera = new THREE.PerspectiveCamera(62, 1, .3, 900);
const hemi = new THREE.HemisphereLight(0xffffff, 0x404040, .5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.6);
// High: a 4096 shadow map over 120 m around the view gives crisp shadows from poles, wires, grills and people
const SHADOW_SPAN = HIGH ? 62 : 80;
sun.castShadow = HIGH; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left:-SHADOW_SPAN, right:SHADOW_SPAN, top:SHADOW_SPAN, bottom:-SHADOW_SPAN, near:1, far:400 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);
const sunOffset = new THREE.Vector3(60, 110, 40);

function resize(){ const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = camera.userData.fov0 = w < h ? 75 : 62; camera.updateProjectionMatrix(); }
// widen the view with speed (fast cars), back to normal at city speeds
function speedFov(sp){ const f = camera.userData.fov0 + clamp((sp - 24) * .22, 0, 13); if (Math.abs(camera.fov - f) > .05){ camera.fov = lerp(camera.fov, f, .08); camera.updateProjectionMatrix(); } }
addEventListener('resize', resize); resize();

const skyU = {
  top:{ value:new THREE.Color() }, horizon:{ value:new THREE.Color() }, ground:{ value:new THREE.Color() },
  sunDir:{ value:new THREE.Vector3(0, 1, 0) }, sunCol:{ value:new THREE.Color() }, cloud:{ value:.3 },
  cloudCol:{ value:new THREE.Color() }, time:{ value:0 }, stars:{ value:0 }, flash:{ value:0 },
};
const SKY_VS = `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FS = `
uniform vec3 top, horizon, ground, sunCol, cloudCol, sunDir; uniform float cloud, time, stars, flash;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 5; k++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 c = h > 0.0 ? mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.5)) : mix(horizon, ground, clamp(-h * 5.0, 0.0, 1.0));
  float sd = max(dot(d, normalize(sunDir)), 0.0);
  c += sunCol * (pow(sd, 6.0) * 0.22 + pow(sd, 48.0) * 0.5);
#ifndef ENV
  c += sunCol * smoothstep(0.9993, 0.9996, sd) * 8.0;
#endif
  if (h > 0.0) {
    vec2 uv = d.xz / (h + 0.15) * 1.3 + vec2(time * 0.006, time * 0.003);
    float n = fbm(uv);
    float cov = smoothstep(1.0 - cloud - 0.05, 1.0 - cloud + 0.4, n) * smoothstep(0.0, 0.12, h);
    vec3 cc = cloudCol * (0.72 + 0.4 * fbm(uv * 2.3 + 4.0)) + sunCol * pow(sd, 5.0) * 0.3;
    c = mix(c, cc, cov * 0.95);
#ifndef ENV
    if (stars > 0.0) { vec3 sp = floor(d * 380.0); float s = step(0.9982, hash(sp.xy + sp.z * 7.13)); c += vec3(s) * stars * (1.0 - cov) * 1.4; }
#endif
  }
  c += vec3(flash);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
const skyMat = new THREE.ShaderMaterial({ uniforms:skyU, vertexShader:SKY_VS, fragmentShader:SKY_FS, side:THREE.BackSide, depthWrite:false, fog:false });
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ uniforms:skyU, vertexShader:SKY_VS, fragmentShader:SKY_FS, side:THREE.BackSide, depthWrite:false, defines:{ ENV:1 } })));
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function rebuildEnv(){ const old = envRT; envRT = pmrem.fromScene(envScene, .02); scene.environment = envRT.texture; if (old) old.dispose(); }

