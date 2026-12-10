'use strict';
// Metro Drive · Post-processing on High graphics (WebGL2): ambient occlusion from the depth buffer, bloom,
// filmic tone mapping, colour grading, vignette, film grain and FXAA. Low graphics renders straight to the screen.
const Post = (() => {
  const on = HIGH && renderer.capabilities.isWebGL2 && !/[?&]nopost\b/.test(location.search);
  if (!on) return { on:false, render(){ renderer.render(scene, camera); } };
  // the scene renders linear HDR into a half-float target; tone mapping and sRGB happen in the final pass
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputEncoding = THREE.LinearEncoding;
  const HF = THREE.HalfFloatType, LIN = THREE.LinearFilter;
  const rt = (w, h, type, depth) => { const t = new THREE.WebGLRenderTarget(w, h, { type:type || THREE.UnsignedByteType, format:THREE.RGBAFormat, minFilter:LIN, magFilter:LIN, depthBuffer:!!depth, stencilBuffer:false }); t.texture.generateMipmaps = false; return t; };
  const sceneRT = rt(4, 4, HF, true); sceneRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const aoRT = rt(4, 4), aoRT2 = rt(4, 4), brRT = rt(4, 4, HF), blRT = rt(4, 4, HF), blRT2 = rt(4, 4, HF), ldrRT = rt(4, 4);
  const fsScene = new THREE.Scene(), fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; fsScene.add(quad);
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const mat = (fs, uniforms, ext) => new THREE.ShaderMaterial({ vertexShader:VS, fragmentShader:fs, uniforms, depthTest:false, depthWrite:false, extensions:ext || {} });
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };

  // ---- ambient occlusion: hemisphere samples around each pixel's view-space position, normal from depth derivatives
  const KN = 14, kernel = [];
  for (let k = 0; k < KN; k++){ const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()).normalize(); let s = k / KN; s = .15 + .85 * s * s; kernel.push(v.multiplyScalar(s)); }
  const aoMat = mat(`
    uniform sampler2D tDepth; uniform mat4 proj, projInv; uniform vec3 kernel[${KN}]; uniform float radius, strength;
    varying vec2 vUv;
    vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = projInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      float d = texture2D(tDepth, vUv).x; if (d >= 0.99999){ gl_FragColor = vec4(1.0); return; }
      vec3 P = viewPos(vUv), N = normalize(cross(dFdx(P), dFdy(P)));
      float a = hash(gl_FragCoord.xy) * 6.2831; vec3 rv = vec3(cos(a), sin(a), 0.0);
      vec3 T = normalize(rv - N * dot(rv, N)), B = cross(N, T); mat3 TBN = mat3(T, B, N);
      float r = radius * (1.0 + -P.z * 0.012), occ = 0.0;
      for (int k = 0; k < ${KN}; k++){
        vec3 S = P + TBN * kernel[k] * r; vec4 o = proj * vec4(S, 1.0); vec2 uv = o.xy / o.w * 0.5 + 0.5;
        float sz = viewPos(uv).z;
        occ += (sz >= S.z + 0.03 ? 1.0 : 0.0) * smoothstep(0.0, 1.0, r / abs(P.z - sz));
      }
      float fade = 1.0 - smoothstep(70.0, 170.0, -P.z);
      gl_FragColor = vec4(vec3(1.0 - occ / float(${KN}) * strength * fade), 1.0);
    }`, { tDepth:{ value:sceneRT.depthTexture }, proj:{ value:new THREE.Matrix4() }, projInv:{ value:new THREE.Matrix4() }, kernel:{ value:kernel }, radius:{ value:1.1 }, strength:{ value:1.25 } }, { derivatives:true });
  // depth-aware blur so the AO doesn't bleed over edges
  const blurAO = mat(`
    uniform sampler2D tAO, tDepth; uniform vec2 dir, texel; uniform float near, far; varying vec2 vUv;
    float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
    void main(){
      float z0 = lin(texture2D(tDepth, vUv).x), sum = 0.0, wsum = 0.0;
      for (int k = -3; k <= 3; k++){ vec2 uv = vUv + dir * texel * float(k) * 1.5; float z = lin(texture2D(tDepth, uv).x); float w = exp(-abs(z - z0) / (0.08 * z0 + 0.05)) * (1.0 - abs(float(k)) / 4.5); sum += texture2D(tAO, uv).r * w; wsum += w; }
      gl_FragColor = vec4(vec3(sum / max(wsum, 1e-4)), 1.0);
    }`, { tAO:{ value:null }, tDepth:{ value:sceneRT.depthTexture }, dir:{ value:new THREE.Vector2() }, texel:{ value:new THREE.Vector2() }, near:{ value:camera.near }, far:{ value:camera.far } });

  // ---- bloom: bright parts, blurred at quarter resolution
  const bright = mat(`uniform sampler2D tScene; uniform float thr; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tScene, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); gl_FragColor = vec4(c * smoothstep(thr, thr * 1.8, l), 1.0); }`, { tScene:{ value:sceneRT.texture }, thr:{ value:1.4 } });
  const gauss = mat(`uniform sampler2D tSrc; uniform vec2 dir, texel; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
      c += (texture2D(tSrc, vUv + dir * texel * 1.38).rgb + texture2D(tSrc, vUv - dir * texel * 1.38).rgb) * 0.3162;
      c += (texture2D(tSrc, vUv + dir * texel * 3.23).rgb + texture2D(tSrc, vUv - dir * texel * 3.23).rgb) * 0.0703;
      gl_FragColor = vec4(c, 1.0); }`, { tSrc:{ value:null }, dir:{ value:new THREE.Vector2() }, texel:{ value:new THREE.Vector2() } });

  // ---- composite: AO, bloom, exposure, ACES (same curve three.js uses), grading, vignette, grain, sRGB
  const comp = mat(`
    uniform sampler2D tScene, tAO, tBloom; uniform float exposure, bloom, aoAmt, time, warm, sat, contrast; varying vec2 vUv;
    vec3 RRTAndODTFit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
    vec3 aces(vec3 c){
      const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
      const mat3 O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
      c *= exposure / 0.6; c = I * c; c = RRTAndODTFit(c); c = O * c; return clamp(c, 0.0, 1.0); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      float ao = mix(1.0, texture2D(tAO, vUv).r, aoAmt); c *= ao;
      c += texture2D(tBloom, vUv).rgb * bloom;
      c = aces(c);
      // grade: a little warmth in the highlights and cool in the shadows, gentle S-curve, saturation
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += vec3(0.035, 0.012, -0.03) * warm * smoothstep(0.35, 1.0, l) + vec3(-0.012, 0.0, 0.018) * warm * (1.0 - smoothstep(0.0, 0.35, l));
      c = mix(vec3(l), c, sat);
      c = clamp((c - 0.5) * contrast + 0.5, 0.0, 1.0);
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.55;
      c = pow(c, vec3(1.0 / 2.2));
      c += (hash(vUv * 731.7 + time) - 0.5) * 0.022;
      gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114)));
    }`, { tScene:{ value:sceneRT.texture }, tAO:{ value:aoRT.texture }, tBloom:{ value:blRT.texture }, exposure:{ value:1 }, bloom:{ value:.25 }, aoAmt:{ value:1 }, time:{ value:0 }, warm:{ value:1 }, sat:{ value:1.04 }, contrast:{ value:1.05 } });
  // ---- FXAA (luma in alpha), straight to the screen
  const fxaa = mat(`
    uniform sampler2D tSrc; uniform vec2 texel; varying vec2 vUv;
    void main(){
      vec3 rgbM = texture2D(tSrc, vUv).rgb;
      float lNW = texture2D(tSrc, vUv + vec2(-1.0, -1.0) * texel).a, lNE = texture2D(tSrc, vUv + vec2(1.0, -1.0) * texel).a;
      float lSW = texture2D(tSrc, vUv + vec2(-1.0, 1.0) * texel).a, lSE = texture2D(tSrc, vUv + vec2(1.0, 1.0) * texel).a, lM = texture2D(tSrc, vUv).a;
      float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
      vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
      float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0), rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
      dir = clamp(dir * rcp, -8.0, 8.0) * texel;
      vec3 a = 0.5 * (texture2D(tSrc, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tSrc, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
      vec3 b = a * 0.5 + 0.25 * (texture2D(tSrc, vUv - dir * 0.5).rgb + texture2D(tSrc, vUv + dir * 0.5).rgb);
      float lB = dot(b, vec3(0.299, 0.587, 0.114));
      gl_FragColor = vec4((lB < lMin || lB > lMax) ? a : b, 1.0);
    }`, { tSrc:{ value:ldrRT.texture }, texel:{ value:new THREE.Vector2() } });

  let W = 0, H = 0;
  function size(){
    const v = renderer.getDrawingBufferSize(new THREE.Vector2()); if (v.x === W && v.y === H) return; W = v.x; H = v.y;
    sceneRT.setSize(W, H); ldrRT.setSize(W, H);
    const hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1), qw = Math.max(1, W >> 2), qh = Math.max(1, H >> 2);
    aoRT.setSize(hw, hh); aoRT2.setSize(hw, hh); brRT.setSize(qw, qh); blRT.setSize(qw, qh); blRT2.setSize(qw, qh);
    blurAO.uniforms.texel.value.set(1 / hw, 1 / hh); gauss.uniforms.texel.value.set(1 / qw, 1 / qh); fxaa.uniforms.texel.value.set(1 / W, 1 / H);
  }
  function render(){
    size();
    renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
    const night = typeof lampLit === 'number' ? lampLit : 0;
    aoMat.uniforms.proj.value.copy(camera.projectionMatrix); aoMat.uniforms.projInv.value.copy(camera.projectionMatrixInverse);
    pass(aoMat, aoRT);
    blurAO.uniforms.near.value = camera.near; blurAO.uniforms.far.value = camera.far;
    blurAO.uniforms.tAO.value = aoRT.texture; blurAO.uniforms.dir.value.set(1, 0); pass(blurAO, aoRT2);
    blurAO.uniforms.tAO.value = aoRT2.texture; blurAO.uniforms.dir.value.set(0, 1); pass(blurAO, aoRT);
    bright.uniforms.thr.value = 1.6 - night * .8; pass(bright, brRT);
    gauss.uniforms.tSrc.value = brRT.texture; gauss.uniforms.dir.value.set(1, 0); pass(gauss, blRT2);
    gauss.uniforms.tSrc.value = blRT2.texture; gauss.uniforms.dir.value.set(0, 1); pass(gauss, blRT);
    gauss.uniforms.tSrc.value = blRT.texture; gauss.uniforms.dir.value.set(2, 0); pass(gauss, blRT2);
    gauss.uniforms.tSrc.value = blRT2.texture; gauss.uniforms.dir.value.set(0, 2); pass(gauss, blRT);
    const u = comp.uniforms; u.exposure.value = renderer.toneMappingExposure; u.time.value = (performance.now() % 10000) / 1000;
    u.bloom.value = .18 + night * .55; u.aoAmt.value = 1 - night * .35; u.warm.value = INDIA ? 1.2 : .7;
    pass(comp, ldrRT); pass(fxaa, null);
  }
  return { on:true, render };
})();
