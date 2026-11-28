/**
 * InternalAnatomy.js — 3D Internal Structures and Component Focus
 *
 * Provides anatomical markers, cutaway visibility, and smooth camera targeting
 * for internal components of all major organs.
 */

import * as THREE from 'three';

/* ── Component offsets relative to each organ's root group ──────────────── */
const COMPONENT_LOCATIONS = {
  heart: {
    right_atrium:             new THREE.Vector3( 0.070,  0.095,  0.015),
    tricuspid_valve:          new THREE.Vector3( 0.035,  0.035,  0.025),
    right_ventricle:          new THREE.Vector3( 0.045, -0.020,  0.050),
    pulmonary_valve:          new THREE.Vector3(-0.020,  0.090,  0.040),
    left_atrium:              new THREE.Vector3(-0.055,  0.105, -0.020),
    mitral_valve:             new THREE.Vector3(-0.035,  0.035,  0.010),
    left_ventricle:           new THREE.Vector3(-0.035, -0.030,  0.030),
    aortic_valve:             new THREE.Vector3( 0.005,  0.065,  0.025),
    aorta:                    new THREE.Vector3( 0.010,  0.135,  0.020),
    superior_vena_cava:       new THREE.Vector3( 0.062,  0.140,  0.006),
    coronary_arteries:        new THREE.Vector3(-0.015,  0.020,  0.090),
    interventricular_septum:  new THREE.Vector3( 0.000, -0.010,  0.030),
  },
  brain: {
    frontal_lobe:             new THREE.Vector3( 0.000,  0.055,  0.095),
    parietal_lobe:            new THREE.Vector3( 0.000,  0.090, -0.020),
    temporal_lobe:            new THREE.Vector3( 0.110, -0.035,  0.025),
    occipital_lobe:           new THREE.Vector3( 0.000,  0.010, -0.110),
    cerebellum:               new THREE.Vector3( 0.000, -0.080, -0.075),
    brainstem:                new THREE.Vector3( 0.000, -0.140, -0.030),
    corpus_callosum:          new THREE.Vector3( 0.000,  0.045,  0.000),
    thalamus:                 new THREE.Vector3( 0.000,  0.010,  0.000),
    hypothalamus:             new THREE.Vector3( 0.000, -0.040,  0.030),
    hippocampus:              new THREE.Vector3( 0.045, -0.040, -0.010),
    amygdala:                 new THREE.Vector3(-0.040, -0.050,  0.035),
  },
  left_lung: {
    trachea:                  new THREE.Vector3( 0.185,  0.140,  0.020),
    left_bronchus:            new THREE.Vector3( 0.065,  0.055,  0.020),
    bronchioles:              new THREE.Vector3( 0.010,  0.020,  0.015),
    alveoli:                  new THREE.Vector3(-0.030, -0.060,  0.020),
    left_upper_lobe:          new THREE.Vector3( 0.000,  0.090,  0.010),
    left_lower_lobe:          new THREE.Vector3( 0.000, -0.095, -0.015),
    pulmonary_artery:         new THREE.Vector3( 0.055,  0.070,  0.025),
    diaphragm:                new THREE.Vector3( 0.000, -0.160,  0.000),
  },
  right_lung: {
    trachea:                  new THREE.Vector3(-0.185,  0.140,  0.020),
    right_bronchus:           new THREE.Vector3(-0.065,  0.055,  0.020),
    bronchioles:              new THREE.Vector3(-0.010,  0.020,  0.015),
    alveoli:                  new THREE.Vector3( 0.030, -0.060,  0.020),
    right_upper_lobe:         new THREE.Vector3( 0.000,  0.100,  0.010),
    right_middle_lobe:        new THREE.Vector3( 0.020, -0.015,  0.015),
    right_lower_lobe:         new THREE.Vector3( 0.000, -0.110, -0.015),
    pulmonary_artery:         new THREE.Vector3(-0.055,  0.070,  0.025),
    diaphragm:                new THREE.Vector3( 0.000, -0.160,  0.000),
  },
  liver: {
    right_lobe:               new THREE.Vector3( 0.050,  0.000,  0.000),
    left_lobe:                new THREE.Vector3(-0.100,  0.010,  0.010),
    caudate_lobe:             new THREE.Vector3( 0.020, -0.010, -0.055),
    quadrate_lobe:            new THREE.Vector3( 0.040, -0.025,  0.040),
    gallbladder:              new THREE.Vector3( 0.072, -0.040,  0.032),
    portal_vein:              new THREE.Vector3( 0.040, -0.065, -0.015),
    hepatic_artery:           new THREE.Vector3( 0.030, -0.040,  0.005),
    bile_duct:                new THREE.Vector3( 0.055, -0.055,  0.035),
  },
  left_kidney: {
    renal_cortex:             new THREE.Vector3( 0.000,  0.030,  0.040),
    renal_medulla:            new THREE.Vector3( 0.000,  0.000,  0.000),
    renal_pelvis:             new THREE.Vector3(-0.030,  0.000,  0.000),
    nephrons:                 new THREE.Vector3( 0.020,  0.040,  0.030),
    renal_artery:             new THREE.Vector3(-0.080,  0.010,  0.000),
    renal_vein:               new THREE.Vector3(-0.085, -0.010,  0.000),
    ureter:                   new THREE.Vector3(-0.042, -0.070,  0.000),
    adrenal_gland:            new THREE.Vector3( 0.000,  0.072,  0.000),
  },
  right_kidney: {
    renal_cortex:             new THREE.Vector3( 0.000,  0.030,  0.040),
    renal_medulla:            new THREE.Vector3( 0.000,  0.000,  0.000),
    renal_pelvis:             new THREE.Vector3( 0.030,  0.000,  0.000),
    nephrons:                 new THREE.Vector3(-0.020,  0.040,  0.030),
    renal_artery:             new THREE.Vector3( 0.080,  0.010,  0.000),
    renal_vein:               new THREE.Vector3( 0.085, -0.010,  0.000),
    ureter:                   new THREE.Vector3( 0.042, -0.070,  0.000),
    adrenal_gland:            new THREE.Vector3( 0.000,  0.072,  0.000),
  },
  stomach: {
    fundus:                   new THREE.Vector3(-0.035,  0.075,  0.010),
    body_gastric:             new THREE.Vector3(-0.018,  0.010,  0.020),
    pylorus:                  new THREE.Vector3( 0.060, -0.055,  0.012),
    pyloric_sphincter:        new THREE.Vector3( 0.095, -0.065,  0.012),
    greater_curvature:        new THREE.Vector3(-0.080, -0.020,  0.010),
    lesser_curvature:         new THREE.Vector3( 0.020,  0.020,  0.015),
    rugae_folds:              new THREE.Vector3(-0.020,  0.025,  0.030),
    cardia:                   new THREE.Vector3(-0.050,  0.095,  0.005),
  },
  small_intestine: {
    duodenum:                 new THREE.Vector3( 0.090,  0.145,  0.015),
    jejunum:                  new THREE.Vector3(-0.050,  0.040,  0.050),
    ileum:                    new THREE.Vector3( 0.020, -0.080,  0.050),
    mesentery:                new THREE.Vector3( 0.000,  0.000,  0.000),
  },
  large_intestine: {
    cecum:                    new THREE.Vector3( 0.145, -0.190,  0.000),
    ascending_colon:          new THREE.Vector3( 0.145,  0.000,  0.000),
    transverse_colon:         new THREE.Vector3( 0.000,  0.115,  0.025),
    descending_colon:         new THREE.Vector3(-0.145,  0.000,  0.000),
    sigmoid_colon:            new THREE.Vector3(-0.070, -0.210,  0.020),
    rectum:                   new THREE.Vector3( 0.005, -0.280, -0.010),
    appendix:                 new THREE.Vector3( 0.150, -0.240,  0.010),
  },
};

export class InternalAnatomy {
  /**
   * @param {import('./SceneManager.js').SceneManager} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'internal-anatomy-markers';
    this.scene.getScene().add(this.group);

    this._activeOrganId = null;
    this._markers = new Map(); // compId -> { pin, ring, worldPos }
    this._activeCompId = null;
    this._pulseTime = 0;

    // Register update in scene render loop
    this.scene.addUpdateFn((now) => this._update(now));
  }

  show(organId) {
    this.hide();
    this._activeOrganId = organId;

    const organEntry = this.scene.organMeshMap?.[organId];
    if (!organEntry) return;

    // Make parent organ semi-transparent for clear view into interior
    for (const mat of organEntry.materials) {
      mat.transparent = true;
      mat.opacity = 0.65;
      mat.needsUpdate = true;
    }

    const locs = COMPONENT_LOCATIONS[organId] || {};
    const rootPos = organEntry.group.position;

    // Build pins for components
    for (const [compId, relPos] of Object.entries(locs)) {
      const worldPos = relPos.clone().add(rootPos);
      const marker = this._createPin(compId, worldPos);
      this.group.add(marker.group);
      this._markers.set(compId, { ...marker, worldPos });
    }
  }

  _createPin(compId, pos) {
    const group = new THREE.Group();
    group.position.copy(pos);

    // Glowing core sphere
    const sphereGeo = new THREE.SphereGeometry(0.008, 12, 10);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x4fc3f7,
      transparent: true,
      opacity: 0.9,
    });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    group.add(sphere);

    // Halo ring
    const ringGeo = new THREE.RingGeometry(0.011, 0.015, 20);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    group.add(ring);

    return { group, sphere, ring, sphereMat, ringMat };
  }

  focus(organId, compId) {
    if (this._activeOrganId !== organId) {
      this.show(organId);
    }
    this._activeCompId = compId;

    // Reset styles
    for (const [id, m] of this._markers.entries()) {
      const isSel = id === compId;
      m.sphereMat.color.setHex(isSel ? 0xffd54f : 0x4fc3f7);
      m.ringMat.color.setHex(isSel ? 0xffb300 : 0x00e5ff);
      m.sphere.scale.setScalar(isSel ? 1.6 : 1.0);
      m.ring.scale.setScalar(isSel ? 1.8 : 1.0);
    }

    const marker = this._markers.get(compId);
    const orbit = this.scene._orbitRef;
    if (marker && orbit) {
      const targetPos = marker.worldPos.clone();
      const camPos = targetPos.clone().add(new THREE.Vector3(0, 0.02, 0.28));
      this.scene._animateCam(camPos, targetPos, orbit, 550);
    }
  }

  hide() {
    this._activeOrganId = null;
    this._activeCompId = null;

    // Dispose markers
    for (const m of this._markers.values()) {
      this.group.remove(m.group);
      m.sphere.geometry.dispose();
      m.sphereMat.dispose();
      m.ring.geometry.dispose();
      m.ringMat.dispose();
    }
    this._markers.clear();
  }

  _update(now) {
    if (!this._markers.size) return;
    const camera = this.scene.getCamera();
    const t = now * 0.003;

    for (const [id, m] of this._markers.entries()) {
      // Billboard ring to face camera
      if (camera) m.ring.quaternion.copy(camera.quaternion);

      // Pulse active pin
      if (id === this._activeCompId) {
        const pulse = 1.0 + Math.sin(t * 3.5) * 0.25;
        m.ring.scale.setScalar(1.8 * pulse);
        m.ringMat.opacity = 0.5 + Math.sin(t * 3.5) * 0.3;
      }
    }
  }

  dispose() {
    this.hide();
    this.scene.getScene().remove(this.group);
  }
}
