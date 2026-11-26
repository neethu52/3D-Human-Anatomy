/**
 * ConnectedSystems.js — Multi-organ particle orchestration for body-system scenarios.
 *
 * CG concepts demonstrated:
 *  - Procedural multi-path particle animation
 *  - Coordinated emissive modulation across multiple organs
 *  - Timer-driven pulsing highlight cycle
 */

import * as THREE from 'three';
import { ParticleFlow } from './ParticleFlow.js';

/* Organ world-space positions (identical to SimulationEngine) */
const P = {
  heart:           new THREE.Vector3(-0.07,  0.30,  0.04),
  brain:           new THREE.Vector3( 0.00,  0.84,  0.00),
  left_lung:       new THREE.Vector3(-0.185, 0.35,  0.00),
  right_lung:      new THREE.Vector3( 0.185, 0.35,  0.00),
  liver:           new THREE.Vector3( 0.09,  0.14,  0.03),
  left_kidney:     new THREE.Vector3(-0.12,  0.05, -0.09),
  right_kidney:    new THREE.Vector3( 0.12,  0.00, -0.09),
  stomach:         new THREE.Vector3(-0.07,  0.07,  0.04),
  small_intestine: new THREE.Vector3( 0.00, -0.14,  0.03),
  large_intestine: new THREE.Vector3( 0.00, -0.20,  0.02),
};

/* Flow definitions per scenario: [{ from, to, color, speed, count }] */
const SCENARIO_FLOWS = {
  oxygen: [
    { from: 'left_lung',  to: 'heart',       color: '#ff4433', speed: 0.22, count: 60 },
    { from: 'right_lung', to: 'heart',       color: '#ff4433', speed: 0.22, count: 60 },
    { from: 'heart',      to: 'brain',       color: '#ff5533', speed: 0.20, count: 50 },
    { from: 'heart',      to: 'liver',       color: '#ff5533', speed: 0.18, count: 40 },
    { from: 'heart',      to: 'left_kidney', color: '#ff5533', speed: 0.18, count: 40 },
    { from: 'heart',      to: 'stomach',     color: '#ff5533', speed: 0.16, count: 35 },
    { from: 'brain',      to: 'heart',       color: '#3366ff', speed: 0.17, count: 45 },
    { from: 'liver',      to: 'heart',       color: '#3366ff', speed: 0.17, count: 35 },
    { from: 'left_kidney',to: 'heart',       color: '#3366ff', speed: 0.17, count: 35 },
  ],
  digestion: [
    { from: 'stomach',         to: 'small_intestine', color: '#ddcc66', speed: 0.16, count: 50 },
    { from: 'liver',           to: 'small_intestine', color: '#aacc44', speed: 0.18, count: 40 },
    { from: 'small_intestine', to: 'liver',           color: '#ffcc44', speed: 0.18, count: 55 },
    { from: 'small_intestine', to: 'heart',           color: '#ffdd55', speed: 0.14, count: 35 },
    { from: 'liver',           to: 'heart',           color: '#ddaa33', speed: 0.15, count: 30 },
    { from: 'small_intestine', to: 'large_intestine', color: '#cc9944', speed: 0.14, count: 40 },
  ],
  brain: [
    { from: 'heart',      to: 'brain',       color: '#ff4422', speed: 0.22, count: 60 },
    { from: 'brain',      to: 'heart',       color: '#3366ff', speed: 0.17, count: 45 },
    { from: 'brain',      to: 'stomach',     color: '#9966ff', speed: 0.14, count: 30 },
    { from: 'brain',      to: 'left_kidney', color: '#9966ff', speed: 0.14, count: 30 },
    { from: 'brain',      to: 'liver',       color: '#7744cc', speed: 0.14, count: 30 },
    { from: 'left_kidney',to: 'heart',       color: '#3366ff', speed: 0.16, count: 35 },
  ],
  circulation: [
    // Full systemic loop
    { from: 'heart',      to: 'left_lung',   color: '#3366ff', speed: 0.26, count: 65 },
    { from: 'heart',      to: 'right_lung',  color: '#3366ff', speed: 0.26, count: 65 },
    { from: 'left_lung',  to: 'heart',       color: '#ff4433', speed: 0.24, count: 60 },
    { from: 'right_lung', to: 'heart',       color: '#ff4433', speed: 0.24, count: 60 },
    { from: 'heart',      to: 'brain',       color: '#ff5533', speed: 0.20, count: 55 },
    { from: 'heart',      to: 'liver',       color: '#ff5533', speed: 0.18, count: 45 },
    { from: 'heart',      to: 'left_kidney', color: '#ff5533', speed: 0.18, count: 45 },
    { from: 'heart',      to: 'stomach',     color: '#ff5533', speed: 0.16, count: 35 },
    { from: 'brain',      to: 'heart',       color: '#3344aa', speed: 0.17, count: 45 },
    { from: 'liver',      to: 'heart',       color: '#3344aa', speed: 0.15, count: 35 },
    { from: 'left_kidney',to: 'heart',       color: '#3344aa', speed: 0.15, count: 35 },
  ],
};

/* Emissive colours per scenario per organ */
const SCENARIO_HIGHLIGHTS = {
  oxygen:      { heart: '#ff5522', left_lung: '#44aadd', right_lung: '#44aadd', brain: '#dd8833', liver: '#cc6622', left_kidney: '#bb5511' },
  digestion:   { stomach: '#ddaa44', small_intestine: '#cc9933', liver: '#993311', large_intestine: '#bb8833', heart: '#ff4422' },
  brain:       { brain: '#8855cc', heart: '#ff4422', left_kidney: '#bb5522', stomach: '#ddaa44', liver: '#bb6622' },
  circulation: { heart: '#ff5522', left_lung: '#3399cc', right_lung: '#3399cc', brain: '#dd8833', liver: '#993311', left_kidney: '#bb5511', right_kidney: '#bb5511' },
};

export class ConnectedSystems {
  /**
   * @param {import('./SceneManager.js').SceneManager} scene
   * @param {import('./NervesManager.js').NervesManager} nerves
   */
  constructor(scene, nerves) {
    this.scene   = scene;
    this.nerves  = nerves;
    this.flow    = new ParticleFlow(scene.scene ?? scene.getScene?.());
    this._active = false;
    this._pulseT = 0;
    this._highlightedOrgans = [];
  }

  /**
   * Run a scenario — start particle flows between involved organs.
   * @param {string} scenarioId  'oxygen' | 'digestion' | 'brain' | 'circulation'
   * @param {string[]} _organs   organ IDs (from React state, not strictly needed here)
   */
  run(scenarioId, _organs) {
    this.stop();
    this._active = true;

    // Particle flows
    const flows = SCENARIO_FLOWS[scenarioId] ?? [];
    for (const f of flows) {
      const from = P[f.from] ?? new THREE.Vector3(0, 0.3, 0);
      const to   = P[f.to]   ?? new THREE.Vector3(0, 0.3, 0);
      this.flow.addLinearFlow(from, to, f.color, f.speed, f.count, 3.5);
    }

    // Emissive highlights
    const highlights = SCENARIO_HIGHLIGHTS[scenarioId] ?? {};
    this._highlightedOrgans = Object.keys(highlights);
    for (const [oid, col] of Object.entries(highlights)) {
      this.scene.highlightOrgan?.(oid, col);
    }
  }

  stop() {
    this._active = false;
    this.flow.clear();
    // Reset emissive on all organs
    for (const oid of this._highlightedOrgans) {
      this.scene.highlightOrgan?.(oid, '#000000');
    }
    this._highlightedOrgans = [];
    // Restore normal visuals
    this.scene.showAllOrgans?.();
  }

  /** Called each frame by SceneManager's render loop. */
  update(delta) {
    if (!this._active) return;
    this.flow.update(delta);

    // Gentle pulsing intensity on highlighted organs
    this._pulseT += delta * 1.8;
    const pulse = 0.4 + Math.sin(this._pulseT) * 0.15;
    for (const oid of this._highlightedOrgans) {
      const entry = this.scene.organMeshMap?.[oid];
      if (!entry) continue;
      for (const mat of entry.materials) {
        mat.emissiveIntensity = pulse;
        mat.needsUpdate = true;
      }
    }
  }

  dispose() { this.stop(); }
}
