/**
 * SimulationEngine.js — Step-based biological simulation controller.
 *
 * CG concepts demonstrated:
 *  - Timer-driven state machine (step advancement based on delta time)
 *  - Integration with ParticleFlow for 3D biological particle effects
 *  - Per-organ emissive colour modulation to highlight active structures
 */

import * as THREE from 'three';
import { ParticleFlow } from './ParticleFlow.js';

/* ── Organ positions (world-space centres) ─────────────────────────────────── */
const ORG_POS = {
  heart:         new THREE.Vector3(-0.07,  0.30,  0.04),
  brain:         new THREE.Vector3( 0.00,  0.84,  0.00),
  left_lung:     new THREE.Vector3(-0.185, 0.35,  0.00),
  right_lung:    new THREE.Vector3( 0.185, 0.35,  0.00),
  liver:         new THREE.Vector3( 0.09,  0.14,  0.03),
  left_kidney:   new THREE.Vector3(-0.12,  0.05, -0.09),
  right_kidney:  new THREE.Vector3( 0.12,  0.00, -0.09),
  stomach:       new THREE.Vector3(-0.07,  0.07,  0.04),
  small_intestine: new THREE.Vector3(0.00,-0.14,  0.03),
  large_intestine: new THREE.Vector3(0.00,-0.20,  0.02),
};

/* ── Step colour sequences (emissive colour per step for the organ) ───────── */
const STEP_COLOURS = {
  heart: [
    '#1a3a6e','#2255a8','#4a7ec8','#2255a8',
    '#c8a040','#2255a8','#4a7ec8','#c03010','#ff5520',
  ],
  brain: ['#5533aa','#8855cc','#aaeeff','#cc55aa','#55eebb'],
  left_lung: ['#226699','#3388bb','#44aadd','#66ccee','#88ddff','#44aadd','#226699','#114488'],
  right_lung:['#226699','#3388bb','#44aadd','#66ccee','#88ddff','#44aadd','#226699','#114488'],
  left_kidney: ['#aa2222','#cc3333','#dd5544','#cc8833','#bb5522','#aa3311','#993300'],
  right_kidney:['#aa2222','#cc3333','#dd5544','#cc8833','#bb5522','#aa3311','#993300'],
  stomach: ['#aa7733','#cc9944','#ddbb55','#cc9944'],
  small_intestine:['#ddaa66','#cc9944','#ddbb55','#eecc66','#ddaa55','#cc9944','#ddbb66'],
  large_intestine:['#cc8833','#bb7722','#aa6611','#bb7722','#aa9955','#cc8833','#bb7722'],
};

/* ── Particle definitions per step per organ ──────────────────────────────── */
// Each entry: { from: organId|Vec3, to: organId|Vec3, color, speed, count }
const STEP_FLOWS = {
  heart: [
    [{ from: 'right_lung',  to: 'heart',   color: '#3366ff', speed: 0.25, count: 50 }],  // step 0
    [],  // step 1
    [{ from: 'heart',       to: 'left_lung', color: '#223388', speed: 0.22, count: 40 }], // step 2 → lungs
    [{ from: 'heart',       to: 'left_lung', color: '#223388', speed: 0.28, count: 60 }], // step 3
    [{ from: 'left_lung',   to: 'heart',   color: '#ff4444', speed: 0.22, count: 50 }],  // step 4
    [{ from: 'left_lung',   to: 'heart',   color: '#ff5533', speed: 0.25, count: 55 }],  // step 5
    [],  // step 6
    [{ from: 'heart',       to: 'brain',   color: '#ff4422', speed: 0.20, count: 40 },   // step 7
     { from: 'heart',       to: 'liver',   color: '#ff4422', speed: 0.18, count: 30 }],
    [{ from: 'heart',       to: 'brain',   color: '#ff3300', speed: 0.30, count: 70 },
     { from: 'heart',       to: 'left_kidney', color: '#ff3300', speed: 0.25, count: 50 }], // step 8
  ],
  brain: [
    [{ from: 'left_kidney', to: 'brain', color: '#9966ff', speed: 0.15, count: 40 }],
    [{ from: 'left_kidney', to: 'brain', color: '#bb77ff', speed: 0.20, count: 55 }],
    [{ from: 'brain',       to: 'heart', color: '#cc88ff', speed: 0.18, count: 45 }],
    [{ from: 'brain',       to: 'left_kidney', color: '#aa66ff', speed: 0.20, count: 50 }],
    [{ from: 'brain',       to: 'stomach', color: '#8844cc', speed: 0.18, count: 40 }],
  ],
  left_lung: [
    [],
    [],
    [],
    [],
    [{ from: 'left_lung',  to: 'heart',      color: '#44aaff', speed: 0.22, count: 60 }],
    [{ from: 'right_lung', to: 'heart',      color: '#44aaff', speed: 0.22, count: 60 }],
    [{ from: 'heart',      to: 'left_kidney',color: '#ff5533', speed: 0.20, count: 40 }],
    [],
  ],
  left_kidney: [
    [{ from: 'heart',       to: 'left_kidney', color: '#ff4422', speed: 0.22, count: 50 }],
    [{ from: 'heart',       to: 'left_kidney', color: '#ff4422', speed: 0.26, count: 65 }],
    [],
    [],
    [],
    [],
    [{ from: 'left_kidney', to: 'liver',    color: '#ffcc44', speed: 0.18, count: 35 }],
  ],
  small_intestine: [
    [{ from: 'stomach',         to: 'small_intestine', color: '#ddcc66', speed: 0.18, count: 45 }],
    [{ from: 'liver',           to: 'small_intestine', color: '#aacc44', speed: 0.20, count: 40 }],
    [{ from: 'small_intestine', to: 'liver',           color: '#ffcc44', speed: 0.18, count: 50 }],
    [],
    [{ from: 'small_intestine', to: 'liver',           color: '#ffdd55', speed: 0.22, count: 60 }],
    [],
    [{ from: 'small_intestine', to: 'liver',           color: '#eecc33', speed: 0.20, count: 50 }],
  ],
  stomach: [
    [],
    [{ from: 'liver', to: 'stomach', color: '#aacc33', speed: 0.18, count: 35 }],
    [],
    [{ from: 'stomach', to: 'small_intestine', color: '#ddcc66', speed: 0.22, count: 55 }],
  ],
  large_intestine: [
    [{ from: 'small_intestine', to: 'large_intestine', color: '#cc9944', speed: 0.15, count: 40 }],
    [],
    [],
    [{ from: 'large_intestine', to: 'liver',           color: '#99cc55', speed: 0.14, count: 30 }],
    [],
    [],
    [],
  ],
  right_lung: [],
  right_kidney:[],
  liver: [],
};

export class SimulationEngine {
  /**
   * @param {import('./SceneManager.js').SceneManager} scene
   * @param {object[]} organData  — parsed organs.json
   */
  constructor(scene, organData) {
    this.scene     = scene;
    this.organData = organData;
    this.particles = new ParticleFlow(scene.scene ?? scene.scene3d ?? scene.getScene?.());

    this._organId     = null;
    this._steps       = [];
    this._step        = 0;
    this._playing     = false;
    this._speed       = 1;
    this._timer       = 0;
    this._stepDur     = 4.5;   // seconds per step at 1× speed

    /** Callback fired when step changes: ({ step, label, detail }) => void */
    this.onStep = null;
  }

  /* ── Public API ──────────────────────────────────────────────────────────── */

  load(organId) {
    this.pause();
    this._organId = organId;
    const organ = this.organData.find(o => o.id === organId);
    this._steps = organ?.simulation?.steps ?? [];
    this._step  = 0;
    this._timer = 0;
    this.particles.clear();
    this._applyStep(0);
  }

  play()  { if (this._steps.length) this._playing = true; }
  pause() { this._playing = false; }

  restart() {
    this._playing = false;
    this._step    = 0;
    this._timer   = 0;
    this.particles.clear();
    this._applyStep(0);
  }

  setSpeed(s) { this._speed = s; }

  seekTo(n) {
    this._step  = Math.max(0, Math.min(n, this._steps.length - 1));
    this._timer = 0;
    this.particles.clear();
    this._applyStep(this._step);
  }

  /* ── Frame update (called by SceneManager.start loop) ───────────────────── */

  update(delta) {
    this.particles.update(delta);
    if (!this._playing || !this._steps.length) return;

    this._timer += delta * this._speed;
    if (this._timer >= this._stepDur) {
      this._timer = 0;
      const next = this._step + 1;
      if (next >= this._steps.length) {
        this._playing = false;
        return;
      }
      this._step = next;
      this.particles.clear();
      this._applyStep(next);
    }
  }

  /* ── Internal ────────────────────────────────────────────────────────────── */

  _applyStep(n) {
    const step = this._steps[n];
    if (!step) return;

    // Fire React state callback
    this.onStep?.({ step: n, label: step.label, detail: step.detail });

    // Emissive highlight on the organ
    const cols = STEP_COLOURS[this._organId] ?? [];
    const col  = cols[n] ?? '#4FC3F7';
    this.scene.highlightOrgan?.(this._organId, col);

    // Particle flows for this step
    const flows = (STEP_FLOWS[this._organId] ?? [])[n] ?? [];
    for (const f of flows) {
      const from = typeof f.from === 'string' ? (ORG_POS[f.from] ?? new THREE.Vector3(0, 0, 0)) : f.from;
      const to   = typeof f.to   === 'string' ? (ORG_POS[f.to]   ?? new THREE.Vector3(0, 0.1, 0)) : f.to;
      // Jitter slightly so particles fan out from organ surface
      const jFrom = from.clone().add(new THREE.Vector3((Math.random()-0.5)*0.05, (Math.random()-0.5)*0.05, 0));
      const jTo   = to.clone().add(  new THREE.Vector3((Math.random()-0.5)*0.05, (Math.random()-0.5)*0.05, 0));
      this.particles.addLinearFlow(jFrom, jTo, f.color, f.speed, f.count ?? 50, 3.5);
    }
  }
}
