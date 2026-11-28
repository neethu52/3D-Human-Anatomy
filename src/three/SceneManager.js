/**
 * scene.js — SceneManager (Upgraded v2)
 *
 * CG concepts demonstrated:
 *  - WebGLRenderer (WebGL 2, ACESFilmic tone-mapping, sRGB output)
 *  - Perspective projection (PerspectiveCamera, frustum, near/far)
 *  - 5-light physically-based rig with shadow mapping (PCFSoftShadowMap)
 *  - RoomEnvironment → PMREMGenerator → scene.environment (IBL reflections)
 *  - Layer system: skin | skeleton | organs | nerves | circulatory groups
 *  - Biological animation: heartbeat (scale) + lung breathing (scale)
 *  - X-ray mode: transmission + opacity modulation across layers
 *  - Smooth camera tween via lerp + quadratic ease-in-out
 *  - FogExp2 atmospheric depth cueing
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildBodySilhouette, buildAllOrgans, buildSkeleton, buildMuscularSystem, buildBloodVessels } from './OrganBuilder.js';
import { BloodFlow } from './BloodFlow.js';

export class SceneManager {
  /**
   * @param {HTMLCanvasElement}       canvas
   * @param {object[]}                organData     Parsed organs.json
   * @param {THREE.LoadingManager}    loadingManager
   * @param {import('./materials.js').MaterialFactory} materialFactory
   */
  constructor(canvas, organData, loadingManager, materialFactory) {
    this.canvas          = canvas;
    this.organData       = organData;
    this.materialFactory = materialFactory;
    this.organMeshMap    = {};
    this.pickableOrgans  = [];
    this.pickableBones   = [];
    this.pickableMuscles = [];
    this.selectedId      = null;
    this.hoveredId       = null;
    this._updateFns      = [];
    this.onFps           = null;    // (fps) => void — set by ThreeCanvas
    this._pageMode       = 'welcome';

    // Animation state
    this._heartGroup   = null;
    this._lungGroups   = { left: null, right: null };
    this._bioAnim      = true;
    this._xrayMode     = false;
    this._clock        = new THREE.Clock();
    this._nervesManager = null;
    this._bloodFlow    = null;
    this._heartPhase   = 0;   // 0–2π heartbeat phase for blood pulse

    // Layer groups
    this.layers = {
      skin:        new THREE.Group(),
      skeleton:    new THREE.Group(),
      muscles:     new THREE.Group(),
      organs:      new THREE.Group(),
      nerves:      new THREE.Group(),
      circulatory: new THREE.Group(),
    };

    this._initRenderer();
    this._initCamera();
    this._initScene();
    this._initResizeObserver();
  }

  // ── Renderer ─────────────────────────────────────────────────────────────

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight);
    this.renderer.shadowMap.enabled  = true;
    this.renderer.shadowMap.type     = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping        = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace   = THREE.SRGBColorSpace;
  }

  // ── Resize handling ───────────────────────────────────────────────────────

  _initResizeObserver() {
    const obs = new ResizeObserver(() => this._onResize());
    obs.observe(this.canvas.parentElement);
    this._onResize(); // apply initial size
  }

  _onResize() {
    const container = this.canvas.parentElement;
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  // ── Camera ───────────────────────────────────────────────────────────────

  _initCamera() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.01, 100);
    this.defaultCamPos    = new THREE.Vector3(0, 0.30, 4.0);
    this.defaultCamTarget = new THREE.Vector3(0, 0.30, 0);
    this.camera.position.copy(this.defaultCamPos);
  }

  // ── Scene ────────────────────────────────────────────────────────────────

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070912');
    this.scene.fog = new THREE.FogExp2('#0a0d18', 0.07);

    // Add all layer groups to scene
    for (const group of Object.values(this.layers)) {
      this.scene.add(group);
    }

    // Hide skeleton + circulatory by default
    this.layers.skeleton.visible    = false;
    this.layers.circulatory.visible = false;

    this._initEnvironment();
    this._addLights();
  }

  /** IBL environment map via RoomEnvironment (no .hdr file required). */
  _initEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;   // drives clearcoat reflections
    pmrem.dispose();
  }

  _addLights() {
    // Ambient — soft warm fill
    this.scene.add(new THREE.AmbientLight(0xfff8f0, 0.30));

    // Key light (top-right-front, warm) — casts shadows
    const key = new THREE.DirectionalLight(0xfff2d8, 1.35);
    key.position.set(2.0, 3.2, 2.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near   = 0.5;
    key.shadow.camera.far    = 20;
    key.shadow.camera.left   = key.shadow.camera.bottom = -2.5;
    key.shadow.camera.right  = key.shadow.camera.top    =  2.5;
    key.shadow.bias          = -0.0004;
    this.scene.add(key);

    // Fill — cool blue-left side
    const fill = new THREE.DirectionalLight(0xb0ccff, 0.48);
    fill.position.set(-2.8, 1.2, 1.2);
    this.scene.add(fill);

    // Hemisphere (sky blue / ground warm)
    this.scene.add(new THREE.HemisphereLight(0x445577, 0x2a1808, 0.32));

    // Rim/back — separates body from background
    const rim = new THREE.DirectionalLight(0x6688bb, 0.38);
    rim.position.set(0, -0.5, -4.5);
    this.scene.add(rim);

    // Warm heart / chest glow (pulsing in render loop)
    this._heartGlow = new THREE.PointLight(0xff3311, 0.20, 1.8, 2);
    this._heartGlow.position.set(-0.07, 0.32, 0.18);
    this.scene.add(this._heartGlow);

    // Brain glow (subtle cool)
    const brainGlow = new THREE.PointLight(0x88aaff, 0.10, 0.8, 2);
    brainGlow.position.set(0, 0.78, 0.12);
    this.scene.add(brainGlow);

    // Under-lighting (medical table feel)
    const under = new THREE.DirectionalLight(0x334466, 0.18);
    under.position.set(0, -4, 1);
    this.scene.add(under);
  }

  // ── Async scene population (called from main.js after renderer ready) ────

  async populate() {
    // Body silhouette (skin layer)
    const { group: skinGroup, materials: skinMats } = buildBodySilhouette();
    this.bodyGroup     = skinGroup;
    this.bodyMaterials = skinMats;
    this.layers.skin.add(skinGroup);

    // Skeleton layer
    const skeletonGroup = buildSkeleton();
    this.layers.skeleton.add(skeletonGroup);
    this.pickableBones = [];
    skeletonGroup.traverse(c => {
      if (c.isMesh && (c.userData.isBone || c.parent?.userData.isBone)) {
        if (!c.userData.boneId && c.parent?.userData.boneId) {
          c.userData.isBone = true;
          c.userData.boneId = c.parent.userData.boneId;
          c.userData.boneName = c.parent.userData.boneName;
        }
        this.pickableBones.push(c);
      }
    });

    // Muscles layer
    const muscleGroup = buildMuscularSystem();
    this.layers.muscles.add(muscleGroup);
    this.pickableMuscles = [];
    muscleGroup.traverse(c => {
      if (c.isMesh && (c.userData.isMuscle || c.parent?.userData.isMuscle)) {
        if (!c.userData.muscleId && c.parent?.userData.muscleId) {
          c.userData.isMuscle = true;
          c.userData.muscleId = c.parent.userData.muscleId;
          c.userData.muscleName = c.parent.userData.muscleName;
        }
        this.pickableMuscles.push(c);
      }
    });

    // Organs layer (async — creates PBR materials)
    this.organMeshMap = await buildAllOrgans(this.organData, this.materialFactory);
    for (const { group } of Object.values(this.organMeshMap)) {
      this.layers.organs.add(group);
    }

    // Build organ pick-list
    this.pickableOrgans = [];
    for (const { group } of Object.values(this.organMeshMap)) {
      group.traverse(c => { if (c.isMesh) this.pickableOrgans.push(c); });
    }

    // Store references for biological animations
    this._heartGroup         = this.organMeshMap['heart']?.group      ?? null;
    this._lungGroups.left    = this.organMeshMap['left_lung']?.group  ?? null;
    this._lungGroups.right   = this.organMeshMap['right_lung']?.group ?? null;

    // Blood vessel geometry layer
    const vesselGroup = buildBloodVessels();
    this.layers.circulatory.add(vesselGroup);
    this.layers.circulatory.visible = true;   // show by default

    // Animated blood particle flow
    this._bloodFlow = new BloodFlow(this.scene);
    this._bloodFlow.build();
  }

  // ── Layer management ─────────────────────────────────────────────────────

  /** Add an object to a named layer group. */
  addToLayer(layerName, obj) {
    this.layers[layerName]?.add(obj);
  }

  /** Show or hide a named layer (alias used by React context). */
  setLayerVisible(layerName, visible) {
    if (this.layers[layerName]) this.layers[layerName].visible = visible;
    if (layerName === 'circulatory') {
      this._bloodFlow?.setVisible(visible);
    }
  }
  setLayer(key, visible) { this.setLayerVisible(key, visible); }

  /** Set per-page camera/visual mode. */
  setPageMode(mode) {
    this._pageMode = mode;
    if (mode === 'welcome') {
      // gentle auto-rotate on welcome
    } else if (mode === 'dashboard') {
      this.showAllOrgans();
    }
  }

  /** Explicit show/hide of a single organ (preserves selection state). */
  setOrganVisible(organId, visible) {
    const e = this.organMeshMap[organId];
    if (e) e.group.visible = visible;
  }

  /** Highlight an organ with a custom emissive color (connected systems mode). */
  highlightOrgan(organId, colorHex = '#4FC3F7') {
    const entry = this.organMeshMap[organId];
    if (!entry) return;
    for (const mat of entry.materials) {
      mat.emissive.set(colorHex);
      mat.emissiveIntensity = 0.5;
      mat.needsUpdate = true;
    }
  }

  /** Set bio-animation flag (called by React context). */
  setBioAnim(enabled) { this.toggleBioAnimations(enabled); }

  /** Move camera close to an internal component position (best-effort). */
  focusComponent(organId, componentId) {
    if (this.internalAnatomy) {
      this.internalAnatomy.focus(organId, componentId);
    } else {
      const orbitCtrl = this._orbitRef;
      this.isolateOrgan(organId, orbitCtrl);
    }
  }

  /** Store orbit reference so isolateOrgan can be called without it. */
  setOrbitRef(orbit) { this._orbitRef = orbit; }

  /** Toggle X-ray mode: skin nearly invisible, organs semi-transparent. */
  setXRayMode(enabled) {
    this._xrayMode = enabled;
    // Skin
    for (const mat of (this.bodyMaterials ?? [])) {
      mat.opacity     = enabled ? 0.04 : (this.layers.skin.visible ? 0.13 : 0);
      mat.needsUpdate = true;
    }
    // Organs
    this.layers.organs.traverse(child => {
      if (!child.isMesh) return;
      child.material.transparent       = enabled ? true : (child.material._wasTransparent ?? false);
      child.material.opacity           = enabled ? 0.55 : 1.0;
      child.material.needsUpdate       = true;
    });
  }

  // ── Biological animations ─────────────────────────────────────────────────

  /** Pause or resume heartbeat + breathing. */
  toggleBioAnimations(enabled) {
    this._bioAnim = enabled;
    // Reset to resting scale when paused
    if (!enabled) {
      this._heartGroup?.scale.setScalar(1);
      this._lungGroups.left?.scale.set(1, 1, 1);
      this._lungGroups.right?.scale.set(1, 1, 1);
    }
  }

  _animateHeartbeat(nowMs) {
    if (!this._heartGroup) return;
    const bpm    = 72;
    const period = (60 / bpm) * 1000;
    const t      = (nowMs % period) / period;
    let s;
    if      (t < 0.12) s = 1.0 + (t / 0.12) * 0.068;
    else if (t < 0.28) s = 1.068 - ((t - 0.12) / 0.16) * 0.068;
    else               s = 1.0;
    this._heartGroup.scale.setScalar(s);
    this._heartPhase = t * Math.PI * 2;   // expose phase for blood pulse

    // Heart glow pulses with beat
    if (this._heartGlow) {
      this._heartGlow.intensity = 0.12 + (s - 1.0) * 4.0;
    }
  }

  _animateBreathing(nowMs) {
    const period = 4200; // ms (≈14 breaths/min)
    const phase  = Math.sin(((nowMs % period) / period) * Math.PI * 2);
    const sx = 1.0 + phase * 0.055;
    const sy = 1.0 + phase * 0.045;
    this._lungGroups.left?.scale.set(sx, sy, sx);
    this._lungGroups.right?.scale.set(sx, sy, sx);
  }

  // ── Animation loop ────────────────────────────────────────────────────────

  addUpdateFn(fn) { this._updateFns.push(fn); }

  /**
   * Start the render loop.
   * @param {import('./NervesManager.js').NervesManager|null} nervesManager
   * @param simEngine optional SimulationEngine
   * @param connected optional ConnectedSystems
   */
  start(nervesManager = null, simEngine = null, connected = null) {
    this._nervesManager = nervesManager;
    this._simEngine     = simEngine;
    this._connected     = connected;

    let frames = 0, lastFpsTime = performance.now();

    const loop = now => {
      requestAnimationFrame(loop);
      const delta = this._clock.getDelta();

      if (this._bioAnim) {
        this._animateHeartbeat(now);
        this._animateBreathing(now);
      }

      this._nervesManager?.update(delta, now);
      this._simEngine?.update(delta);
      this._connected?.update(delta);
      this._bloodFlow?.update(delta, this._heartPhase);

      for (const fn of this._updateFns) fn(now);

      // FPS — fire React callback
      frames++;
      if (now - lastFpsTime >= 1000) {
        const fps = Math.round(frames * 1000 / (now - lastFpsTime));
        frames = 0; lastFpsTime = now;
        this.onFps?.(fps);
      }

      this.renderer.render(this.scene, this.camera);
    };
    requestAnimationFrame(loop);
  }

  // ── Camera control ────────────────────────────────────────────────────────

  setCameraPreset(angle, orbit) {
    const d = 4.0, t = this.defaultCamTarget.clone();
    const presets = {
      front: new THREE.Vector3(0,    0.30,  d),
      back:  new THREE.Vector3(0,    0.30, -d),
      left:  new THREE.Vector3(-d,   0.30,  0),
      right: new THREE.Vector3( d,   0.30,  0),
      top:   new THREE.Vector3(0,    d,     0.001),
    };
    this._animateCam(presets[angle] ?? this.defaultCamPos.clone(), t, orbit);
  }

  resetCamera(orbit) {
    const o = orbit ?? this._orbitRef;
    if (o) this._animateCam(this.defaultCamPos.clone(), this.defaultCamTarget.clone(), o);
    else {
      this.camera.position.copy(this.defaultCamPos);
    }
  }
  /** Alias used by DashboardPage camera presets */
  setAngle(angle) { this.setCameraPreset(angle, this._orbitRef); }

  isolateOrgan(organId, orbit) {
    const o = orbit ?? this._orbitRef;
    const entry = this.organMeshMap[organId];
    if (!entry) return;
    const box    = new THREE.Box3().setFromObject(entry.group);
    const centre = box.getCenter(new THREE.Vector3());
    const size   = box.getSize(new THREE.Vector3()).length();
    const dist   = Math.max(size * 3.4, 0.5);
    if (o) this._animateCam(centre.clone().add(new THREE.Vector3(0, 0.05, dist)), centre, o, 500);
    // Fade all other organs
    for (const [id, entry2] of Object.entries(this.organMeshMap)) {
      const fade = id !== organId;
      for (const mat of entry2.materials) {
        mat.transparent = true;
        mat.opacity = fade ? 0.08 : 1.0;
        mat.needsUpdate = true;
      }
    }
    // Hide body for detail view
    for (const mat of (this.bodyMaterials ?? [])) {
      mat.opacity = 0.03; mat.needsUpdate = true;
    }
  }

  _animateCam(endPos, endTarget, orbit, dur = 650) {
    if (this._camAnimRaf) cancelAnimationFrame(this._camAnimRaf);
    const sp = this.camera.position.clone(), st = orbit.target.clone(), t0 = performance.now();
    const tick = now => {
      const r = Math.min((now - t0) / dur, 1);
      const e = r < 0.5 ? 2 * r * r : -1 + (4 - 2 * r) * r;
      this.camera.position.lerpVectors(sp, endPos, e);
      orbit.target.lerpVectors(st, endTarget, e);
      orbit.update();
      if (r < 1) {
        this._camAnimRaf = requestAnimationFrame(tick);
      } else {
        this._camAnimRaf = null;
      }
    };
    this._camAnimRaf = requestAnimationFrame(tick);
  }

  // ── Organ visual state ────────────────────────────────────────────────────

  get bodyVisible() { return this.layers.skin.visible; }

  selectOrgan(organId) {
    this.selectedId = organId;
    this._refreshVisuals();
  }

  deselectOrgan() {
    this.selectedId = null;
    this.hoveredId  = null;
    this._refreshVisuals();
  }

  hoverOrgan(organId) {
    if (organId === this.hoveredId) return;
    this.hoveredId = organId;
    this._refreshVisuals();
  }

  _refreshVisuals() {
    const hasSel = this.selectedId !== null;
    for (const [id, { materials }] of Object.entries(this.organMeshMap)) {
      const isSel  = id === this.selectedId;
      const isHov  = id === this.hoveredId;
      for (const mat of materials) {
        if (isSel) {
          mat.emissive.set('#FFA726');
          mat.emissiveIntensity = 0.42;
          mat.transparent       = this._xrayMode;
          mat.opacity           = this._xrayMode ? 0.55 : 1.0;
        } else if (isHov && !hasSel) {
          mat.emissive.set('#4FC3F7');
          mat.emissiveIntensity = 0.22;
          mat.transparent       = this._xrayMode;
          mat.opacity           = this._xrayMode ? 0.55 : 1.0;
        } else if (hasSel) {
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0;
          mat.transparent       = true;
          mat.opacity           = this._xrayMode ? 0.18 : 0.22;
        } else {
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0;
          mat.transparent       = this._xrayMode;
          mat.opacity           = this._xrayMode ? 0.55 : 1.0;
        }
        mat.needsUpdate = true;
      }
    }

    // Body silhouette opacity
    const bodyOp = hasSel
      ? 0.04
      : (this.layers.skin.visible ? (this._xrayMode ? 0.04 : 0.13) : 0);
    for (const mat of (this.bodyMaterials ?? [])) {
      mat.opacity = bodyOp;
      mat.needsUpdate = true;
    }
  }

  showAllOrgans() {
    for (const { group } of Object.values(this.organMeshMap)) group.visible = true;
    this.deselectOrgan();
  }

  setOrganVisibility(organId, visible) {
    const e = this.organMeshMap[organId];
    if (e) e.group.visible = visible;
  }

  filterBySystem(system) {
    for (const [id, { group }] of Object.entries(this.organMeshMap)) {
      const organ   = this.organData.find(o => o.id === id);
      group.visible = system === 'all' || organ?.system === system;
    }
    this.deselectOrgan();
  }

  toggleBodyVisibility() {
    this.layers.skin.visible = !this.layers.skin.visible;
    this._refreshVisuals();
    return this.layers.skin.visible;
  }

  // ── Accessors ─────────────────────────────────────────────────────────────

  getCamera()         { return this.camera; }
  getRenderer()       { return this.renderer; }
  getScene()          { return this.scene; }
  getPickableOrgans()  { return this.pickableOrgans; }
  getPickableBones()   { return this.pickableBones; }
  getPickableMuscles() { return this.pickableMuscles; }
  getOrganData(id)     { return this.organData.find(o => o.id === id); }

  // ── Blood Circulation Controls ──────────────────────────────────────────
  setBloodSpeed(speed) {
    this._bloodFlow?.setSpeed(speed);
  }

  setBloodFilter(filter) {
    this._bloodFlow?.setFilter(filter);
  }

  toggleBloodPlay() {
    return this._bloodFlow?.toggle();
  }

  focusPulmonary(orbit) {
    const o = orbit ?? this._orbitRef;
    if (o) {
      // Zoom into thoracic heart-lung pulmonary circuit
      this._animateCam(
        new THREE.Vector3(0, 0.35, 1.35),
        new THREE.Vector3(0, 0.35, 0),
        o,
        650
      );
    }
  }

  focusSystemic(orbit) {
    const o = orbit ?? this._orbitRef;
    if (o) {
      // Full body view of systemic circulation
      this._animateCam(
        this.defaultCamPos.clone(),
        this.defaultCamTarget.clone(),
        o,
        650
      );
    }
  }

  selectBone(boneId) {
    this.selectedId = boneId;
    for (const mesh of this.pickableBones) {
      if (mesh.userData.boneId === boneId) {
        mesh.material.emissive.set('#FFA726');
        mesh.material.emissiveIntensity = 0.45;
      } else {
        mesh.material.emissive.set(0x191610);
        mesh.material.emissiveIntensity = 0.08;
      }
      mesh.material.needsUpdate = true;
    }
  }

  selectMuscle(muscleId) {
    this.selectedId = muscleId;
    for (const mesh of this.pickableMuscles) {
      if (mesh.userData.muscleId === muscleId) {
        mesh.material.emissive.set('#FF7043');
        mesh.material.emissiveIntensity = 0.55;
      } else {
        mesh.material.emissive.set(0x280808);
        mesh.material.emissiveIntensity = 0.12;
      }
      mesh.material.needsUpdate = true;
    }
  }
}
