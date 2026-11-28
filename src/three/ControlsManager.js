/**
 * controls.js — ControlsManager (v2)
 *
 * CG concepts demonstrated:
 *  - Arcball camera (OrbitControls with damping)
 *  - Ray-casting for 3D picking (organs AND nerve tubes)
 *  - Keyboard camera shortcuts
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class ControlsManager {
  /** @param {import('./scene.js').SceneManager} sceneManager */
  constructor(sceneManager) {
    this.scene     = sceneManager;
    this.raycaster = new THREE.Raycaster();
    this.pointer   = new THREE.Vector2();

    // Callbacks — set by React context / main
    this.onOrganSelected   = null;
    this.onOrganHovered    = null;
    this.onOrganDeselected = null;
    this.onNerveSelected   = null;
    this.onNerveHovered    = null;
    this.onBoneSelected    = null;
    this.onBoneHovered     = null;
    this.onMuscleSelected  = null;
    this.onMuscleHovered   = null;

    // Nerves reference (set after NervesManager.build())
    this._nervesManager = null;

    this._initOrbit();
    this._initRaycasting();
    this._initKeyboard();
  }

  // ── OrbitControls ─────────────────────────────────────────────────────────

  _initOrbit() {
    const camera = this.scene.getCamera();
    const domEl  = this.scene.getRenderer().domElement;
    this.orbit   = new OrbitControls(camera, domEl);
    this.orbit.target.copy(this.scene.defaultCamTarget);
    this.orbit.enableDamping   = true;
    this.orbit.dampingFactor   = 0.08;
    this.orbit.minDistance     = 0.6;
    this.orbit.maxDistance     = 9.0;
    this.orbit.enablePan       = true;
    this.orbit.panSpeed        = 0.6;
    this.orbit.rotateSpeed     = 0.6;
    this.orbit.zoomSpeed       = 1.0;
    // 360° auto-rotation — same as the original model
    this.orbit.autoRotate      = true;
    this.orbit.autoRotateSpeed = 0.8;   // degrees/s at 60 fps
    this.orbit.update();
    this.scene.addUpdateFn(() => this.orbit.update());
    // Store in SceneManager so isolateOrgan/resetCamera work without passing orbit explicitly
    this.scene.setOrbitRef?.(this.orbit);

    // Pause auto-rotate while user is actively dragging; resume 2 s after release
    this._autoRotateEnabled = true;
    this._autoRotateTimer   = null;
    domEl.addEventListener('pointerdown', () => {
      this.orbit.autoRotate = false;
      if (this._autoRotateTimer) { clearTimeout(this._autoRotateTimer); this._autoRotateTimer = null; }
    });
    domEl.addEventListener('pointerup', () => {
      if (!this._autoRotateEnabled) return;
      this._autoRotateTimer = setTimeout(() => { this.orbit.autoRotate = true; }, 2000);
    });
  }

  // ── Raycasting ────────────────────────────────────────────────────────────

  _initRaycasting() {
    const domEl = this.scene.getRenderer().domElement;
    let ptrDown = null;

    domEl.addEventListener('pointerdown', e => {
      ptrDown = { x: e.clientX, y: e.clientY, t: Date.now() };
    });

    domEl.addEventListener('pointerup', e => {
      if (!ptrDown) return;
      const dx = Math.abs(e.clientX - ptrDown.x);
      const dy = Math.abs(e.clientY - ptrDown.y);
      const dt = Date.now() - ptrDown.t;
      ptrDown  = null;
      if (dx < 6 && dy < 6 && dt < 350) this._handleClick(e);
    });

    let pending = false;
    domEl.addEventListener('pointermove', e => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; this._handleHover(e); });
    });
  }

  _ndcFromEvent(e) {
    const rect = this.scene.getRenderer().domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width)  * 2 - 1,
      -((e.clientY - rect.top)  / rect.height) * 2 + 1,
    );
  }

  /**
   * Cast a ray and return the first hit.
   * @returns {{ type: 'organ'|'nerve', id: string } | null}
   */
  _pick(e) {
    this.pointer.copy(this._ndcFromEvent(e));
    this.raycaster.setFromCamera(this.pointer, this.scene.getCamera());

    // Gather all pickable objects
    const organs  = this.scene.getPickableOrgans?.() ?? [];
    const nerves  = this._nervesManager?.getPickable?.() ?? [];
    const bones   = this.scene.getPickableBones?.() ?? [];
    const muscles = this.scene.getPickableMuscles?.() ?? [];
    const all     = [...organs, ...nerves, ...bones, ...muscles];

    const hits = this.raycaster.intersectObjects(all, false);
    for (const hit of hits) {
      const { isOrgan, organId, isNerve, nerveId, isBone, boneId, isMuscle, muscleId } = hit.object.userData;
      if (isOrgan && organId) return { type: 'organ', id: organId };
      if (isNerve && nerveId) return { type: 'nerve', id: nerveId };
      if (isBone && boneId) return { type: 'bone', id: boneId };
      if (isMuscle && muscleId) return { type: 'muscle', id: muscleId };
    }
    return null;
  }

  _handleClick(e) {
    const hit = this._pick(e);
    if (!hit) {
      this.onOrganDeselected?.();
      return;
    }
    if (hit.type === 'organ') this.onOrganSelected?.(hit.id);
    if (hit.type === 'nerve') this.onNerveSelected?.(hit.id);
    if (hit.type === 'bone') this.onBoneSelected?.(hit.id);
    if (hit.type === 'muscle') this.onMuscleSelected?.(hit.id);
  }

  _handleHover(e) {
    const hit = this._pick(e);
    const dom = this.scene.getRenderer().domElement;
    dom.style.cursor = hit ? 'pointer' : 'grab';
    if (hit?.type === 'organ') {
      this.onOrganHovered?.(hit.id);
      this.onNerveHovered?.(null);
      this.onBoneHovered?.(null);
      this.onMuscleHovered?.(null);
    } else if (hit?.type === 'nerve') {
      this.onNerveHovered?.(hit.id);
      this.onOrganHovered?.(null);
      this.onBoneHovered?.(null);
      this.onMuscleHovered?.(null);
    } else if (hit?.type === 'bone') {
      this.onBoneHovered?.(hit.id);
      this.onOrganHovered?.(null);
      this.onNerveHovered?.(null);
      this.onMuscleHovered?.(null);
    } else if (hit?.type === 'muscle') {
      this.onMuscleHovered?.(hit.id);
      this.onOrganHovered?.(null);
      this.onNerveHovered?.(null);
      this.onBoneHovered?.(null);
    } else {
      this.onOrganHovered?.(null);
      this.onNerveHovered?.(null);
      this.onBoneHovered?.(null);
      this.onMuscleHovered?.(null);
    }
  }

  // ── Keyboard shortcuts ────────────────────────────────────────────────────

  _initKeyboard() {
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      switch (e.key.toLowerCase()) {
        case 'r':      this.resetCamera();                       break;
        case 'h':      this.scene.toggleBodyVisibility();        break;
        case 'escape': this.onOrganDeselected?.();               break;
        case 'i':
          if (this.scene.selectedId) this.isolateOrgan(this.scene.selectedId);
          break;
        case 'f': this.setCameraPreset('front'); break;
        case 'b': this.setCameraPreset('back');  break;
        case 't': this.setCameraPreset('top');   break;
      }
    });
  }

  // ── Public API ────────────────────────────────────────────────────────────

  setNervesManager(nm) { this._nervesManager = nm; }

  resetCamera()          { this.scene.resetCamera(this.orbit); }
  setAngle(angle)        { this.scene.setCameraPreset(angle, this.orbit); }
  setCameraPreset(angle) { this.scene.setCameraPreset(angle, this.orbit); }
  isolateOrgan(id)       { this.scene.isolateOrgan(id, this.orbit); }
  getOrbitControls()     { return this.orbit; }

  /** Toggle the 360° auto-rotation on/off. Returns the new enabled state. */
  toggleAutoRotate() {
    this._autoRotateEnabled = !this._autoRotateEnabled;
    this.orbit.autoRotate   = this._autoRotateEnabled;
    return this._autoRotateEnabled;
  }
  get isAutoRotating() { return this._autoRotateEnabled; }
}
