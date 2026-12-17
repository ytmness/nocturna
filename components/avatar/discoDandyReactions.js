/**
 * DiscoDandyReactions v2 — animación procedural de la mascota 3D "Disco Dandy" de Nocturna.
 *
 * v2: parpadeo, boca animada (lip-flap al hablar), ojos que miran, brazos con skinning
 * procedural (huesos de hombro creados en código) y movimientos más lentos y suaves.
 *
 * Uso (three.js):
 *   const fx = new DiscoDandyReactions(gltf.scene, { scene });
 *   fx.setState('saludando');
 *   // cada frame: fx.update(dt); fx.updateEnvironment(dt);
 *
 * Requisitos del modelo: disco-dandy-web.glb v2 (origen en la base, mira a +Z, altura ~1.9,
 * con el nodo "MouthPatch" que tapa la boca pintada en la textura).
 *
 * API pública (igual que v1):
 *   setState(name)  'idle' | 'saludando' | 'pensando' | 'hablando' | 'festejando' | 'error'
 *   update(dt), getState(), onStateChange(cb), burstConfetti(), dispose()
 *   updateEnvironment(dt), setEnvRotationSpeed(v)
 *   createNeonClubEnvironment(renderer)
 */
import * as THREE from 'three';

export const DISCO_DANDY_STATES = ['idle', 'saludando', 'pensando', 'hablando', 'festejando', 'error'];
export const DISCO_DANDY_LABELS = {
  idle: 'En reposo', saludando: 'Saludando', pensando: 'Pensando',
  hablando: 'Hablando', festejando: 'Festejando', error: 'Error',
};

const TAU = Math.PI * 2;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const hop = (x) => Math.sin(Math.PI * clamp01(x));
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

// ---- Constantes medidas sobre disco-dandy-web.glb (espacio del modelo, origen en la base) ----
const BALL_CENTER = new THREE.Vector3(-0.0004, 0.8213, 0.0117);
const EYE_L = new THREE.Vector2(-0.255, 0.805); // x,y frontal (la cara mira a +Z)
const EYE_R = new THREE.Vector2(0.257, 0.805);
const MOUTH = new THREE.Vector2(0.0, 0.692);
const REF_HEIGHT = 1.903;

function zeroPose() {
  return {
    px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1,
    // brazos: L = lado x<0 (derecha del personaje), R = lado x>0. z = alzar hacia afuera, x = adelante(-)
    alz: 0, alx: 0, arz: 0, arx: 0,
  };
}

// Poses del cuerpo y brazos. t = segundos desde que se entró al estado. Todo lento y suave.
const POSES = {
  idle(t, p) {
    const b = Math.sin(t * 1.15);
    p.py += 0.022 * (0.5 + 0.5 * Math.sin(t * 0.8));
    p.sy *= 1 + 0.014 * b; p.sx *= 1 - 0.008 * b; p.sz *= 1 - 0.008 * b;
    p.rz += 0.018 * Math.sin(t * 0.4);
    p.ry += 0.05 * Math.sin(t * 0.27);
    p.alz += -0.06 - 0.05 * Math.sin(t * 0.9);
    p.arz += 0.06 + 0.05 * Math.sin(t * 0.9 + 1.3);
    p.alx += -0.04 * Math.sin(t * 0.6); p.arx += -0.04 * Math.sin(t * 0.6 + 2);
  },
  saludando(t, p) {
    const e = smooth(t / 0.8);
    const intro = t < 0.9 ? hop(t / 0.9) : 0;
    p.py += 0.07 * intro + 0.012 * Math.sin(t * 2.2) * e;
    p.rz += e * (-0.10 + 0.035 * Math.sin(t * 2.6));
    p.ry += e * (-0.10 + 0.04 * Math.sin(t * 1.3));
    p.sy *= 1 + 0.03 * intro;
    // brazo derecho (x>0) arriba agitando la mano, el otro relajado
    p.arz += e * (1.45 + 0.22 * Math.sin(t * 5.2));
    p.arx += e * (-0.38 + 0.05 * Math.sin(t * 5.2 + 0.6));
    p.alz += -0.08 - 0.04 * Math.sin(t * 1.1);
  },
  pensando(t, p) {
    const c = (t % 5.0) / 5.0;
    const tilt = c < 0.3 ? smooth(c / 0.3) : c < 0.8 ? 1 : 1 - smooth((c - 0.8) / 0.2);
    const e = smooth(t / 1.0);
    const k = 0.55 + 0.45 * tilt;
    p.rz += e * 0.16 * k;
    p.rx += e * -0.04 * k;
    p.ry += e * (-0.18 * k + 0.02 * Math.sin(t * 0.7));
    p.py += 0.01 * (0.5 + 0.5 * Math.sin(t * 0.7));
    // mano hacia la barbilla (brazo x<0 adelante y hacia adentro)
    p.alx += e * (-1.05 + 0.03 * Math.sin(t * 1.4));
    p.alz += e * (-0.38 + 0.03 * Math.sin(t * 1.1));
    p.arz += 0.08 + 0.03 * Math.sin(t * 0.9);
  },
  hablando(t, p) {
    const b = 0.5 + 0.5 * Math.sin(t * 3.4);
    p.py += 0.025 * b;
    p.sy *= 1 + 0.014 * b; p.sx *= 1 - 0.008 * b; p.sz *= 1 - 0.008 * b;
    p.rz += 0.03 * Math.sin(t * 1.2);
    p.ry += 0.06 * Math.sin(t * 0.9);
    p.rx += 0.015 * Math.sin(t * 2.1);
    // gestos suaves alternados
    const gL = 0.5 + 0.5 * Math.sin(t * 1.7), gR = 0.5 + 0.5 * Math.sin(t * 1.7 + 2.2);
    p.alz += -0.1 - 0.32 * gL; p.alx += -0.15 - 0.3 * gL;
    p.arz += 0.1 + 0.32 * gR; p.arx += -0.15 - 0.3 * gR;
  },
  festejando(t, p) {
    const period = 1.6;
    const u = (t % period) / period;
    const air = u < 0.75 ? hop(u / 0.75) : 0;
    const land = u >= 0.75 ? hop((u - 0.75) / 0.25) : 0;
    const e = smooth(t / 0.6);
    p.py += 0.22 * air * e;
    p.sy *= 1 + 0.06 * air - 0.07 * land;
    p.sx *= 1 - 0.03 * air + 0.05 * land; p.sz *= 1 - 0.03 * air + 0.05 * land;
    p.ry += 0.32 * Math.sin(t * 1.6) * e;   // vaivén en vez del giro 360 rápido
    p.rz += 0.05 * Math.sin(t * 3.2) * e;
    // los dos brazos arriba
    const pump = 0.14 * Math.sin(t * 4.0);
    p.alz += e * (-1.6 - pump); p.arz += e * (1.6 + pump);
    p.alx += e * -0.4; p.arx += e * -0.4;
  },
  error(t, p) {
    const decay = Math.exp(-t * 1.6);
    const shake = Math.sin(t * 22) * decay;
    p.px += 0.045 * shake;
    p.rz += -0.04 * shake;
    const s = t < 0.35 ? 1 - 0.1 * smooth(t / 0.35) : 0.9 + 0.01 * Math.sin((t - 0.35) * 3) * Math.exp(-(t - 0.35));
    p.sx *= s; p.sy *= s; p.sz *= s;
    p.rx += 0.06 * smooth(t / 0.5);           // cabizbajo
    p.alz += 0.1; p.arz += -0.1;            // brazos pegados, apenados
    p.alx += -0.3 - 0.04 * shake; p.arx += -0.3 + 0.04 * shake;
  },
};

// Parámetros de cara por estado (los ojos/boca se suavizan hacia estos valores).
const FACE = {
  idle:       { lidU: 0.0, lidL: 0.0, lookX: 0, lookY: 0, smile: 0.045, open: 0.0, width: 0.118, wave: 0, tilt: 0 },
  saludando:  { lidU: 0.0, lidL: 0.15, lookX: 0, lookY: 0.005, smile: 0.055, open: 0.028, width: 0.122, wave: 0, tilt: 0 },
  pensando:   { lidU: 0.18, lidL: 0.0, lookX: 0.028, lookY: 0.032, smile: 0.004, open: 0.0, width: 0.075, wave: 0, tilt: 0.018 },
  hablando:   { lidU: 0.0, lidL: 0.05, lookX: 0, lookY: 0, smile: 0.04, open: 0.0, width: 0.112, wave: 0, tilt: 0 },
  festejando: { lidU: 0.0, lidL: 0.42, lookX: 0, lookY: 0.01, smile: 0.06, open: 0.07, width: 0.128, wave: 0, tilt: 0 },
  error:      { lidU: 0.32, lidL: 0.0, lookX: 0, lookY: -0.018, smile: -0.03, open: 0.0, width: 0.095, wave: 1, tilt: 0 },
};

function frameFor(dir) {
  const z = dir.clone().normalize();
  const x = new THREE.Vector3(0, 1, 0).cross(z).normalize();
  const y = z.clone().cross(x).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

// Malla de "casquete": rejilla en (u,v) del plano tangente proyectada a una esfera de radio rr.
class CapMesh extends THREE.Mesh {
  constructor(nu, nv, material, radius) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nu * nv * 3), 3));
    const idx = [];
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    g.setIndex(idx);
    super(g, material);
    this.nu = nu; this.nv = nv; this.radius = radius;
    this.frustumCulled = false;
  }
  // fn(i/(nu-1), j/(nv-1)) -> [u, v]
  build(fn, lift = 0) {
    const pos = this.geometry.attributes.position; const a = pos.array;
    const R = this.radius + lift; const t = new THREE.Vector3();
    for (let j = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++) {
      const [u, v] = fn(i / (this.nu - 1), j / (this.nv - 1));
      t.set(u, v, this.radius).normalize().multiplyScalar(R);
      const k = (j * this.nu + i) * 3; a[k] = t.x; a[k + 1] = t.y; a[k + 2] = t.z;
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
  }
}
const ellipseFn = (a, b, cu = 0, cv = 0) => (s, r) => {
  const ang = s * TAU; return [cu + Math.cos(ang) * a * r, cv + Math.sin(ang) * b * r];
};

export class DiscoDandyReactions {
  constructor(model, opts = {}) {
    this.model = model;
    this.scene = opts.scene || model.parent || model;
    this.blendTime = opts.blendTime ?? 0.6;
    this.state = 'idle'; this.prevState = 'idle';
    this.stateTime = 0; this.prevStateTime = 0; this.blend = 1; this.time = 0;
    this.listeners = new Set();
    this.envRotationSpeed = opts.envRotationSpeed ?? 0.12;
    this._disposables = [];

    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    this.height = Math.max(0.001, box.max.y - box.min.y);
    this.unit = this.height / 1.9;

    this.pivot = new THREE.Group(); this.pivot.name = 'DiscoDandyPivot';
    const parent = model.parent;
    if (parent) parent.add(this.pivot);
    this.pivot.add(model);
    model.updateMatrixWorld(true);

    this._findBody();
    if (opts.face !== false && this.body) this._initFace();
    if (opts.arms !== false && this.body) this._initArms();

    this._a = zeroPose(); this._b = zeroPose();
    const f = FACE.idle; this.face = { ...f, blink: 0 };
    this._nextBlink = 1.2; this._blinkT = -1;
    this._syll = 0; this._syllT = 0; this._syllTarget = 0; this._talk = 0;

    this.confetti = null;
    if (opts.confetti !== false) this._initConfetti(opts.confettiCount ?? 140);
  }

  _findBody() {
    let best = null, bestN = 0;
    // Si este clon ya se inicializó antes (remontaje en React StrictMode), el cuerpo ya es SkinnedMesh.
    let prevSkinned = null;
    this.model.traverse((o) => { if (o.isSkinnedMesh && o.skeleton && o.skeleton.bones.some((b) => b.name === 'dd_root')) prevSkinned = o; });
    if (prevSkinned) { this.body = prevSkinned; this._reuseRig = true; return; }
    this.model.traverse((o) => {
      if (o.isMesh && !o.isSkinnedMesh && o.name !== 'MouthPatch') {
        const n = o.geometry.attributes.position.count; if (n > bestN) { best = o; bestN = n; }
      }
    });
    this.body = best;
    // model-space <- mesh-local
    this._toModel = (m) => new THREE.Matrix4().copy(this.model.matrixWorld).invert().multiply(m.matrixWorld);
  }

  // ---------- cara ----------
  _initFace() {
    const s = REF_HEIGHT / 1.9 * this.unit; // escala si el modelo vino reescalado (normalmente 1)
    const k = this.height / REF_HEIGHT;
    const C = BALL_CENTER.clone().multiplyScalar(k);
    this.faceRoot = new THREE.Group(); this.faceRoot.name = 'DiscoDandyFace';
    this.faceRoot.position.copy(C);
    this.model.add(this.faceRoot);
    this.model.updateMatrixWorld(true);

    // radio de la superficie en cada punto (raycast contra el cuerpo)
    const ray = new THREE.Raycaster();
    const toWorld = this.model.matrixWorld;
    const surfR = (x, y) => {
      const p = new THREE.Vector3(x * k, y * k, 0);
      const dir = new THREE.Vector3(p.x - C.x, p.y - C.y, Math.sqrt(Math.max(0.01, (0.68 * k) ** 2 - (p.x - C.x) ** 2 - (p.y - C.y) ** 2))).normalize();
      const o = C.clone().addScaledVector(dir, 2 * k).applyMatrix4(toWorld);
      const cw = C.clone().applyMatrix4(toWorld);
      ray.set(o, cw.sub(o).normalize());
      const hit = ray.intersectObject(this.body, true)[0];
      let r = 0.66 * k;
      if (hit) r = hit.point.clone().applyMatrix4(new THREE.Matrix4().copy(toWorld).invert()).distanceTo(C);
      return { dir, r };
    };
    const maxR = (x, y, rx, ry) => {
      let best = surfR(x, y);
      for (const [dx, dy] of [[rx, 0], [-rx, 0], [0, ry], [0, -ry], [rx * 0.7, ry * 0.7], [-rx * 0.7, -ry * 0.7]]) {
        const s2 = surfR(x + dx, y + dy); if (s2.r > best.r) best = { dir: best.dir, r: s2.r };
      }
      return best;
    };

    const mat = (o) => { const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o }); this._disposables.push(m); return m; };
    const basic = (o) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...o }); this._disposables.push(m); return m; };
    const rimM = mat({ color: 0x8d8a88, roughness: 0.5, metalness: 0.1 });
    const creamM = mat({ color: 0xf1e8d8, roughness: 0.45, metalness: 0.0 });
    const pupilM = mat({ color: 0x040306, roughness: 0.12, metalness: 0.2 });
    const hiM = basic({ color: 0xfff1c9 });
    const lidM = mat({ color: 0xb4b1bf, roughness: 0.38, metalness: 0.55 });
    const lashM = mat({ color: 0x17121d, roughness: 0.5, metalness: 0.0 });
    const mouthM = mat({ color: 0x0c060c, roughness: 0.3, metalness: 0.0 });
    const mouthRimM = mat({ color: 0x8f8c92, roughness: 0.4, metalness: 0.3 });
    const tongueM = mat({ color: 0xe0527e, roughness: 0.5, metalness: 0.0 });

    this.eyes = [];
    for (const E of [EYE_L, EYE_R]) {
      const { dir, r } = maxR(E.x, E.y, 0.08, 0.1);
      const R = r + 0.004 * k;
      const g = new THREE.Group(); g.quaternion.copy(frameFor(dir)); this.faceRoot.add(g);
      const A = 0.108 * k, B = 0.134 * k;
      const rim = new CapMesh(33, 6, rimM, R); rim.build(ellipseFn(A + 0.008 * k, B + 0.008 * k), 0);
      const cream = new CapMesh(33, 6, creamM, R); cream.build(ellipseFn(A, B), 0.002 * k);
      const pupil = new CapMesh(25, 5, pupilM, R);
      const hi = [new CapMesh(13, 3, hiM, R), new CapMesh(9, 3, hiM, R), new CapMesh(9, 3, hiM, R)];
      const lidU = new CapMesh(17, 7, lidM, R), lidL = new CapMesh(17, 7, lidM, R);
      const lash = new CapMesh(17, 2, lashM, R);
      for (const m of [rim, cream, pupil, ...hi, lidL, lidU, lash]) g.add(m);
      this.eyes.push({ g, R, A, B, rim, cream, pupil, hi, lidU, lidL, lash, k, side: Math.sign(E.x) });
    }
    {
      const { dir, r } = maxR(MOUTH.x, MOUTH.y, 0.1, 0.04);
      const R = Math.max(r, 0.6586 * k) + 0.003 * k;
      const g = new THREE.Group(); g.quaternion.copy(frameFor(dir)); this.faceRoot.add(g);
      const rim = new CapMesh(33, 2, mouthRimM, R), inner = new CapMesh(33, 2, mouthM, R), tongue = new CapMesh(17, 4, tongueM, R);
      g.add(rim, inner, tongue);
      this.mouth = { g, R, rim, inner, tongue, k };
    }
  }

  _updateFace(dt) {
    if (!this.eyes) return;
    const tgt = FACE[this.state];
    const F = this.face;
    for (const key of ['lidU', 'lidL', 'lookX', 'lookY', 'smile', 'width', 'wave', 'tilt']) F[key] = damp(F[key], tgt[key], 5.0, dt);
    // lip-flap irregular al hablar
    let open = tgt.open;
    if (this.state === 'hablando') {
      this._syllT -= dt;
      if (this._syllT <= 0) {
        this._syll++;
        const r1 = hash(this._syll), r2 = hash(this._syll * 3.7 + 1);
        const pause = r2 < 0.12;
        this._syllT = pause ? 0.22 + 0.2 * r1 : 0.11 + 0.12 * r1;
        this._syllTarget = pause ? 0 : 0.018 + 0.05 * r2;
      }
      open = this._syllTarget;
      F.open = damp(F.open ?? 0, open, 22, dt);
    } else {
      F.open = damp(F.open ?? 0, open, 6, dt);
    }
    // parpadeo natural 2.5–5 s, ~150 ms
    this._nextBlink -= dt;
    if (this._nextBlink <= 0 && this._blinkT < 0) { this._blinkT = 0; this._nextBlink = 2.5 + 2.5 * hash(this.time * 13.1); }
    let blink = 0;
    if (this._blinkT >= 0) {
      this._blinkT += dt; const d = 0.15;
      blink = Math.sin(Math.PI * clamp01(this._blinkT / d));
      if (this._blinkT > d) this._blinkT = -1;
    }
    // mirada: pequeño "saccade" en idle
    let lx = F.lookX, ly = F.lookY;
    if (this.state === 'idle' || this.state === 'hablando') {
      const sIdx = Math.floor(this.time / 1.9);
      lx += (hash(sIdx) - 0.5) * 0.02; ly += (hash(sIdx + 7) - 0.5) * 0.012;
    }
    this._lx = damp(this._lx ?? 0, lx, 9, dt); this._ly = damp(this._ly ?? 0, ly, 9, dt);

    for (const e of this.eyes) {
      const { A, B, k } = e;
      const px = this._lx * k, py = this._ly * k;
      const pa = 0.074 * k, pb = 0.094 * k;
      e.pupil.build(ellipseFn(pa, pb, px, py), 0.004 * k);
      e.hi[0].build(ellipseFn(0.017 * k, 0.019 * k, px - 0.028 * k, py + 0.04 * k), 0.006 * k);
      e.hi[1].build(ellipseFn(0.009 * k, 0.009 * k, px - 0.032 * k, py - 0.045 * k), 0.006 * k);
      e.hi[2].build(ellipseFn(0.009 * k, 0.009 * k, px + 0.026 * k, py - 0.048 * k), 0.006 * k);
      // párpados
      const cU = clamp01(Math.max(F.lidU, blink)), cL = clamp01(Math.max(F.lidL, blink));
      const meet = -0.3 * B;
      const AA = A + 0.012 * k, BB = B + 0.012 * k;
      // inclinación del párpado (preocupado en error, interior arriba)
      const tilt = this.state === 'error' ? -e.side * 0.25 * F.lidU : 0;
      const topY = (u) => BB * Math.sqrt(Math.max(0, 1 - (u / AA) ** 2));
      const edgeU = (u) => { const top = topY(u); const target = meet + tilt * u * 1.6; return top + (target - top) * cU; };
      const edgeL = (u) => { const bot = -topY(u); const target = meet; return bot + (target - bot) * cL; };
      e.lidU.visible = cU > 0.01; e.lash.visible = cU > 0.01;
      e.lidL.visible = cL > 0.01;
      e.lidU.build((s, r) => { const u = (s * 2 - 1) * AA; const t = topY(u), b = Math.min(t, edgeU(u)); return [u, t + (b - t) * r]; }, 0.009 * k);
      e.lidL.build((s, r) => { const u = (s * 2 - 1) * AA; const b = -topY(u), t = Math.max(b, edgeL(u)); return [u, b + (t - b) * r]; }, 0.009 * k);
      e.lash.build((s, r) => { const u = (s * 2 - 1) * AA * 0.96; const y = Math.max(-topY(u), edgeU(u)); return [u, y + (0.5 - r) * 0.012 * k]; }, 0.0105 * k);
    }
    // boca
    const M = this.mouth; const k = M.k;
    const w = F.width * k, sm = F.smile * k, op = F.open * k, wave = F.wave, tl = F.tilt * k;
    const h = 0.024 * k;
    const center = (s) => sm * (s * s - 0.4) + tl * s + wave * 0.012 * k * Math.sin(s * Math.PI * 2.5 + this.time * 2.0);
    const env = (s) => Math.sqrt(Math.max(0, 1 - s * s));
    const upper = (s) => center(s) + (h * 0.5 + op * 0.25) * Math.pow(env(s), 0.6);
    const lower = (s) => center(s) - (h * 0.5 + op) * Math.pow(env(s), 0.6);
    const pad = 0.007 * k;
    M.rim.build((s, r) => { const x = s * 2 - 1; return [x * (w + pad), r ? upper(x) + pad : lower(x) - pad]; }, 0);
    M.inner.build((s, r) => { const x = s * 2 - 1; return [x * w, r ? upper(x) : lower(x)]; }, 0.002 * k);
    M.tongue.visible = op > 0.012 * k;
    if (M.tongue.visible) {
      const ty = lower(0) + op * 0.38, ta = w * 0.42, tb = op * 0.36;
      M.tongue.build((s, r) => { const ang = s * TAU; return [Math.cos(ang) * ta * r, ty + Math.max(-1, Math.sin(ang)) * tb * r]; }, 0.004 * k);
    }
  }

  // ---------- brazos (skinning procedural) ----------
  _initArms() {
    if (this._reuseRig) {
      const bones = this.body.skeleton.bones;
      const by = (n) => bones.find((b) => b.name === n);
      this.bones = { root: by('dd_root'), armL: by('dd_armL'), armR: by('dd_armR') };
      return;
    }
    const mesh = this.body;
    const geo = mesh.geometry;
    const pos = geo.attributes.position;
    const M = this._toModel(mesh);
    const k = this.height / REF_HEIGHT;
    const C = BALL_CENTER.clone().multiplyScalar(k);
    const n = pos.count;
    const skinIndex = new Uint16Array(n * 4), skinWeight = new Float32Array(n * 4);
    const v = new THREE.Vector3();
    const acc = { L: [new THREE.Vector3(), 0], R: [new THREE.Vector3(), 0] };
    const ws = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(M);
      const x = v.x / k, y = v.y / k;
      let w = 0;
      if (Math.abs(x) > 0.40 && y < 0.66 && y > 0.05) {
        const d = v.distanceTo(C) / k - 0.668;
        w = smooth((d - 0.0) / 0.075) * (1 - smooth((y - 0.58) / 0.08));
      }
      ws[i] = w;
      const side = x < 0 ? 'L' : 'R';
      if (w > 0.03 && w < 0.35) { acc[side][0].add(v); acc[side][1]++; }
      skinIndex[i * 4] = 0; skinWeight[i * 4] = 1 - w;
      skinIndex[i * 4 + 1] = side === 'L' ? 1 : 2; skinWeight[i * 4 + 1] = w;
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
    const pivL = acc.L[1] ? acc.L[0].divideScalar(acc.L[1]) : new THREE.Vector3(-0.5, 0.5, 0.1).multiplyScalar(k);
    const pivR = acc.R[1] ? acc.R[0].divideScalar(acc.R[1]) : new THREE.Vector3(0.5, 0.5, 0.1).multiplyScalar(k);
    // empuja el pivote un poco hacia dentro del cuerpo para que la raíz no se estire
    for (const p of [pivL, pivR]) { const d = p.clone().sub(C).normalize(); p.addScaledVector(d, -0.03 * k); }
    this.shoulders = { L: pivL.clone(), R: pivR.clone() };

    const root = new THREE.Bone(); root.name = 'dd_root';
    const armL = new THREE.Bone(); armL.name = 'dd_armL'; armL.position.copy(C);
    const armR = new THREE.Bone(); armR.name = 'dd_armR'; armR.position.copy(C);
    root.add(armL, armR);
    this.model.add(root);
    this.model.updateMatrixWorld(true);

    const sk = new THREE.SkinnedMesh(geo, mesh.material);
    sk.name = mesh.name || 'DiscoDandyBody';
    sk.position.copy(mesh.position); sk.quaternion.copy(mesh.quaternion); sk.scale.copy(mesh.scale);
    sk.frustumCulled = false;
    const parent = mesh.parent; parent.add(sk);
    for (const c of [...mesh.children]) sk.add(c);
    parent.remove(mesh);
    this.model.updateMatrixWorld(true);
    sk.bind(new THREE.Skeleton([root, armL, armR]));
    this.body = sk; this.bones = { root, armL, armR };
  }

  getState() { return this.state; }
  onStateChange(cb) { this.listeners.add(cb); return () => this.listeners.delete(cb); }

  setState(name) {
    if (!DISCO_DANDY_STATES.includes(name)) { console.warn('[DiscoDandy] estado desconocido:', name); return; }
    if (name === this.state) {
      if (name === 'festejando' || name === 'error') { this.stateTime = 0; if (name === 'festejando') this.burstConfetti(); }
      return;
    }
    this.prevState = this.blend >= 0.5 ? this.state : this.prevState;
    this.prevStateTime = this.blend >= 0.5 ? this.stateTime : this.prevStateTime;
    this.state = name; this.stateTime = 0; this.blend = 0;
    if (name === 'festejando') this.burstConfetti();
    for (const cb of this.listeners) cb(name);
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) dt = 0;
    dt = Math.min(dt, 0.1);
    this.time += dt; this.stateTime += dt; this.prevStateTime += dt;
    if (this.blend < 1) this.blend = Math.min(1, this.blend + dt / this.blendTime);
    const a = this._a, b = this._b;
    Object.assign(a, zeroPose()); POSES[this.state](this.stateTime, a);
    const w = smooth(this.blend);
    if (w < 1) { Object.assign(b, zeroPose()); POSES[this.prevState](this.prevStateTime, b); } else Object.assign(b, a);
    const L = (key) => b[key] + (a[key] - b[key]) * w;
    const u = this.unit;
    this.pivot.position.set(L('px') * u, L('py') * u, L('pz') * u);
    this.pivot.rotation.set(L('rx'), L('ry'), L('rz'), 'YXZ');
    this.pivot.scale.set(L('sx'), L('sy'), L('sz'));
    if (this.bones) {
      this.bones.armL.rotation.set(0, -L('alx'), L('alz'), 'YZX');
      this.bones.armR.rotation.set(0, L('arx'), L('arz'), 'YZX');
    }
    this._updateFace(dt);
    if (this.confetti) this._updateConfetti(dt);
  }

  updateEnvironment(dt, scene = this.scene) {
    if (!scene) return;
    const r = this.envRotationSpeed * dt;
    if (scene.environmentRotation) scene.environmentRotation.y += r;
    if (scene.backgroundRotation && scene.background && scene.background === scene.environment) scene.backgroundRotation.y += r;
  }
  setEnvRotationSpeed(v) { this.envRotationSpeed = v; }

  // ---------- confeti ----------
  _initConfetti(count) {
    const geo = new THREE.PlaneGeometry(0.045, 0.07);
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    const colors = [0xff2bd6, 0x00e5ff, 0xffc83d, 0xffd76a, 0xb14cff];
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) { c.setHex(colors[i % colors.length]); mesh.setColorAt(i, c); }
    mesh.visible = false;
    this.scene.add(mesh);
    this.confetti = mesh;
    this.particles = Array.from({ length: count }, () => ({ life: 0 }));
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler();
    this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  burstConfetti() {
    if (!this.confetti) return;
    const u = this.unit;
    let i = 0;
    for (const p of this.particles) {
      i++;
      const r = (o) => hash(i * 9.13 + o + this.time * 3.1);
      const ang = r(1) * TAU, sp = (0.45 + r(2) * 0.9) * u;
      p.x = (r(3) - 0.5) * 0.3 * u; p.y = this.height * (0.75 + r(4) * 0.25); p.z = (r(5) - 0.5) * 0.3 * u;
      p.vx = Math.cos(ang) * sp; p.vz = Math.sin(ang) * sp; p.vy = (1.3 + r(6) * 1.3) * u;
      p.rx = r(7) * TAU; p.ry = r(8) * TAU; p.rz = r(9) * TAU;
      p.wx = (r(10) - 0.5) * 8; p.wy = (r(11) - 0.5) * 8; p.wz = (r(12) - 0.5) * 8;
      p.max = 2.2 + r(13) * 1.2; p.life = p.max; p.delay = r(14) * 0.3; p.size = 0.7 + r(15) * 0.7;
    }
    this.confetti.visible = true;
  }
  _updateConfetti(dt) {
    const mesh = this.confetti; if (!mesh.visible) return;
    let alive = 0; const u = this.unit;
    this.particles.forEach((p, i) => {
      if (p.life <= 0) { this._m.compose(this._v.set(0, -10, 0), this._q.identity(), this._s.set(0, 0, 0)); mesh.setMatrixAt(i, this._m); return; }
      if (p.delay > 0) p.delay -= dt;
      else {
        p.life -= dt; p.vy -= 2.4 * u * dt; p.vx *= 1 - 1.0 * dt; p.vz *= 1 - 1.0 * dt;
        p.x += p.vx * dt + Math.sin(this.time * 4 + i) * 0.12 * u * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
      }
      if (p.life > 0) alive++;
      const s = p.size * u * clamp01(p.life / 0.5) * (p.life > 0 ? 1 : 0);
      this._q.setFromEuler(this._e.set(p.rx, p.ry, p.rz));
      this._m.compose(this._v.set(p.x, p.y, p.z), this._q, this._s.set(s, s, s));
      mesh.setMatrixAt(i, this._m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (alive === 0) mesh.visible = false;
  }

  dispose() {
    if (this.confetti) { this.scene.remove(this.confetti); this.confetti.geometry.dispose(); this.confetti.material.dispose(); this.confetti = null; }
    if (this.faceRoot) { this.faceRoot.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.faceRoot.removeFromParent(); this.faceRoot = null; }
    // Saca el pivote del grafo para que un remontaje no deje pivotes anidados.
    if (this.pivot && this.pivot.parent) { this.pivot.parent.add(this.model); this.pivot.removeFromParent(); }
    for (const m of this._disposables) m.dispose();
    this.listeners.clear();
  }
}

export function createNeonClubEnvironment(renderer, { pmrem = true } = {}) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x07040d);
  const panel = (color, intensity, w, h, pos, look = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(...pos); m.lookAt(...look); envScene.add(m);
  };
  panel(0xff2bd6, 6.0, 6, 1.2, [-6, 3, 2]);
  panel(0xff2bd6, 3.0, 1.0, 7, [-4, -1, -6]);
  panel(0x00e5ff, 6.0, 6, 1.0, [6, 2, -2]);
  panel(0x00e5ff, 3.0, 0.8, 6, [3, 0, 6]);
  panel(0x8a2bff, 5.0, 8, 3, [0, 7, 0]);
  panel(0x6a1bff, 2.5, 5, 5, [0, 1, -7]);
  panel(0xffc857, 4.0, 3, 0.6, [2, 5, 5]);
  panel(0xffffff, 5.0, 2, 2, [-2, 6, 4]);
  panel(0xffffff, 2.0, 1.2, 1.2, [5, -2, 4]);
  panel(0x1a0a2e, 1.0, 20, 20, [0, -8, 0]);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU; const col = [0xff2bd6, 0x00e5ff, 0xb14cff, 0xffd76a][i % 4];
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(5), toneMapped: false }));
    s.position.set(Math.cos(a) * 7, 4 + Math.sin(i * 1.7) * 1.5, Math.sin(a) * 7); envScene.add(s);
  }
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(0.1, 100, cubeRT);
  cubeCam.update(renderer, envScene);
  let tex = cubeRT.texture, pmremRT = null;
  if (pmrem) { const gen = new THREE.PMREMGenerator(renderer); pmremRT = gen.fromCubemap(cubeRT.texture); tex = pmremRT.texture; gen.dispose(); cubeRT.dispose(); }
  envScene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return { texture: tex, dispose() { pmremRT ? pmremRT.dispose() : cubeRT.dispose(); } };
}

export default DiscoDandyReactions;
