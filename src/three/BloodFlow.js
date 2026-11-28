/**
 * BloodFlow.js — Interactive Realistic Blood Circulation Simulation
 *
 * Implements:
 *  - Animated erythrocyte (red blood cell) particles flowing through systemic arteries
 *  - Blue deoxygenated blood cell particles returning through systemic veins
 *  - Pulmonary circulation loop (Heart RV -> Lungs -> Heart LA)
 *  - Systemic circulation throughout head, arms, torso, visceral organs, and legs
 *  - Interactive controls: play, pause, speed adjustment, circuit highlighting
 *  - Systolic cardiac pulsation synced with real-time heartbeat
 */

import * as THREE from 'three';

function v(x, y, z) {
  return new THREE.Vector3(x, y, z);
}

const _tempP = new THREE.Vector3();

// ── Circuit Path Definitions ──────────────────────────────────────────────────

export const BLOOD_CIRCUITS = [
  // ── 1. Systemic Aortic Arch & Descending Aorta (Arterial Trunk) ─────────────
  {
    id: 'aorta_trunk',
    name: 'Aortic Arch & Descending Aorta',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v( 0.025,  0.355,  0.085),
      v( 0.010,  0.490,  0.062),
      v(-0.025,  0.510,  0.030),
      v(-0.025,  0.440, -0.055),
      v(-0.015,  0.270, -0.068),
      v(-0.010,  0.090, -0.062),
      v(-0.008,  0.000, -0.058),
      v(-0.004, -0.165, -0.048),
    ],
    color: 0xEE2A24,
    count: 85,
    speed: 0.28,
    size: 4.8,
  },

  // ── 2. Carotid Arteries (Cranial / Brain Supply) ─────────────────────────────
  {
    id: 'carotid_r',
    name: 'Right Common Carotid Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(0.020, 0.510,  0.028),
      v(0.055, 0.560,  0.010),
      v(0.065, 0.640, -0.002),
      v(0.065, 0.720, -0.004),
      v(0.040, 0.820,  0.010),
      v(0.015, 0.880,  0.015),
    ],
    color: 0xFF352B,
    count: 42,
    speed: 0.32,
    size: 3.8,
  },
  {
    id: 'carotid_l',
    name: 'Left Common Carotid Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(-0.025, 0.510,  0.030),
      v(-0.055, 0.560,  0.010),
      v(-0.065, 0.640, -0.002),
      v(-0.065, 0.720, -0.004),
      v(-0.040, 0.820,  0.010),
      v(-0.015, 0.880,  0.015),
    ],
    color: 0xFF352B,
    count: 42,
    speed: 0.32,
    size: 3.8,
  },

  // ── 3. Subclavian & Brachial Arteries (Upper Limbs / Arms) ──────────────────
  {
    id: 'brachial_r',
    name: 'Right Subclavian & Brachial Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(0.035,  0.510,  0.025),
      v(0.120,  0.520,  0.015),
      v(0.220,  0.490, -0.005),
      v(0.310,  0.380,  0.000),
      v(0.360,  0.220,  0.005),
      v(0.410,  0.060,  0.010),
      v(0.460, -0.100,  0.005),
    ],
    color: 0xEE2A24,
    count: 38,
    speed: 0.28,
    size: 3.4,
  },
  {
    id: 'brachial_l',
    name: 'Left Subclavian & Brachial Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(-0.035,  0.510,  0.025),
      v(-0.120,  0.520,  0.015),
      v(-0.220,  0.490, -0.005),
      v(-0.310,  0.380,  0.000),
      v(-0.360,  0.220,  0.005),
      v(-0.410,  0.060,  0.010),
      v(-0.460, -0.100,  0.005),
    ],
    color: 0xEE2A24,
    count: 38,
    speed: 0.28,
    size: 3.4,
  },

  // ── 4. Pulmonary Circulation (Heart RV -> Lungs -> Heart LA) ────────────────
  // Deoxygenated blue blood pumped to lungs via pulmonary arteries
  {
    id: 'pulmonary_r',
    name: 'Right Pulmonary Artery (Deoxygenated)',
    type: 'pulmonary_out',
    circuit: 'pulmonary',
    pts: [
      v(-0.022, 0.418, 0.092),
      v( 0.020, 0.445, 0.075),
      v( 0.080, 0.448, 0.035),
      v( 0.145, 0.420, 0.005),
    ],
    color: 0x3877FF, // deoxygenated blue
    count: 48,
    speed: 0.32,
    size: 3.8,
  },
  {
    id: 'pulmonary_l',
    name: 'Left Pulmonary Artery (Deoxygenated)',
    type: 'pulmonary_out',
    circuit: 'pulmonary',
    pts: [
      v(-0.022, 0.418, 0.092),
      v(-0.045, 0.445, 0.065),
      v(-0.090, 0.448, 0.035),
      v(-0.145, 0.420, 0.005),
    ],
    color: 0x3877FF, // deoxygenated blue
    count: 48,
    speed: 0.32,
    size: 3.8,
  },
  // Oxygenated bright red blood returning from lungs via pulmonary veins
  {
    id: 'pulm_vein_r',
    name: 'Right Pulmonary Veins (Oxygenated)',
    type: 'pulmonary_in',
    circuit: 'pulmonary',
    pts: [
      v( 0.145, 0.420, 0.005),
      v( 0.090, 0.435, 0.025),
      v( 0.035, 0.410, 0.055),
      v(-0.025, 0.380, 0.075),
    ],
    color: 0xFF2B2B, // oxygenated red
    count: 42,
    speed: 0.34,
    size: 3.8,
  },
  {
    id: 'pulm_vein_l',
    name: 'Left Pulmonary Veins (Oxygenated)',
    type: 'pulmonary_in',
    circuit: 'pulmonary',
    pts: [
      v(-0.145, 0.420, 0.005),
      v(-0.090, 0.435, 0.025),
      v(-0.035, 0.410, 0.055),
      v(-0.025, 0.380, 0.075),
    ],
    color: 0xFF2B2B, // oxygenated red
    count: 42,
    speed: 0.34,
    size: 3.8,
  },

  // ── 5. Abdominal Visceral Circulation (Celiac, Mesenteric, Renals) ───────────
  {
    id: 'hepatic_art',
    name: 'Celiac & Common Hepatic Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(-0.008, 0.090, -0.062),
      v( 0.035, 0.085, -0.025),
      v( 0.075, 0.080,  0.015),
      v( 0.090, 0.075,  0.028),
    ],
    color: 0xEE2A24,
    count: 30,
    speed: 0.22,
    size: 3.2,
  },
  {
    id: 'renal_r',
    name: 'Right Renal Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(-0.008, 0.025, -0.058),
      v( 0.060, 0.022, -0.028),
      v( 0.100, 0.020, -0.005),
    ],
    color: 0xEE2A24,
    count: 28,
    speed: 0.26,
    size: 3.2,
  },
  {
    id: 'renal_l',
    name: 'Left Renal Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(-0.008,  0.025, -0.058),
      v(-0.060,  0.022, -0.028),
      v(-0.100,  0.020, -0.005),
    ],
    color: 0xEE2A24,
    count: 28,
    speed: 0.26,
    size: 3.2,
  },
  {
    id: 'mesenteric',
    name: 'Superior Mesenteric Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(-0.008,  0.045, -0.060),
      v( 0.010,  0.025, -0.030),
      v( 0.015, -0.020, -0.010),
      v( 0.005, -0.080,  0.010),
      v(-0.010, -0.140,  0.015),
    ],
    color: 0xEE2A24,
    count: 34,
    speed: 0.22,
    size: 3.0,
  },

  // ── 6. Iliac & Femoral Arteries (Lower Limbs / Legs) ────────────────────────
  {
    id: 'femoral_art_r',
    name: 'Right Iliac & Femoral Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(-0.004, -0.165, -0.048),
      v( 0.042, -0.190, -0.038),
      v( 0.078, -0.225, -0.022),
      v( 0.096, -0.285, -0.008),
      v( 0.102, -0.380,  0.000),
      v( 0.100, -0.520,  0.006),
      v( 0.105, -0.680,  0.008),
      v( 0.108, -0.840,  0.010),
      v( 0.110, -0.980,  0.045),
    ],
    color: 0xEE2A24,
    count: 48,
    speed: 0.26,
    size: 3.4,
  },
  {
    id: 'femoral_art_l',
    name: 'Left Iliac & Femoral Artery',
    type: 'artery',
    circuit: 'systemic',
    pts: [
      v(-0.004, -0.165, -0.048),
      v(-0.042, -0.190, -0.038),
      v(-0.078, -0.225, -0.022),
      v(-0.096, -0.285, -0.008),
      v(-0.102, -0.380,  0.000),
      v(-0.100, -0.520,  0.006),
      v(-0.105, -0.680,  0.008),
      v(-0.108, -0.840,  0.010),
      v(-0.110, -0.980,  0.045),
    ],
    color: 0xEE2A24,
    count: 48,
    speed: 0.26,
    size: 3.4,
  },

  // ── 7. Systemic Venous Return (Veins -> IVC / SVC -> Right Atrium) ───────────
  // Inferior Vena Cava (torso return)
  {
    id: 'ivc_trunk',
    name: 'Inferior Vena Cava (IVC)',
    type: 'vein',
    circuit: 'systemic',
    pts: [
      v(0.028, -0.165, -0.040),
      v(0.030, -0.090, -0.044),
      v(0.032,  0.000, -0.048),
      v(0.034,  0.090, -0.052),
      v(0.036,  0.180, -0.055),
      v(0.038,  0.270, -0.050),
      v(0.038,  0.350,  0.072),
    ],
    color: 0x2266EE,
    count: 75,
    speed: 0.25,
    size: 4.4,
  },
  // Superior Vena Cava (head/upper body return)
  {
    id: 'svc_trunk',
    name: 'Superior Vena Cava (SVC)',
    type: 'vein',
    circuit: 'systemic',
    pts: [
      v(0.048, 0.520, 0.035),
      v(0.045, 0.440, 0.055),
      v(0.038, 0.350, 0.072),
    ],
    color: 0x2266EE,
    count: 36,
    speed: 0.30,
    size: 4.0,
  },
  // Internal Jugular Veins (Head / Cranium return)
  {
    id: 'jugular_r',
    name: 'Right Internal Jugular Vein',
    type: 'vein',
    circuit: 'systemic',
    pts: [
      v(0.042, 0.820,  0.010),
      v(0.070, 0.720, -0.004),
      v(0.072, 0.640,  0.000),
      v(0.068, 0.560,  0.012),
      v(0.048, 0.520,  0.035),
    ],
    color: 0x2266EE,
    count: 35,
    speed: 0.30,
    size: 3.5,
  },
  {
    id: 'jugular_l',
    name: 'Left Internal Jugular Vein',
    type: 'vein',
    circuit: 'systemic',
    pts: [
      v(-0.042, 0.820,  0.010),
      v(-0.070, 0.720, -0.004),
      v(-0.072, 0.640,  0.000),
      v(-0.068, 0.560,  0.012),
      v(-0.048, 0.520,  0.035),
    ],
    color: 0x2266EE,
    count: 35,
    speed: 0.30,
    size: 3.5,
  },
  // Femoral Veins (Legs return)
  {
    id: 'femoral_v_r',
    name: 'Right Femoral Vein',
    type: 'vein',
    circuit: 'systemic',
    pts: [
      v(0.110, -0.980,  0.045),
      v(0.108, -0.840,  0.010),
      v(0.105, -0.680,  0.008),
      v(0.100, -0.520,  0.006),
      v(0.102, -0.380,  0.000),
      v(0.096, -0.285, -0.008),
      v(0.078, -0.225, -0.022),
      v(0.042, -0.190, -0.038),
      v(0.028, -0.165, -0.040),
    ],
    color: 0x2255DD,
    count: 44,
    speed: 0.25,
    size: 3.4,
  },
  {
    id: 'femoral_v_l',
    name: 'Left Femoral Vein',
    type: 'vein',
    circuit: 'systemic',
    pts: [
      v(-0.110, -0.980,  0.045),
      v(-0.108, -0.840,  0.010),
      v(-0.105, -0.680,  0.008),
      v(-0.100, -0.520,  0.006),
      v(-0.102, -0.380,  0.000),
      v(-0.096, -0.285, -0.008),
      v(-0.078, -0.225, -0.022),
      v(-0.042, -0.190, -0.038),
      v( 0.028, -0.165, -0.040),
    ],
    color: 0x2255DD,
    count: 44,
    speed: 0.25,
    size: 3.4,
  },
];

// ── BloodFlow Class ───────────────────────────────────────────────────────────

export class BloodFlow {
  /**
   * @param {THREE.Scene} scene3d
   */
  constructor(scene3d) {
    this._scene = scene3d;
    this._flows = [];
    this._points = [];
    this._active = true;
    this._speedMultiplier = 1.0;
    this._filter = 'all'; // 'all' | 'arteries' | 'veins' | 'pulmonary' | 'systemic'
    this._heartPhase = 0;
  }

  build() {
    this.dispose();
    for (const def of BLOOD_CIRCUITS) {
      this._addFlow(def);
    }
  }

  _addFlow(def) {
    const curve = new THREE.CatmullRomCurve3(def.pts, false, 'catmullrom', 0.5);
    const count = def.count;

    const ts = new Float32Array(count);
    for (let i = 0; i < count; i++) ts[i] = i / count;

    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) speeds[i] = def.speed * (0.88 + Math.random() * 0.24);

    const positions = new Float32Array(count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: new THREE.Color(def.color),
      size: def.size * 0.0145,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const pts = new THREE.Points(geo, mat);
    pts.renderOrder = 3;
    this._scene.add(pts);
    this._points.push(pts);

    for (let i = 0; i < count; i++) {
      curve.getPoint(ts[i], _tempP);
      positions[i * 3]     = _tempP.x;
      positions[i * 3 + 1] = _tempP.y;
      positions[i * 3 + 2] = _tempP.z;
    }
    geo.attributes.position.needsUpdate = true;

    this._flows.push({
      curve,
      ts,
      speeds,
      geo,
      positions,
      count,
      baseOpacity: mat.opacity,
      mat,
      pts,
      def,
    });
  }

  update(delta, heartbeatPhase = 0) {
    if (!this._active) return;

    // Systolic ejection surge
    const systolicBoost = 1.0 + Math.max(0, Math.sin(heartbeatPhase * Math.PI)) * 0.42;
    const effDelta = delta * this._speedMultiplier;

    for (const flow of this._flows) {
      const { curve, ts, speeds, geo, positions, count, mat, pts, def } = flow;

      // Visibility filter
      let visible = true;
      if (this._filter === 'arteries') visible = def.type === 'artery' || def.type === 'pulmonary_in';
      else if (this._filter === 'veins') visible = def.type === 'vein' || def.type === 'pulmonary_out';
      else if (this._filter === 'pulmonary') visible = def.circuit === 'pulmonary';
      else if (this._filter === 'systemic') visible = def.circuit === 'systemic';

      pts.visible = visible;
      if (!visible) continue;

      for (let i = 0; i < count; i++) {
        ts[i] = (ts[i] + speeds[i] * effDelta * systolicBoost) % 1.0;
        curve.getPoint(ts[i], _tempP);
        positions[i * 3]     = _tempP.x;
        positions[i * 3 + 1] = _tempP.y;
        positions[i * 3 + 2] = _tempP.z;
      }
      geo.attributes.position.needsUpdate = true;

      // Pulsing glow synced with cardiac cycle
      mat.opacity = flow.baseOpacity * (0.84 + systolicBoost * 0.12);
    }
  }

  setSpeed(multiplier) {
    this._speedMultiplier = Math.max(0.1, Math.min(multiplier, 4.0));
  }

  setFilter(filter) {
    this._filter = filter; // 'all' | 'arteries' | 'veins' | 'pulmonary' | 'systemic'
  }

  play() {
    this._active = true;
  }

  pause() {
    this._active = false;
  }

  toggle() {
    this._active = !this._active;
    return this._active;
  }

  setVisible(visible) {
    this._active = visible;
    for (const pts of this._points) pts.visible = visible;
  }

  dispose() {
    for (const pts of this._points) {
      this._scene.remove(pts);
      pts.geometry.dispose();
      pts.material.dispose();
    }
    this._flows = [];
    this._points = [];
  }
}
