/**
 * nerves.js — NervesManager
 *
 * Builds the nervous system as TubeGeometry objects from CatmullRomCurve3
 * paths defined in data/nerves.json, animates signal-pulse spheres along
 * each nerve, and handles nerve selection / organ-connection highlighting.
 *
 * CG concepts demonstrated:
 *  - Parametric curves: THREE.CatmullRomCurve3 through anatomical control points
 *  - TubeGeometry extrusion along a 3D curve
 *  - Animated positions along a curve via curve.getPoint(t)
 *  - Emissive highlight without post-processing
 *  - Raycasting pickable mesh list
 */

import * as THREE from 'three';

// ── Nerve-category colours ───────────────────────────────────────────────────
const CATEGORY_COLOR = {
  CNS:       '#F5F5E5',
  PNS:       '#EDE8C0',
  Autonomic: '#DDD8A8',
};

// ── Nerve highlight colours ──────────────────────────────────────────────────
const HIGHLIGHT_EMISSIVE  = new THREE.Color('#FFD700'); // gold for organ-triggered
const SELECT_EMISSIVE     = new THREE.Color('#FFFFFF');  // white for direct selection
const BASE_EMISSIVE_INT   = 0.20;
const HIGHLIGHT_EMISSIVE_INT = 0.55;
const DIM_OPACITY         = 0.18;
const NORMAL_OPACITY      = 0.90;

const _tempNervePos = new THREE.Vector3();

export class NervesManager {
  /**
   * @param {object}   scene       SceneManager instance (must expose addToLayer)
   * @param {object[]} nerveData   Parsed nerves.json array
   */
  constructor(scene, nerveData) {
    this._scene       = scene;
    this._data        = nerveData;
    this._dataMap     = Object.fromEntries(nerveData.map(n => [n.id, n]));
    this._nerveObjs   = {};   // id → { tube, pulseMesh, curve, def }
    this._pickable    = [];   // flat list of tube meshes for raycasting
    this._highlighted = new Set();
    this._selectedId  = null;
    this._pulsing     = true;
    this._pulsePhases = {}; // id → phase offset (0-1)
  }

  // ── Build ────────────────────────────────────────────────────────────────

  /** Construct all nerve tubes and add to scene layer 'nerves'. */
  build() {
    for (const def of this._data) {
      if (!def.points || def.points.length < 2) continue;

      const curve = this._buildCurve(def);
      const tube  = this._buildTube(def, curve);
      const pulse = this._buildPulse(def);

      this._nerveObjs[def.id] = { tube, pulse, curve, def };
      this._pulsePhases[def.id] = Math.random(); // stagger start

      this._scene.addToLayer('nerves', tube);
      this._scene.addToLayer('nerves', pulse);
    }

    // Build pickable mesh list
    this._pickable = Object.values(this._nerveObjs).map(o => o.tube);
  }

  // ── Tube construction ────────────────────────────────────────────────────

  _buildCurve(def) {
    const pts = def.points.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  }

  _buildTube(def, curve) {
    const ptCount = def.points.length;
    const segments = Math.max(ptCount * 12, 40);
    const radial   = 5;  // polygon sides

    const geo = new THREE.TubeGeometry(curve, segments, def.radius, radial, false);

    const baseColor = CATEGORY_COLOR[def.category] ?? '#EDE8C8';
    const mat = new THREE.MeshStandardMaterial({
      color:            new THREE.Color(baseColor),
      emissive:         new THREE.Color(baseColor),
      emissiveIntensity: BASE_EMISSIVE_INT,
      roughness:        0.60,
      metalness:        0.0,
      transparent:      true,
      opacity:          NORMAL_OPACITY,
      depthWrite:       false,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow    = false;
    mesh.receiveShadow = false;
    mesh.userData.isNerve  = true;
    mesh.userData.nerveId  = def.id;
    mesh.renderOrder   = 1; // draw nerves slightly above organs when transparent

    // Spinal cord is brighter and slightly whiter
    if (def.id === 'spinal_cord') {
      mat.color.set('#FEFEF2');
      mat.emissive.set('#F0F0DC');
      mat.emissiveIntensity = 0.35;
    }

    return mesh;
  }

  _buildPulse(def) {
    const r   = Math.max(def.radius * 1.9, 0.005);
    const geo = new THREE.SphereGeometry(r, 7, 5);
    const mat = new THREE.MeshStandardMaterial({
      color:            '#FFFFF8',
      emissive:         '#FFFF88',
      emissiveIntensity: 2.5,
      transparent:      true,
      opacity:          0,
      depthWrite:       false,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow    = false;
    mesh.receiveShadow = false;
    mesh.userData.isPulse = true;
    mesh.renderOrder   = 2;
    return mesh;
  }

  // ── Animation loop ───────────────────────────────────────────────────────

  /**
   * Called every frame from SceneManager.start().
   * @param {number} delta  Seconds since last frame
   * @param {number} now    performance.now() in milliseconds
   */
  update(delta, now) {
    const t = now * 0.001; // seconds

    for (const [id, obj] of Object.entries(this._nerveObjs)) {
      const isHighlighted = this._highlighted.has(id) || id === this._selectedId;
      const phase  = this._pulsePhases[id];
      const speed  = id === 'spinal_cord' ? 0.18 : 0.30; // t/s along curve

      // Pulse travels 0→1 along curve, then resets
      const rawT  = ((t * speed + phase) % 1 + 1) % 1;
      obj.curve.getPoint(rawT, _tempNervePos);
      obj.pulse.position.copy(_tempNervePos);

      if (this._pulsing) {
        // Fade pulse in and out at both ends of the curve
        const fadeIn  = Math.min(rawT * 8, 1);
        const fadeOut = Math.min((1 - rawT) * 8, 1);
        const alpha   = Math.min(fadeIn, fadeOut);
        const intens  = isHighlighted ? 1.0 : 0.6;
        obj.pulse.material.opacity          = alpha * 0.9 * intens;
        obj.pulse.material.emissiveIntensity = isHighlighted ? 3.5 : 2.5;
      } else {
        obj.pulse.material.opacity = 0;
      }

      obj.pulse.material.needsUpdate = true;
    }
  }

  // ── Selection & highlighting ─────────────────────────────────────────────

  /**
   * Highlight all nerves whose suppliedOrgans list includes organId.
   * All other nerves are dimmed.
   */
  highlightForOrgan(organId) {
    this._clearHighlights();

    let found = false;
    for (const [id, obj] of Object.entries(this._nerveObjs)) {
      if (obj.def.suppliedOrgans?.includes(organId)) {
        this._setNerveHighlight(obj, true);
        this._highlighted.add(id);
        found = true;
      } else {
        this._setNerveDim(obj, true);
      }
    }

    if (!found) {
      // No nerves for this organ; restore all to normal
      this._clearHighlights();
    }
  }

  /**
   * Select a nerve (direct click). Highlights it and dims others.
   * @returns {object} The nerve definition object
   */
  selectNerve(nerveId) {
    this._clearHighlights();
    this._selectedId = nerveId;

    for (const [id, obj] of Object.entries(this._nerveObjs)) {
      if (id === nerveId) {
        this._setNerveSelect(obj);
      } else {
        this._setNerveDim(obj, true);
      }
    }

    return this._dataMap[nerveId];
  }

  /** Restore all nerves to normal state. */
  deselectAll() {
    this._clearHighlights();
    this._selectedId = null;
  }

  _clearHighlights() {
    for (const obj of Object.values(this._nerveObjs)) {
      this._restoreNerve(obj);
    }
    this._highlighted.clear();
  }

  _setNerveHighlight(obj, flag) {
    obj.tube.material.emissive.copy(HIGHLIGHT_EMISSIVE);
    obj.tube.material.emissiveIntensity = HIGHLIGHT_EMISSIVE_INT;
    obj.tube.material.opacity           = NORMAL_OPACITY;
    obj.tube.material.needsUpdate       = true;
  }

  _setNerveSelect(obj) {
    obj.tube.material.emissive.copy(SELECT_EMISSIVE);
    obj.tube.material.emissiveIntensity = 0.70;
    obj.tube.material.opacity           = NORMAL_OPACITY;
    obj.tube.material.needsUpdate       = true;
  }

  _setNerveDim(obj, flag) {
    obj.tube.material.emissiveIntensity = 0.05;
    obj.tube.material.opacity           = DIM_OPACITY;
    obj.tube.material.needsUpdate       = true;
  }

  _restoreNerve(obj) {
    const baseColor = CATEGORY_COLOR[obj.def.category] ?? '#EDE8C8';
    obj.tube.material.emissive.set(
      obj.def.id === 'spinal_cord' ? '#F0F0DC' : baseColor);
    obj.tube.material.emissiveIntensity = obj.def.id === 'spinal_cord' ? 0.35 : BASE_EMISSIVE_INT;
    obj.tube.material.opacity           = NORMAL_OPACITY;
    obj.tube.material.needsUpdate       = true;
  }

  // ── Visibility ───────────────────────────────────────────────────────────

  /** Toggle the signal-pulse animation. */
  togglePulses(enabled) {
    this._pulsing = enabled;
    if (!enabled) {
      for (const obj of Object.values(this._nerveObjs)) {
        obj.pulse.material.opacity = 0;
        obj.pulse.material.needsUpdate = true;
      }
    }
  }

  // ── Accessors ────────────────────────────────────────────────────────────

  /** Flat list of tube meshes for raycasting. */
  getPickable() { return this._pickable; }

  /** Return the nerve definition for a given id. */
  getDef(nerveId) { return this._dataMap[nerveId]; }

  /**
   * Given an organ ID, return the names of all nerves that supply it.
   * @returns {string[]}
   */
  getNerveNamesForOrgan(organId) {
    return this._data
      .filter(n => n.suppliedOrgans?.includes(organId))
      .map(n => n.name);
  }
}
