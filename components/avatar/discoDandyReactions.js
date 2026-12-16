/**
 * DiscoDandyReactions — animación procedural (sin rig) de la mascota 3D "Disco Dandy" de Nocturna.
 *
 * Uso vanilla (three.js):
 *   import { DiscoDandyReactions, createNeonClubEnvironment } from './discoDandyReactions.js';
 *   const fx = new DiscoDandyReactions(modelRoot, { scene });
 *   fx.setState('saludando');
 *   // en el loop: fx.update(deltaSeconds);
 *
 * Uso con react-three-fiber (Next.js 14 / React 18): ver ejemplo al final del archivo.
 *
 * El modelo debe tener el origen centrado en la base (disco-dandy-web.glb ya viene así),
 * mirando hacia +Z, con altura ~1.9 unidades. Las traslaciones se escalan a la altura real.
 *
 * API:
 *   setState(name)      'idle' | 'saludando' | 'pensando' | 'hablando' | 'festejando' | 'error'
 *   update(dt, t?)      avanza la animación (llamar una vez por frame)
 *   getState()
 *   onStateChange(cb)
 *   burstConfetti()
 *   setEnvRotationSpeed(radPerSec)  / updateEnvironment(dt)  (reflejos de disco girando)
 *   dispose()
 */
import * as THREE from 'three';

export const DISCO_DANDY_STATES = ['idle', 'saludando', 'pensando', 'hablando', 'festejando', 'error'];

export const DISCO_DANDY_LABELS = {
  idle: 'En reposo',
  saludando: 'Saludando',
  pensando: 'Pensando',
  hablando: 'Hablando',
  festejando: 'Festejando',
  error: 'Error',
};

const TAU = Math.PI * 2;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOutBack = (x) => { const c = 1.70158; x = clamp01(x) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
// rebote 0..1..0 que empieza y termina en 0
const hop = (x) => { x = clamp01(x); return Math.sin(Math.PI * x); };

function zeroPose() {
  return { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 };
}

// Cada pose recibe el tiempo (s) desde que se entró al estado y escribe sobre p.
const POSES = {
  idle(t, p) {
    const breathe = Math.sin(t * 2.0);
    p.py += 0.035 * (0.5 + 0.5 * Math.sin(t * 1.4)) ;       // flotar
    p.sy *= 1 + 0.022 * breathe;                               // respiración
    p.sx *= 1 - 0.014 * breathe;
    p.sz *= 1 - 0.014 * breathe;
    p.rz += 0.025 * Math.sin(t * 0.7);
    p.ry += 0.06 * Math.sin(t * 0.45);
  },
  saludando(t, p) {
    const enter = smooth(t / 0.35);
    // pequeño salto al entrar y luego saltitos rítmicos
    const intro = t < 0.55 ? hop(t / 0.55) : 0;
    const rep = Math.max(0, Math.sin((t - 0.55) * 5.0));
    p.py += 0.16 * intro + 0.05 * rep * enter;
    const wob = Math.sin(t * 9.0);
    p.rz += enter * (-0.20 + 0.09 * wob);                      // se inclina a un lado y se tambalea
    p.rx += enter * 0.04 * Math.sin(t * 6.0);
    p.px += enter * -0.04;
    p.ry += enter * 0.12 * Math.sin(t * 3.0);
    const sq = intro;
    p.sy *= 1 + 0.06 * sq - 0.03 * (1 - rep) * enter;
    p.sx *= 1 - 0.03 * sq;
    p.sz *= 1 - 0.03 * sq;
  },
  pensando(t, p) {
    // inclinación lenta de "cabeza" y pausa, ciclo de ~4 s
    const c = (t % 4.0) / 4.0;
    let tilt;
    if (c < 0.3) tilt = smooth(c / 0.3);
    else if (c < 0.75) tilt = 1;                               // pausa
    else tilt = 1 - smooth((c - 0.75) / 0.25);
    const enter = smooth(t / 0.5);
    p.rz += enter * 0.26 * tilt;
    p.rx += enter * -0.05 * tilt;
    p.ry += enter * (-0.25 * tilt + 0.03 * Math.sin(t * 1.2));
    p.py += 0.015 * (0.5 + 0.5 * Math.sin(t * 1.1));
    p.sx *= 1; p.sy *= 1 + 0.008 * Math.sin(t * 1.6);
  },
  hablando(t, p) {
    const beat = t * 6.2;
    const b = Math.abs(Math.sin(beat));
    const accent = 0.75 + 0.25 * Math.sin(t * 1.7);            // variación de intensidad
    p.py += 0.07 * b * accent;
    p.sy *= 1 + 0.035 * b - 0.03 * (1 - b);
    p.sx *= 1 - 0.02 * b + 0.02 * (1 - b);
    p.sz *= 1 - 0.02 * b + 0.02 * (1 - b);
    p.rz += 0.05 * Math.sin(beat * 0.5);
    p.ry += 0.08 * Math.sin(t * 2.3);
    p.rx += 0.03 * Math.sin(beat);
  },
  festejando(t, p) {
    // salto + giro 360, se repite cada 1.3 s mientras dure el estado
    const period = 1.3;
    const k = Math.floor(t / period);
    const u = (t - k * period) / period;
    const air = u < 0.8 ? hop(u / 0.8) : 0;
    p.py += 0.30 * air;
    // giro con ease in-out
    const su = smooth(Math.min(1, u / 0.85));
    p.ry += TAU * (k + su);
    const land = u >= 0.8 ? hop((u - 0.8) / 0.2) : 0;
    p.sy *= 1 + 0.10 * air - 0.12 * land;
    p.sx *= 1 - 0.05 * air + 0.08 * land;
    p.sz *= 1 - 0.05 * air + 0.08 * land;
    p.rz += 0.06 * Math.sin(u * TAU);
  },
  error(t, p) {
    const decay = Math.exp(-t * 2.2);
    const shake = Math.sin(t * 38) * decay;
    p.px += 0.07 * shake;
    p.rz += -0.06 * shake;
    // se encoge rápido y se queda un poco chico, con temblor residual
    const shrink = t < 0.18 ? 1 - 0.14 * easeOutBack(t / 0.18) * 0.9 : 0.874 + 0.03 * (1 - Math.exp(-(t - 0.18) * 3)) * 0 + 0.0;
    const s = t < 0.18 ? 1 - 0.13 * smooth(t / 0.18) : 0.87 + 0.015 * Math.sin((t - 0.18) * 6) * Math.exp(-(t - 0.18) * 2);
    p.sx *= s; p.sy *= s * (t < 0.18 ? 1 : 1); p.sz *= s;
    p.py += 0; // se queda en el piso
    p.rx += 0.05 * decay;
    void shrink;
  },
};

export class DiscoDandyReactions {
  /**
   * @param {THREE.Object3D} model raíz del modelo (origen en la base)
   * @param {object} [opts]
   * @param {THREE.Scene} [opts.scene] escena donde agregar el confeti (por defecto el padre del modelo)
   * @param {number} [opts.blendTime=0.35] segundos de transición entre estados
   * @param {boolean} [opts.confetti=true]
   * @param {number} [opts.confettiCount=140]
   */
  constructor(model, opts = {}) {
    this.model = model;
    this.scene = opts.scene || model.parent || model;
    this.blendTime = opts.blendTime ?? 0.35;
    this.state = 'idle';
    this.prevState = 'idle';
    this.stateTime = 0;
    this.prevStateTime = 0;
    this.blend = 1; // 1 = totalmente en this.state
    this.time = 0;
    this.listeners = new Set();
    this.envRotationSpeed = opts.envRotationSpeed ?? 0.25;

    // pivote: envolvemos el modelo para no pisar sus transforms originales
    this.pivot = new THREE.Group();
    this.pivot.name = 'DiscoDandyPivot';
    const parent = model.parent;
    if (parent) { parent.add(this.pivot); }
    this.pivot.add(model);

    const box = new THREE.Box3().setFromObject(model);
    this.height = Math.max(0.001, box.max.y - box.min.y);
    this.unit = this.height / 1.9; // las poses están pensadas para altura ~1.9

    this._a = zeroPose();
    this._b = zeroPose();

    this.confetti = null;
    if (opts.confetti !== false) this._initConfetti(opts.confettiCount ?? 140);
  }

  getState() { return this.state; }

  onStateChange(cb) { this.listeners.add(cb); return () => this.listeners.delete(cb); }

  setState(name) {
    if (!DISCO_DANDY_STATES.includes(name)) {
      console.warn('[DiscoDandy] estado desconocido:', name);
      return;
    }
    if (name === this.state) {
      // re-disparar festejo/error reinicia su animación
      if (name === 'festejando' || name === 'error') {
        this.stateTime = 0;
        if (name === 'festejando') this.burstConfetti();
      }
      return;
    }
    // si estábamos a mitad de transición, partimos del estado visible dominante
    this.prevState = this.blend >= 0.5 ? this.state : this.prevState;
    this.prevStateTime = this.blend >= 0.5 ? this.stateTime : this.prevStateTime;
    this.state = name;
    this.stateTime = 0;
    this.blend = 0;
    if (name === 'festejando') this.burstConfetti();
    for (const cb of this.listeners) cb(name);
  }

  update(dt, _t) {
    if (!Number.isFinite(dt) || dt <= 0) dt = 0;
    dt = Math.min(dt, 0.1);
    this.time += dt;
    this.stateTime += dt;
    this.prevStateTime += dt;
    if (this.blend < 1) this.blend = Math.min(1, this.blend + dt / this.blendTime);

    const a = this._a, b = this._b;
    Object.assign(a, zeroPose());
    POSES[this.state](this.stateTime, a);
    let w = smooth(this.blend);
    if (w < 1) {
      Object.assign(b, zeroPose());
      POSES[this.prevState](this.prevStateTime, b);
    } else {
      Object.assign(b, a);
    }
    const L = (k) => b[k] + (a[k] - b[k]) * w;
    const u = this.unit;
    this.pivot.position.set(L('px') * u, L('py') * u, L('pz') * u);
    this.pivot.rotation.set(L('rx'), L('ry'), L('rz'), 'YXZ');
    this.pivot.scale.set(L('sx'), L('sy'), L('sz'));

    if (this.confetti) this._updateConfetti(dt);
  }

  /** Gira lentamente el environment map para que los reflejos de la bola disco se muevan. */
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
    mesh.count = count;
    const colors = [0xff2bd6, 0x00e5ff, 0xffc83d, 0xffd76a, 0xb14cff];
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      c.setHex(colors[i % colors.length]);
      mesh.setColorAt(i, c);
    }
    mesh.visible = false;
    this.scene.add(mesh);
    this.confetti = mesh;
    this.particles = Array.from({ length: count }, () => ({ life: 0 }));
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._v = new THREE.Vector3();
    this._s = new THREE.Vector3();
  }

  burstConfetti() {
    if (!this.confetti) return;
    const u = this.unit;
    for (const p of this.particles) {
      const ang = Math.random() * TAU;
      const sp = (0.6 + Math.random() * 1.2) * u;
      p.x = (Math.random() - 0.5) * 0.3 * u;
      p.y = this.height * (0.75 + Math.random() * 0.25);
      p.z = (Math.random() - 0.5) * 0.3 * u;
      p.vx = Math.cos(ang) * sp;
      p.vz = Math.sin(ang) * sp;
      p.vy = (1.6 + Math.random() * 1.6) * u;
      p.rx = Math.random() * TAU; p.ry = Math.random() * TAU; p.rz = Math.random() * TAU;
      p.wx = (Math.random() - 0.5) * 12; p.wy = (Math.random() - 0.5) * 12; p.wz = (Math.random() - 0.5) * 12;
      p.max = 1.8 + Math.random() * 1.2;
      p.life = p.max;
      p.delay = Math.random() * 0.25;
      p.size = 0.7 + Math.random() * 0.7;
    }
    this.confetti.visible = true;
  }

  _updateConfetti(dt) {
    const mesh = this.confetti;
    if (!mesh.visible) return;
    let alive = 0;
    const u = this.unit;
    this.particles.forEach((p, i) => {
      if (p.life <= 0) {
        this._s.set(0, 0, 0);
        this._m.compose(this._v.set(0, -10, 0), this._q.identity(), this._s);
        mesh.setMatrixAt(i, this._m);
        return;
      }
      if (p.delay > 0) { p.delay -= dt; }
      else {
        p.life -= dt;
        p.vy -= 3.2 * u * dt;
        p.vx *= 1 - 1.2 * dt; p.vz *= 1 - 1.2 * dt;
        p.x += p.vx * dt + Math.sin(this.time * 6 + i) * 0.15 * u * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
      }
      if (p.life > 0) alive++;
      const fade = clamp01(p.life / 0.5);
      const s = p.size * u * fade * (p.life > 0 ? 1 : 0);
      this._e.set(p.rx, p.ry, p.rz);
      this._q.setFromEuler(this._e);
      this._s.set(s, s, s);
      this._m.compose(this._v.set(p.x, p.y, p.z), this._q, this._s);
      mesh.setMatrixAt(i, this._m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (alive === 0) mesh.visible = false;
  }

  dispose() {
    if (this.confetti) {
      this.scene.remove(this.confetti);
      this.confetti.geometry.dispose();
      this.confetti.material.dispose();
      this.confetti = null;
    }
    this.listeners.clear();
  }
}

/**
 * Environment map procedural "antro neón": fondo oscuro con paneles emisivos magenta, cian,
 * violeta y un toque dorado, para que las lentejuelas espejo brillen.
 * Devuelve un CubeTexture (o úsalo vía PMREM).
 */
export function createNeonClubEnvironment(renderer, { pmrem = true } = {}) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x07040d);
  const panel = (color, intensity, w, h, pos, look = [0, 0, 0]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide, toneMapped: false })
    );
    m.position.set(...pos);
    m.lookAt(...look);
    envScene.add(m);
  };
  panel(0xff2bd6, 6.0, 6, 1.2, [-6, 3, 2]);    // tira magenta
  panel(0xff2bd6, 3.0, 1.0, 7, [-4, -1, -6]);
  panel(0x00e5ff, 6.0, 6, 1.0, [6, 2, -2]);    // tira cian
  panel(0x00e5ff, 3.0, 0.8, 6, [3, 0, 6]);
  panel(0x8a2bff, 5.0, 8, 3, [0, 7, 0]);       // techo violeta
  panel(0x6a1bff, 2.5, 5, 5, [0, 1, -7]);
  panel(0xffc857, 4.0, 3, 0.6, [2, 5, 5]);     // dorado
  panel(0xffffff, 5.0, 2, 2, [-2, 6, 4]);      // luz blanca puntual
  panel(0xffffff, 2.0, 1.2, 1.2, [5, -2, 4]);
  panel(0x1a0a2e, 1.0, 20, 20, [0, -8, 0]);    // piso
  // bolitas tipo spots
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    const col = [0xff2bd6, 0x00e5ff, 0xb14cff, 0xffd76a][i % 4];
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(5), toneMapped: false }));
    s.position.set(Math.cos(a) * 7, 4 + Math.sin(i * 1.7) * 1.5, Math.sin(a) * 7);
    envScene.add(s);
  }
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(0.1, 100, cubeRT);
  cubeCam.update(renderer, envScene);
  let tex = cubeRT.texture;
  let pmremRT = null;
  if (pmrem) {
    const gen = new THREE.PMREMGenerator(renderer);
    pmremRT = gen.fromCubemap(cubeRT.texture);
    tex = pmremRT.texture;
    gen.dispose();
    cubeRT.dispose();
  }
  envScene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return { texture: tex, dispose() { pmremRT ? pmremRT.dispose() : cubeRT.dispose(); } };
}

/* Ejemplo react-three-fiber:

import { useGLTF } from '@react-three/drei';
import { useThree, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { DiscoDandyReactions, createNeonClubEnvironment } from './discoDandyReactions';

useGLTF.setDecoderPath?.(...) // meshopt viene integrado en drei/useGLTF

export function DiscoDandy({ state = 'idle' }) {
  const { scene: gltf } = useGLTF('/models/disco-dandy-web.glb');
  const model = useMemo(() => gltf.clone(true), [gltf]);
  const { scene, gl } = useThree();
  const fx = useRef<DiscoDandyReactions | null>(null);
  useEffect(() => {
    const env = createNeonClubEnvironment(gl);
    scene.environment = env.texture;
    fx.current = new DiscoDandyReactions(model, { scene });
    return () => { fx.current?.dispose(); env.dispose(); };
  }, [model, scene, gl]);
  useEffect(() => { fx.current?.setState(state); }, [state]);
  useFrame((_, dt) => { fx.current?.update(dt); fx.current?.updateEnvironment(dt); });
  return <primitive object={model} />;
}
*/
export default DiscoDandyReactions;
