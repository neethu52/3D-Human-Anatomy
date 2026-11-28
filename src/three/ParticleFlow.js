/**
 * ParticleFlow.js — Lightweight particle system for biological flows.
 *
 * CG concepts demonstrated:
 *  - Points geometry with BufferAttribute (interleaved position + opacity)
 *  - Per-frame attribute update (manual streaming geometry)
 *  - Additive blending for glow effect
 *  - Parametric curve: CatmullRomCurve3
 */

import * as THREE from 'three';

const _tempPt = new THREE.Vector3();

/**
 * A single flow — particles moving from start → end along a Catmull-Rom curve.
 * @typedef {{ start: THREE.Vector3, end: THREE.Vector3, color: THREE.Color, speed: number, count: number }} FlowDef
 */
export class ParticleFlow {
  /**
   * @param {THREE.Scene}  scene3d
   * @param {THREE.Camera} camera  (unused, reserved for depth sorting)
   */
  constructor(scene3d) {
    this.scene3d  = scene3d;
    this._flows   = [];    // { points, curve, ts, speed, geometry, positions }
    this._objects = [];    // THREE.Points added to scene
  }

  /** Remove all flows. */
  clear() {
    for (const obj of this._objects) {
      this.scene3d.remove(obj);
      obj.geometry.dispose();
      obj.material.dispose();
    }
    this._flows  = [];
    this._objects = [];
  }

  /**
   * Add a particle flow along a Catmull-Rom curve.
   * @param {THREE.Vector3[]} waypoints  — 2+ positions defining the path
   * @param {string|number}   color      — hex color
   * @param {number}          speed      — fraction of curve traversed per second (0.1–0.5)
   * @param {number}          count      — number of particles
   * @param {number}          size       — point size in pixels
   */
  addFlow(waypoints, color = 0xff4040, speed = 0.18, count = 60, size = 3.5) {
    const curve = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.5);

    // Distribute particles evenly along curve
    const ts = new Float32Array(count);
    for (let i = 0; i < count; i++) ts[i] = i / count;

    const positions = new Float32Array(count * 3);
    const alphas    = new Float32Array(count);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('alpha',    new THREE.BufferAttribute(alphas, 1));

    // Vertex shader reads per-particle alpha
    const material = new THREE.PointsMaterial({
      color: new THREE.Color(color),
      size,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    this.scene3d.add(points);
    this._objects.push(points);

    this._flows.push({ curve, ts, speed, geometry, positions, alphas, count });
    this._refreshFlow(this._flows[this._flows.length - 1], 0);
    return points;
  }

  /**
   * Add a simple straight-line flow (wraps addFlow with 2 waypoints).
   */
  addLinearFlow(start, end, color, speed, count, size) {
    // Add a midpoint with slight arc for visual interest
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    mid.z += 0.08;
    return this.addFlow([start, mid, end], color, speed, count, size);
  }

  /** Advance all particles. Called every frame by SimulationEngine / ConnectedSystems. */
  update(delta) {
    for (const flow of this._flows) {
      this._refreshFlow(flow, delta);
    }
  }

  _refreshFlow(flow, delta) {
    const { curve, ts, speed, geometry, positions, count } = flow;

    for (let i = 0; i < count; i++) {
      // Advance each particle
      ts[i] = (ts[i] + speed * delta) % 1.0;

      curve.getPoint(ts[i], _tempPt);
      positions[i * 3]     = _tempPt.x;
      positions[i * 3 + 1] = _tempPt.y;
      positions[i * 3 + 2] = _tempPt.z;
    }

    geometry.attributes.position.needsUpdate = true;
  }

  dispose() { this.clear(); }
}
