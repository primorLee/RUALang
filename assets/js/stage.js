export const open = async (T, F) => {
  const raw = async f => { const b = await (await fetch(f)).arrayBuffer(), h = new Uint8Array(b, 0, 2); return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; };
  const [meta, bin] = await Promise.all([fetch(F.json).then(r => r.json()), raw(F.bin)]);
  const R = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }), S = new T.Scene(), gl = R.getContext();
  R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping;
  const room = new T.Scene(), glow = (v, s, p) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(...p); room.add(m); };
  room.add(new T.Mesh(new T.BoxGeometry(20, 20, 12), new T.MeshBasicMaterial({ color: new T.Color(.40, .425, .46), side: T.BackSide })));
  glow(7, [6, 6, .2], [0, 0, 5.8]); glow(4.2, [.2, 5, 3], [9.7, -2, 1.5]); glow(2.6, [5, .2, 3], [-2, -9.7, 2]); glow(1.6, [.2, 6, 2.5], [-9.7, 1, 1]); glow(1.4, [6, .2, 2.5], [2, 9.7, 1]);
  S.environment = new T.PMREMGenerator(R).fromScene(room, .035).texture; S.environmentIntensity = .5;
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, vec = c => new T.Vector3(...c.map(v => lin(v / 255)));
  const back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { a: { value: vec([245, 247, 250]) }, b: { value: vec([224, 230, 237]) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,1.,u.y)),1.);\n#include <colorspace_fragment>\n}', depthTest: false, depthWrite: false })); back.frustumCulled = false; back.renderOrder = -10; S.add(back);
  const floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ color: 0x22304a, opacity: .3 })); floor.receiveShadow = true; floor.renderOrder = -5; S.add(floor);
  const aim = new T.Vector3(-.2, 0, .2), light = (from, power, size, soft) => { const l = new T.DirectionalLight(0xffffff, power), c = l.shadow.camera; l.castShadow = true; l.shadow.mapSize.set(size, size); c.left = c.bottom = -1.05; c.right = c.top = 1.05; c.near = .3; c.far = 7; l.shadow.bias = -.0004; l.shadow.normalBias = .008; l.shadow.radius = soft; l.position.copy(aim).addScaledVector(new T.Vector3(...from).normalize(), 3.4); l.target.position.copy(aim); S.add(l, l.target); return l; };
  light([-.30, -.62, .86], 1.5, 2048, 3.2); light([.42, .30, 1], .8, 1024, 5);
  const tl = new T.TextureLoader(), node = await Promise.all(meta.meshes.map(async m => {
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Uint16Array(bin, m.p[0], m.p[1]), 4, true)); if (m.uv) G.setAttribute('uv', new T.BufferAttribute(new Float32Array(bin, m.uv[0], m.uv[1]), 2));
    if (m.c) { const c = new Uint8Array(bin, m.c[0], m.c[1]), f = new Float32Array(c.length / 4 * 3); for (let i = 0; i < f.length; i++) f[i] = lin(c[Math.floor(i / 3) * 4 + i % 3] / 255); G.setAttribute('color', new T.BufferAttribute(f, 3)); }
    G.setIndex(new T.BufferAttribute(new (m.wide ? Uint32Array : Uint16Array)(bin, m.i[0], m.i[1]), 1));
    const n = new Int8Array(bin, m.n[0], m.n[1]), N = new Float32Array(n.length / 4 * 3); for (let i = 0; i < N.length / 3; i++) { const v = [0, 1, 2].map(k => n[4 * i + k] / 127 * m.size[k]), l = Math.hypot(...v) || 1; for (let k = 0; k < 3; k++) N[3 * i + k] = v[k] / l; } G.setAttribute('normal', new T.BufferAttribute(N, 3));
    const robot = /^(robot0|gripper0)/.test(m.body), M = new T.MeshPhysicalMaterial({ color: robot ? 0xf1f3f6 : 0xffffff, vertexColors: !!m.c, roughness: robot ? .4 : /basket/.test(m.body) ? .92 : .52, metalness: 0, clearcoat: robot ? .3 : 0, clearcoatRoughness: .3, side: T.DoubleSide });
    if (m.tex) { M.map = await tl.loadAsync(F.tex[m.tex]); M.map.flipY = false; M.map.colorSpace = T.SRGBColorSpace; M.map.anisotropy = 8; M.map.wrapS = M.map.wrapT = T.RepeatWrapping; }
    const o = new T.Group(), k = new T.Mesh(G, M); k.position.set(...m.lo); k.scale.set(...m.size); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; o.add(k); S.add(o); return o;
  }));
  const N = node.length, qa = new T.Quaternion(), qb = new T.Quaternion(), P = Object.fromEntries(await Promise.all(Object.entries(F.pose).map(async ([k, f]) => { const a = new Int16Array(await raw(f)); return [k, { a, n: a.length / N / 7 }]; })));
  const put = ({ a, n }, sec) => { const x = Math.max(0, Math.min(n - 1, sec * 60)), i = Math.floor(x), j = Math.min(n - 1, i + 1), w = x - i; for (let b = 0; b < N; b++) { const p = (i * N + b) * 7, q = (j * N + b) * 7, o = node[b], at = k => (a[p + k] + (a[q + k] - a[p + k]) * w) * 1e-4; o.position.set(at(0), at(1), at(2)); qa.set(a[p + 3], a[p + 4], a[p + 5], a[p + 6]).normalize(); qb.set(a[q + 3], a[q + 4], a[q + 5], a[q + 6]).normalize(); o.quaternion.slerpQuaternions(qa, qb, w); } };
  const cam = new T.PerspectiveCamera(30, 1, .1, 40), home = { az: -48, el: 24, r: 2.04, at: [-.26, .01, .268] }; cam.up.set(0, 0, 1); let W = 0, H = 0;
  const draw = (cv, key, sec, v = home) => {
    const w = cv.width, h = cv.height; if (!w || !h) return; if (w > W || h > H) { W = Math.max(W, w); H = Math.max(H, h); R.setSize(W, H, false); }
    put(P[key], sec); const a = v.az * Math.PI / 180, e = v.el * Math.PI / 180, far = v.r * Math.max(1, 1.06 * h / w); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(v.at[0] + far * Math.cos(e) * Math.cos(a), v.at[1] + far * Math.cos(e) * Math.sin(a), v.at[2] + far * Math.sin(e)); cam.lookAt(...v.at);
    R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.render(S, cam); (cv._c ??= cv.getContext('2d', { alpha: false })).drawImage(R.domElement, 0, H - h, w, h, 0, 0, w, h);
  };
  return { draw, home, len: k => P[k].n / 60, lost: () => gl.isContextLost() };
};
