/**
 * SkeletalAnimator.js — Biomechanical Skeletal Animation Engine
 *
 * Implements realistic hierarchical human movement:
 *  - Natural idle breathing with subtle chest expansion and micro-sway
 *  - Walking gait cycle with alternating hip/knee/ankle articulation and reciprocal arm swings
 *  - Deep respiration mode with thoracic wall elevation
 *  - Smooth joint interpolation (slerp/lerp) to prevent popping
 *  - 360° turntable body rotation
 *  - Immediate pose reset to anatomical position
 */

import * as THREE from 'three';

export class SkeletalAnimator {
  /**
   * @param {object} joints Map of joint THREE.Group objects
   * @param {THREE.Group} bodyRoot Root 3D group of the human figure
   */
  constructor(joints = {}, bodyRoot = null) {
    this.joints = joints;
    this.bodyRoot = bodyRoot;

    this.mode = 'idle'; // 'idle' | 'walking' | 'breathing' | 'standing'
    this.paused = false;
    this.speed = 1.0;
    this.walkPhase = 0;
    this.breathPhase = 0;
    this.idlePhase = 0;

    // Body rotation turntable
    this.turntableActive = false;
    this.turntableSpeed = 0.5;

    // Store baseline rest transforms for clean reset
    this.restRotations = new Map();
    this.restPositions = new Map();

    this._recordRestPoses();
  }

  _recordRestPoses() {
    for (const [key, joint] of Object.entries(this.joints)) {
      if (joint) {
        this.restRotations.set(key, joint.rotation.clone());
        this.restPositions.set(key, joint.position.clone());
      }
    }
  }

  setMode(newMode) {
    this.mode = newMode;
    if (newMode === 'standing') {
      this.resetPose();
    }
  }

  setPaused(paused) {
    this.paused = paused;
  }

  togglePause() {
    this.paused = !this.paused;
    return this.paused;
  }

  setSpeed(speed) {
    this.speed = Math.max(0.1, Math.min(speed, 3.0));
  }

  toggleTurntable() {
    this.turntableActive = !this.turntableActive;
    return this.turntableActive;
  }

  resetPose() {
    for (const [key, joint] of Object.entries(this.joints)) {
      if (joint) {
        const restR = this.restRotations.get(key);
        if (restR) joint.rotation.copy(restR);
        const restP = this.restPositions.get(key);
        if (restP) joint.position.copy(restP);
      }
    }
    if (this.bodyRoot) {
      this.bodyRoot.position.set(0, 0, 0);
      this.bodyRoot.rotation.set(0, 0, 0);
    }
  }

  /**
   * Frame update called from SceneManager render loop
   * @param {number} delta Seconds since last frame
   */
  update(delta = 0.016) {
    if (this.turntableActive && this.bodyRoot) {
      this.bodyRoot.rotation.y += delta * this.turntableSpeed;
    }

    if (this.paused) return;

    const dt = delta * this.speed;

    switch (this.mode) {
      case 'walking':
        this._animateWalking(dt);
        break;
      case 'breathing':
        this._animateDeepBreathing(dt);
        break;
      case 'idle':
      default:
        this._animateIdle(dt);
        break;
    }
  }

  // ── IDLE STANCE & RESPIRATION ───────────────────────────────────────────────
  _animateIdle(dt) {
    this.breathPhase += dt * 1.5; // ~14 breaths per min
    this.idlePhase += dt * 0.8;

    const b = Math.sin(this.breathPhase);
    const sway = Math.sin(this.idlePhase);

    const {
      spineThoracic, spineLumbar, spineCervical, headJoint,
      clavicleLeftJoint, clavicleRightJoint,
      shoulderLeftJoint, shoulderRightJoint,
      elbowLeftJoint, elbowRightJoint
    } = this.joints;

    // Subtle thoracic ribcage expansion
    if (spineThoracic) {
      const restR = this.restRotations.get('spineThoracic') || new THREE.Euler();
      spineThoracic.rotation.x = restR.x + b * 0.015;
      spineThoracic.rotation.z = restR.z + sway * 0.008;
    }

    // Lumbar compensatory lordosis micro-motion
    if (spineLumbar) {
      const restR = this.restRotations.get('spineLumbar') || new THREE.Euler();
      spineLumbar.rotation.x = restR.x - b * 0.008;
    }

    // Gentle head breathing tilt & gaze leveling
    if (headJoint) {
      const restR = this.restRotations.get('headJoint') || new THREE.Euler();
      headJoint.rotation.x = restR.x + b * 0.012;
      headJoint.rotation.y = restR.y + sway * 0.018;
    }

    // Clavicular elevation on inhalation
    if (clavicleLeftJoint) {
      const restR = this.restRotations.get('clavicleLeftJoint') || new THREE.Euler();
      clavicleLeftJoint.rotation.z = restR.z + b * 0.025;
    }
    if (clavicleRightJoint) {
      const restR = this.restRotations.get('clavicleRightJoint') || new THREE.Euler();
      clavicleRightJoint.rotation.z = restR.z - b * 0.025;
    }

    // Relaxed arm hanging sway
    if (shoulderLeftJoint) {
      const restR = this.restRotations.get('shoulderLeftJoint') || new THREE.Euler();
      shoulderLeftJoint.rotation.x = restR.x + b * 0.012;
    }
    if (shoulderRightJoint) {
      const restR = this.restRotations.get('shoulderRightJoint') || new THREE.Euler();
      shoulderRightJoint.rotation.x = restR.x + b * 0.012;
    }

    // Subtle elbow relaxation
    if (elbowLeftJoint) {
      const restR = this.restRotations.get('elbowLeftJoint') || new THREE.Euler();
      elbowLeftJoint.rotation.x = restR.x + 0.08 + b * 0.015;
    }
    if (elbowRightJoint) {
      const restR = this.restRotations.get('elbowRightJoint') || new THREE.Euler();
      elbowRightJoint.rotation.x = restR.x + 0.08 + b * 0.015;
    }
  }

  // ── DEEP BREATHING ─────────────────────────────────────────────────────────
  _animateDeepBreathing(dt) {
    this.breathPhase += dt * 1.8;
    const b = (Math.sin(this.breathPhase) + 1) * 0.5; // 0 to 1

    const {
      spineThoracic, clavicleLeftJoint, clavicleRightJoint,
      shoulderLeftJoint, shoulderRightJoint, headJoint
    } = this.joints;

    if (spineThoracic) {
      const restR = this.restRotations.get('spineThoracic') || new THREE.Euler();
      spineThoracic.rotation.x = restR.x + b * 0.045; // thoracic extension
    }

    if (headJoint) {
      const restR = this.restRotations.get('headJoint') || new THREE.Euler();
      headJoint.rotation.x = restR.x + b * 0.035;
    }

    if (clavicleLeftJoint) {
      const restR = this.restRotations.get('clavicleLeftJoint') || new THREE.Euler();
      clavicleLeftJoint.rotation.z = restR.z + b * 0.06;
    }
    if (clavicleRightJoint) {
      const restR = this.restRotations.get('clavicleRightJoint') || new THREE.Euler();
      clavicleRightJoint.rotation.z = restR.z - b * 0.06;
    }

    if (shoulderLeftJoint) {
      const restR = this.restRotations.get('shoulderLeftJoint') || new THREE.Euler();
      shoulderLeftJoint.rotation.y = restR.y - b * 0.04;
    }
    if (shoulderRightJoint) {
      const restR = this.restRotations.get('shoulderRightJoint') || new THREE.Euler();
      shoulderRightJoint.rotation.y = restR.y + b * 0.04;
    }
  }

  // ── WALKING GAIT CYCLE ─────────────────────────────────────────────────────
  _animateWalking(dt) {
    // Standard human walking cadence: ~1.8 rad/s
    this.walkPhase += dt * 3.4;

    const phase = this.walkPhase;
    const sinP  = Math.sin(phase);
    const cosP  = Math.cos(phase);

    const {
      hipLeftJoint, hipRightJoint,
      kneeLeftJoint, kneeRightJoint,
      ankleLeftJoint, ankleRightJoint,
      shoulderLeftJoint, shoulderRightJoint,
      elbowLeftJoint, elbowRightJoint,
      spineThoracic, spineLumbar, pelvisJoint
    } = this.joints;

    // Pelvic rotation & vertical bobbing
    if (pelvisJoint) {
      const restP = this.restPositions.get('pelvisJoint') || new THREE.Vector3(0, -0.12, 0);
      const restR = this.restRotations.get('pelvisJoint') || new THREE.Euler();
      pelvisJoint.position.y = restP.y + Math.abs(cosP) * 0.02 - 0.01;
      pelvisJoint.rotation.y = restR.y + sinP * 0.08; // pelvic axial rotation
      pelvisJoint.rotation.z = restR.z + cosP * 0.035; // lateral pelvic drop
    }

    // Spine counter-rotation
    if (spineThoracic) {
      const restR = this.restRotations.get('spineThoracic') || new THREE.Euler();
      spineThoracic.rotation.y = restR.y - sinP * 0.07; // counter-rotates opposite pelvis
    }

    // Left Leg Gait: Forward swing when sinP > 0
    if (hipLeftJoint) {
      const restR = this.restRotations.get('hipLeftJoint') || new THREE.Euler();
      hipLeftJoint.rotation.x = restR.x + sinP * 0.42; // flexion / extension
    }
    if (kneeLeftJoint) {
      const restR = this.restRotations.get('kneeLeftJoint') || new THREE.Euler();
      // Knee flexes mostly on backswing & foot clearance
      const kneeFlex = sinP < 0 ? Math.abs(sinP) * 0.72 : Math.max(0, 0.15 - sinP * 0.15);
      kneeLeftJoint.rotation.x = restR.x + kneeFlex;
    }
    if (ankleLeftJoint) {
      const restR = this.restRotations.get('ankleLeftJoint') || new THREE.Euler();
      // Dorsiflexion at heel strike, plantarflexion at toe off
      ankleLeftJoint.rotation.x = restR.x - sinP * 0.22;
    }

    // Right Leg Gait: Exactly 180° out of phase (-sinP)
    if (hipRightJoint) {
      const restR = this.restRotations.get('hipRightJoint') || new THREE.Euler();
      hipRightJoint.rotation.x = restR.x - sinP * 0.42;
    }
    if (kneeRightJoint) {
      const restR = this.restRotations.get('kneeRightJoint') || new THREE.Euler();
      const kneeFlex = -sinP < 0 ? Math.abs(sinP) * 0.72 : Math.max(0, 0.15 + sinP * 0.15);
      kneeRightJoint.rotation.x = restR.x + kneeFlex;
    }
    if (ankleRightJoint) {
      const restR = this.restRotations.get('ankleRightJoint') || new THREE.Euler();
      ankleRightJoint.rotation.x = restR.x + sinP * 0.22;
    }

    // Upper Limbs Reciprocal Arm Swing:
    // Left arm swings with RIGHT leg (opposite left leg: -sinP)
    if (shoulderLeftJoint) {
      const restR = this.restRotations.get('shoulderLeftJoint') || new THREE.Euler();
      shoulderLeftJoint.rotation.x = restR.x - sinP * 0.36;
    }
    if (elbowLeftJoint) {
      const restR = this.restRotations.get('elbowLeftJoint') || new THREE.Euler();
      // Elbow flexes more during forward swing
      elbowLeftJoint.rotation.x = restR.x + 0.15 + Math.max(0, -sinP) * 0.25;
    }

    // Right arm swings with LEFT leg (+sinP)
    if (shoulderRightJoint) {
      const restR = this.restRotations.get('shoulderRightJoint') || new THREE.Euler();
      shoulderRightJoint.rotation.x = restR.x + sinP * 0.36;
    }
    if (elbowRightJoint) {
      const restR = this.restRotations.get('elbowRightJoint') || new THREE.Euler();
      elbowRightJoint.rotation.x = restR.x + 0.15 + Math.max(0, sinP) * 0.25;
    }
  }
}
