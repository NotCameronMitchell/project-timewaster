// The rendering core: three.js, lit cut-out figures, and one post chain (focus, bloom, grade, wipe).
// Views (worldview, fightview, vistaview) each own a scene and a camera and are drawn by Stage.render().
// Units: 1 = one map tile. +x right, +z towards the viewer, +y up.

const Stage = (() => {
  let renderer, quad, quadScene, quadCam, rtScene, rtHalf = [], rtBlur, lost = false;
  const st = {ready: false, w: 1, h: 1, tier: 2, time: 0, aspect: 1};
  const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false});
  const T = () => ({value: null});
  let mDown, mUp, mOut;

  st.init = canvas => {
    try { renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'}); } catch { return false; }
    if (!renderer.capabilities.isWebGL2) return false;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
    st.renderer = renderer;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => lost = false);
    quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene = new THREE.Scene(); quadScene.add(quad);
    mDown = pass(`varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float cut;
      vec3 s(vec2 o){ vec3 c = min(texture2D(t, u + o * px).rgb, vec3(24.)); float b = max(c.r, max(c.g, c.b)); return c * mix(1., smoothstep(cut * .6, cut * 1.6, b), step(.001, cut)); }
      void main(){ gl_FragColor = vec4(s(vec2(0.)) * .5 + (s(vec2(1.,1.)) + s(vec2(-1.,1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,-1.))) * .125, 1.); }`, {t: T(), px: {value: new THREE.Vector2()}, cut: {value: 0}});
    mUp = pass(`varying vec2 u; uniform sampler2D t, base; uniform vec2 px; uniform float k;
      void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, u + vec2(x, y) * px).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) / 16.;
        gl_FragColor = vec4(c * k + texture2D(base, u).rgb, 1.); }`, {t: T(), base: T(), px: {value: new THREE.Vector2()}, k: {value: .8}});
    mOut = pass(`varying vec2 u; uniform sampler2D t, soft, glow, depth; uniform float near, far, focus, range, blur, bloom, exposure, vig, time, wipe, dawn, sat; uniform vec3 lift, gain; uniform vec2 res, wipeAt;
      float z(vec2 p){ float d = texture2D(depth, p).x * 2. - 1.; return 2. * near * far / (far + near - d * (far - near)); }
      vec3 aces(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 p = 1.5 / res; float d = z(u);
        float coc = clamp((abs(d - focus) - range) / (range * 2.5), 0., 1.) * blur;
        vec3 c = texture2D(t, u).rgb;
        vec3 b = texture2D(soft, u).rgb * .4 + (texture2D(soft, u + p * vec2(2., .5)).rgb + texture2D(soft, u + p * vec2(-2., -.5)).rgb + texture2D(soft, u + p * vec2(.5, -2.)).rgb + texture2D(soft, u + p * vec2(-.5, 2.)).rgb) * .15;
        c = mix(c, b, coc);
        c += texture2D(glow, u).rgb * bloom;
        c *= exposure; float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat);
        c = c * gain + lift; c = aces(max(c, 0.));
        vec2 q = u - .5; c *= 1. - vig * smoothstep(.18, .85, dot(q, q) * 2.2);
        c = mix(c * 12.92, 1.055 * pow(max(c, 1e-4), vec3(1. / 2.4)) - .055, step(.0031308, c));
        c += (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) * .022;
        // the wipe is a candle being cupped: a ragged circle closing on wipeAt
        vec2 w = (u - wipeAt) * vec2(res.x / res.y, 1.); float a = atan(w.y, w.x), r = (1. - wipe) * 1.7;
        float edge = r + .02 * sin(a * 9. + time * 3.) + .012 * sin(a * 23. - time * 5.);
        float m = wipe <= 0. ? 1. : smoothstep(edge, edge - .12, length(w) + .001);
        if (wipe > 0. && wipe < 1.) c += vec3(1., .45, .1) * .5 * smoothstep(.1, 0., abs(length(w) - edge + .06)) * m;
        gl_FragColor = vec4(c * m, 1.); }`,
      {t: T(), soft: T(), glow: T(), depth: T(), near: {value: .1}, far: {value: 100}, focus: {value: 10}, range: {value: 3}, blur: {value: 1}, bloom: {value: .5}, exposure: {value: 1}, vig: {value: .5}, time: {value: 0}, wipe: {value: 0}, dawn: {value: 0}, sat: {value: 1}, lift: {value: new THREE.Vector3()}, gain: {value: new THREE.Vector3(1, 1, 1)}, res: {value: new THREE.Vector2()}, wipeAt: {value: new THREE.Vector2(.5, .5)}});
    st.ready = true; st.resize(); return true;
  };

  st.resize = () => {
    if (!st.ready) return;
    const c = renderer.domElement, dpr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.75][st.tier]);
    st.w = Math.max(2, Math.round(c.clientWidth * dpr)); st.h = Math.max(2, Math.round(c.clientHeight * dpr));
    const cap = [900, 1400, 2000][st.tier], k = Math.min(1, cap / Math.max(st.w, st.h)); st.w = Math.round(st.w * k); st.h = Math.round(st.h * k);
    st.aspect = st.w / st.h; renderer.setPixelRatio(1); renderer.setSize(st.w, st.h, false);
    [rtScene, rtBlur, ...rtHalf].forEach(r => r?.dispose());
    const mk = (w, h, o) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {type: THREE.HalfFloatType, ...o});
    rtScene = mk(st.w, st.h, {samples: st.tier > 1 ? 4 : 0, depthTexture: new THREE.DepthTexture(st.w, st.h)});
    rtBlur = mk(st.w / 2, st.h / 2, {depthBuffer: false}); rtHalf = [];
    for (let i = 1; i <= 6; i++) rtHalf.push(mk(st.w >> i, st.h >> i, {depthBuffer: false}), mk(st.w >> i, st.h >> i, {depthBuffer: false}));
    mOut.uniforms.res.value.set(st.w, st.h);
  };
  const run = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };

  // opts: focus, range (world distance from camera kept sharp), blur 0..1, bloom, cut (bloom threshold),
  //       exposure, vig, sat, lift [r,g,b], gain [r,g,b], wipe 0..1, wipeAt [x,y] in 0..1
  st.render = (scene, camera, opts = {}) => {
    if (lost) return;
    const o = {focus: 10, range: 3, blur: 1, bloom: .45, cut: 1, exposure: 1, vig: .5, sat: 1, lift: [0, 0, 0], gain: [1, 1, 1], wipe: 0, wipeAt: [.5, .5], ...opts}, U = mOut.uniforms;
    if (camera.isPerspectiveCamera && Math.abs(camera.aspect - st.aspect) > 1e-3) { camera.aspect = st.aspect; camera.updateProjectionMatrix(); }
    renderer.info.reset(); renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
    let src = rtScene.texture, n = rtHalf.length / 2; const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    mDown.uniforms.cut.value = 0; mDown.uniforms.t.value = src; mDown.uniforms.px.value.set(1.5 / st.w, 1.5 / st.h); run(mDown, rtBlur);
    for (let i = 0; i < n; i++) { const r = rtHalf[i * 2]; mDown.uniforms.cut.value = i ? 0 : o.cut; mDown.uniforms.t.value = src; mDown.uniforms.px.value.set(.5 / r.width, .5 / r.height); run(mDown, r); src = r.texture; }
    for (let i = n - 2; i >= 0; i--) { mUp.uniforms.t.value = src; mUp.uniforms.base.value = rtHalf[i * 2].texture; mUp.uniforms.px.value.set(1 / rtHalf[i * 2 + 2].width, 1 / rtHalf[i * 2 + 2].height); run(mUp, rtHalf[i * 2 + 1]); src = rtHalf[i * 2 + 1].texture; }
    U.t.value = rtScene.texture; U.soft.value = rtBlur.texture; U.glow.value = src; U.depth.value = rtScene.depthTexture; U.near.value = camera.near; U.far.value = camera.far;
    for (const k of ['focus', 'range', 'blur', 'bloom', 'exposure', 'vig', 'sat', 'wipe']) U[k].value = o[k];
    U.lift.value.set(...o.lift); U.gain.value.set(...o.gain); U.wipeAt.value.set(...o.wipeAt); U.time.value = st.time % 100;
    run(mOut, null); renderer.shadowMap.autoUpdate = auto;
  };

  // drops a tier when frames run long; called once per displayed frame with its duration in ms
  let slow = 0, seen = 0;
  st.pace = ms => { if (ms > 250) return; seen++; slow += ms > 27 ? 1 : 0; if (seen >= 90) { if (slow > 50 && st.tier > 0) { st.tier--; st.resize(); } seen = slow = 0; } };

  // ------------------------------------------------------------ helpers for views and art

  st.texture = (canvas, {srgb = true, smooth = false} = {}) => {
    const t = new THREE.CanvasTexture(canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
  };
  // A frame of art is {w, h, color: canvas, normal: canvas, glow: canvas|null, ppu}. ppu = art pixels per world unit.
  // Returns a standing cut-out whose origin is bottom centre. Swap frames with figure.show(frame).
  const cache = new Map();
  const maps = f => { let m = cache.get(f); if (!m) cache.set(f, m = {map: st.texture(f.color, {smooth: f.smooth}), normalMap: f.normal && st.texture(f.normal, {srgb: false, smooth: true}), emissiveMap: f.glow && st.texture(f.glow, {smooth: f.smooth})}); return m; };
  const plane = new THREE.PlaneGeometry(1, 1); plane.translate(0, .5, 0);
  st.figure = (frame, {roughness = .85, glow = 1.6, shadow = true} = {}) => {
    const mat = new THREE.MeshStandardMaterial({alphaTest: .5, roughness, metalness: 0, side: THREE.DoubleSide, normalScale: new THREE.Vector2(1.1, 1.1)});
    const m = new THREE.Mesh(plane, mat); m.castShadow = shadow; m.receiveShadow = true;
    m.show = (f, flip = false) => {
      if (m.frame !== f) { const t = maps(f); mat.map = t.map; mat.normalMap = t.normalMap || null; mat.emissiveMap = t.emissiveMap || null; mat.emissive.set(t.emissiveMap ? 0xffffff : 0); mat.emissiveIntensity = glow; if (!m.frame || !!m.frame.glow !== !!f.glow) mat.needsUpdate = true; m.frame = f; }
      m.scale.set(f.w / f.ppu * (flip ? -1 : 1), f.h / f.ppu, 1);
    };
    m.show(frame); return m;
  };
  // soft round additive glow, for flames and haze
  let glowTex;
  st.glow = (color, size, strength = 1) => {
    if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.42)'); r.addColorStop(.6, 'rgba(255,255,255,.09)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: new THREE.Color(color).multiplyScalar(strength), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false})); s.scale.setScalar(size); return s;
  };
  st.flicker = (seed = 0) => { const t = st.time + seed * 7.3; return 1 + .07 * Math.sin(t * 9.1) + .05 * Math.sin(t * 15.7 + 1) + .04 * Math.sin(t * 27.3 + 2); };
  return st;
})();
