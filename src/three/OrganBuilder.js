/**
 * OrganBuilder.js — Anatomically Realistic Human Anatomy 3D Model Builder (v4)
 *
 * Provides:
 *  1. Complete human skeletal system (Cranium, Mandible, Spine C1-L5, Sacrum,
 *     Rib cage 1-12, Sternum, Clavicles, Scapulae, Humerus, Radius, Ulna, Hands/Fingers,
 *     Pelvis, Femurs, Patellae, Tibiae, Fibulae, Feet/Toes).
 *  2. Complete human muscular system (Pectorals, Deltoids, Biceps, Triceps,
 *     Forearms, Rectus Abdominis, Obliques, Trapezius, Latissimus Dorsi, Gluteus,
 *     Quadriceps, Hamstrings, Gastrocnemius, Tibialis Anterior).
 *  3. Anatomically positioned internal organs with sub-structures (Heart, Brain,
 *     Lungs, Liver, Kidneys, Stomach, Pancreas, Spleen, Small & Large Intestines, Bladder).
 *  4. Arterial and venous vascular trees (Systemic + Pulmonary circulation).
 *  5. Semi-transparent anatomical body skin layer with natural human proportions.
 */

import * as THREE from 'three';

// ── Low-Level Geometry Helpers ────────────────────────────────────────────────

function scaledSphere(radius, sx, sy, sz, wSeg = 28, hSeg = 20) {
  const geo = new THREE.SphereGeometry(radius, wSeg, hSeg);
  geo.applyMatrix4(new THREE.Matrix4().makeScale(sx, sy, sz));
  return geo;
}

function tube(pts, radius, seg = 20, rad = 8) {
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, seg, radius, rad, false);
}

function vec3(x, y, z) {
  return new THREE.Vector3(x, y, z);
}

function addMesh(group, geo, material, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material.clone());
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

// ── Bone & Muscle Shared Materials ───────────────────────────────────────────

const boneMaterial = () => new THREE.MeshStandardMaterial({
  color: new THREE.Color('#E8E0CD'),
  roughness: 0.52,
  metalness: 0.04,
  emissive: new THREE.Color(0x191610),
  emissiveIntensity: 0.08,
});

const muscleMaterial = () => new THREE.MeshStandardMaterial({
  color: new THREE.Color('#A83232'),
  roughness: 0.62,
  metalness: 0.02,
  emissive: new THREE.Color(0x280808),
  emissiveIntensity: 0.12,
});

// ── 1. BODY SILHOUETTE (Skin Layer) ──────────────────────────────────────────

export function buildBodySilhouette() {
  const group = new THREE.Group();
  group.name = 'body-silhouette';
  const materials = [];

  const COLOR = '#d1b294';
  const OPACITY = 0.14;

  function addSkin(geo, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(COLOR),
      transparent: true,
      opacity: OPACITY,
      side: THREE.DoubleSide,
      roughness: 0.48,
      metalness: 0.0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.45,
      envMapIntensity: 0.5,
    });
    materials.push(m);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
    return mesh;
  }

  // Cranium and face
  addSkin(scaledSphere(0.148, 1.0, 1.12, 0.98, 32, 24), 0, 0.90, 0);
  // Chin / jaw
  addSkin(scaledSphere(0.065, 0.95, 0.65, 0.85, 20, 16), 0, 0.76, 0.04);
  // Neck
  addSkin(new THREE.CylinderGeometry(0.056, 0.070, 0.13, 20), 0, 0.74, -0.01);

  // Thorax (chest)
  addSkin(scaledSphere(0.205, 1.14, 0.82, 0.80, 24, 18), 0, 0.52, 0.01);
  // Lower ribs & upper abdomen
  addSkin(scaledSphere(0.194, 1.10, 0.75, 0.78, 24, 18), 0, 0.36, 0.01);
  // Abdomen & waist
  addSkin(scaledSphere(0.186, 1.08, 0.70, 0.82, 22, 16), 0, 0.16, 0.01);
  // Pelvis and hips
  addSkin(scaledSphere(0.198, 1.20, 0.62, 1.02, 24, 18), 0, -0.10, 0.00);

  // Shoulders (deltoid caps)
  addSkin(scaledSphere(0.075, 1.05, 0.88, 0.88, 16, 12), -0.27, 0.57, 0);
  addSkin(scaledSphere(0.075, 1.05, 0.88, 0.88, 16, 12),  0.27, 0.57, 0);

  // Arms (Upper arm, forearm, hand)
  for (const side of [-1, 1]) {
    // Upper arm
    addSkin(new THREE.CapsuleGeometry(0.058, 0.28, 6, 12), side * 0.34, 0.33, 0, 0, 0, -side * 0.22);
    // Forearm
    addSkin(new THREE.CapsuleGeometry(0.046, 0.26, 6, 12), side * 0.41, 0.03, 0, 0, 0, -side * 0.35);
    // Hand
    addSkin(scaledSphere(0.045, 0.95, 0.75, 0.55, 12, 10), side * 0.47, -0.18, 0);
  }

  // Legs (Thighs, knees, calves, feet)
  for (const side of [-1, 1]) {
    // Thigh
    addSkin(new THREE.CapsuleGeometry(0.082, 0.34, 6, 14), side * 0.10, -0.40, 0);
    // Knee contour
    addSkin(scaledSphere(0.065, 0.95, 0.85, 0.90, 14, 10), side * 0.105, -0.62, 0.02);
    // Calf
    addSkin(new THREE.CapsuleGeometry(0.062, 0.31, 6, 14), side * 0.11, -0.80, 0.01);
    // Foot
    addSkin(scaledSphere(0.050, 1.45, 0.45, 0.70, 14, 10), side * 0.11, -1.00, 0.07);
  }

  return { group, materials };
}

// ── 2. REALISTIC SKELETAL SYSTEM ─────────────────────────────────────────────

export function buildSkeleton() {
  const group = new THREE.Group();
  group.name = 'skeleton';

  const bMat = boneMaterial();

  function registerBone(mesh, id, name) {
    mesh.userData.isBone = true;
    mesh.userData.boneId = id;
    mesh.userData.boneName = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // ── Skull (Cranium + Facial Bones + Teeth) ──────────────────────────────────
  const skullGroup = new THREE.Group();
  skullGroup.position.set(0, 0.90, 0);

  // Neurocranium (cranial vault)
  const vault = new THREE.Mesh(scaledSphere(0.136, 1.0, 1.10, 0.96, 28, 22), bMat);
  skullGroup.add(vault);

  // Zygomatic arches (cheekbones)
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(scaledSphere(0.038, 0.8, 0.5, 0.7, 12, 8), bMat);
    cheek.position.set(side * 0.085, -0.05, 0.065);
    skullGroup.add(cheek);
  }

  // Eye orbits (orbital margins)
  for (const side of [-1, 1]) {
    const orbitTorus = new THREE.Mesh(
      new THREE.TorusGeometry(0.024, 0.006, 8, 16),
      bMat
    );
    orbitTorus.position.set(side * 0.042, -0.02, 0.115);
    skullGroup.add(orbitTorus);
  }

  // Nasal bone bridge & aperture
  const nasalBridge = new THREE.Mesh(
    new THREE.ConeGeometry(0.016, 0.048, 6),
    bMat
  );
  nasalBridge.position.set(0, -0.035, 0.125);
  nasalBridge.rotation.x = 0.35;
  skullGroup.add(nasalBridge);

  // Maxilla (upper jaw & teeth arch)
  const maxilla = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.010, 8, 16, Math.PI * 0.85),
    bMat
  );
  maxilla.position.set(0, -0.085, 0.088);
  maxilla.rotation.set(Math.PI / 2 + 0.2, 0, 0);
  skullGroup.add(maxilla);

  registerBone(skullGroup, 'cranium', 'Cranium (Skull)');

  // ── Mandible (Lower Jaw) ────────────────────────────────────────────────────
  const mandibleGroup = new THREE.Group();
  mandibleGroup.position.set(0, 0.74, 0.04);

  const jawArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.012, 8, 18, Math.PI * 0.82),
    bMat
  );
  jawArc.rotation.set(Math.PI / 2 - 0.25, 0, 0);
  mandibleGroup.add(jawArc);

  // Chin protuberance (mental protuberance)
  const chin = new THREE.Mesh(scaledSphere(0.022, 1.2, 0.7, 0.9, 10, 8), bMat);
  chin.position.set(0, -0.018, 0.042);
  mandibleGroup.add(chin);

  // Mandibular condyles (TMJ joints)
  for (const side of [-1, 1]) {
    const condyle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.009, 0.035, 8),
      bMat
    );
    condyle.position.set(side * 0.052, 0.035, -0.015);
    condyle.rotation.x = -0.3;
    mandibleGroup.add(condyle);
  }

  registerBone(mandibleGroup, 'mandible', 'Mandible (Lower Jaw)');

  // ── Full Vertebral Column (24 Vertebrae + Sacrum) ───────────────────────────
  const cervPts = [0.72, 0.69, 0.66, 0.63, 0.60, 0.57, 0.54];
  const thorPts = [0.51, 0.48, 0.44, 0.40, 0.36, 0.32, 0.28, 0.24, 0.20, 0.16, 0.12, 0.08];
  const lumbPts = [0.04, 0.00, -0.05, -0.10, -0.15];

  // Cervical spine (C1–C7)
  const cervGroup = new THREE.Group();
  cervPts.forEach((y, i) => {
    const vMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.024, 0.022, 10),
      bMat
    );
    vMesh.position.set(0, y, -0.048 - i * 0.001);
    cervGroup.add(vMesh);
  });
  registerBone(cervGroup, 'cervical_spine', 'Cervical Vertebrae (C1–C7)');

  // Thoracic spine (T1–T12)
  const thorGroup = new THREE.Group();
  thorPts.forEach((y, i) => {
    const vMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026 + i * 0.001, 0.027 + i * 0.001, 0.026, 12),
      bMat
    );
    vMesh.position.set(0, y, -0.058 - i * 0.001);
    thorGroup.add(vMesh);

    // Spinous process pointing downward
    const spineProc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.007, 0.022, 6),
      bMat
    );
    spineProc.position.set(0, y - 0.012, -0.075 - i * 0.001);
    spineProc.rotation.x = 0.5;
    thorGroup.add(spineProc);
  });
  registerBone(thorGroup, 'thoracic_spine', 'Thoracic Vertebrae (T1–T12)');

  // Lumbar spine (L1–L5)
  const lumbGroup = new THREE.Group();
  lumbPts.forEach((y, i) => {
    const vMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034 + i * 0.001, 0.036 + i * 0.001, 0.032, 14),
      bMat
    );
    vMesh.position.set(0, y, -0.054 + i * 0.002);
    lumbGroup.add(vMesh);
  });
  registerBone(lumbGroup, 'lumbar_spine', 'Lumbar Vertebrae (L1–L5)');

  // Sacrum & Coccyx
  const sacrumGroup = new THREE.Group();
  const sacrum = new THREE.Mesh(scaledSphere(0.058, 1.5, 0.72, 0.75, 14, 10), bMat);
  sacrum.position.set(0, -0.23, -0.035);
  sacrumGroup.add(sacrum);
  const coccyx = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.032, 6), bMat);
  coccyx.position.set(0, -0.28, -0.025);
  coccyx.rotation.x = 0.4;
  sacrumGroup.add(coccyx);
  registerBone(sacrumGroup, 'sacrum_coccyx', 'Sacrum & Coccyx');

  // ── Rib Cage (12 Pairs of Ribs) ─────────────────────────────────────────────
  const ribLevels = [
    { y: 0.58, rOuter: 0.142, zTip:  0.11, id: 'rib1' },
    { y: 0.52, rOuter: 0.165, zTip:  0.12, id: 'rib2' },
    { y: 0.46, rOuter: 0.182, zTip:  0.13, id: 'rib3' },
    { y: 0.40, rOuter: 0.194, zTip:  0.14, id: 'rib4' },
    { y: 0.34, rOuter: 0.200, zTip:  0.14, id: 'rib5' },
    { y: 0.28, rOuter: 0.202, zTip:  0.14, id: 'rib6' },
    { y: 0.22, rOuter: 0.198, zTip:  0.13, id: 'rib7' },
    { y: 0.16, rOuter: 0.190, zTip:  0.10, id: 'rib8' },
    { y: 0.11, rOuter: 0.180, zTip:  0.07, id: 'rib9' },
    { y: 0.06, rOuter: 0.165, zTip:  0.04, id: 'rib10' },
    { y: 0.02, rOuter: 0.148, zTip: -0.02, id: 'rib11' }, // floating
    { y:-0.02, rOuter: 0.130, zTip: -0.04, id: 'rib12' }, // floating
  ];

  const ribGroup = new THREE.Group();
  for (const { y, rOuter, zTip } of ribLevels) {
    for (const side of [-1, 1]) {
      const ribPts = [
        vec3(side * 0.025, y, -0.06),
        vec3(side * 0.080, y, -0.09),
        vec3(side * rOuter, y, -0.02),
        vec3(side * rOuter, y,  0.05),
        vec3(side * 0.090, y,  zTip),
        vec3(side * 0.025, y,  zTip),
      ];
      const ribMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 24, 0.007, 6, false),
        bMat
      );
      ribGroup.add(ribMesh);
    }
  }
  registerBone(ribGroup, 'rib_cage', 'Rib Cage (Costae 1–12)');

  // ── Sternum ─────────────────────────────────────────────────────────────────
  const sternumGroup = new THREE.Group();
  // Manubrium (upper)
  const manubrium = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.048, 0.016), bMat);
  manubrium.position.set(0, 0.54, 0.11);
  sternumGroup.add(manubrium);

  // Sternal body (gladiolus)
  const sternalBody = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.160, 0.014), bMat);
  sternalBody.position.set(0, 0.42, 0.125);
  sternumGroup.add(sternalBody);

  // Xiphoid process
  const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.038, 5), bMat);
  xiphoid.position.set(0, 0.31, 0.12);
  xiphoid.rotation.x = Math.PI;
  sternumGroup.add(xiphoid);

  registerBone(sternumGroup, 'sternum', 'Sternum (Breastbone)');

  // ── Clavicles ───────────────────────────────────────────────────────────────
  const clavicleGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const cPts = [
      vec3(side * 0.022, 0.55, 0.095),
      vec3(side * 0.130, 0.56, 0.075),
      vec3(side * 0.220, 0.55, 0.035),
    ];
    const cMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cPts), 16, 0.009, 8, false),
      bMat
    );
    clavicleGroup.add(cMesh);
  }
  registerBone(clavicleGroup, 'clavicle', 'Clavicle (Collarbone)');

  // ── Scapulae (Shoulder Blades) ──────────────────────────────────────────────
  const scapulaGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const blade = new THREE.Mesh(scaledSphere(0.065, 0.85, 1.25, 0.22, 14, 10), bMat);
    blade.position.set(side * 0.17, 0.47, -0.075);
    blade.rotation.set(-0.15, side * 0.35, -side * 0.1);
    scapulaGroup.add(blade);

    // Scapular spine & acromion
    const acromion = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.045), bMat);
    acromion.position.set(side * 0.21, 0.54, 0.01);
    scapulaGroup.add(acromion);
  }
  registerBone(scapulaGroup, 'scapula', 'Scapula (Shoulder Blade)');

  // ── Upper Limbs (Humerus, Radius, Ulna, Hands) ──────────────────────────────
  const humerusGroup = new THREE.Group();
  const forearmGroup = new THREE.Group();
  const handGroup = new THREE.Group();

  for (const side of [-1, 1]) {
    // Humerus
    const hShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.016, 0.26, 10),
      bMat
    );
    hShaft.position.set(side * 0.33, 0.33, 0);
    hShaft.rotation.z = -side * 0.22;
    humerusGroup.add(hShaft);

    // Humeral head (ball joint)
    const hHead = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), bMat);
    hHead.position.set(side * 0.28, 0.45, 0);
    humerusGroup.add(hHead);

    // Radius & Ulna (Forearm dual bones)
    const radius = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.24, 8), bMat);
    radius.position.set(side * 0.395, 0.04, 0.012);
    radius.rotation.z = -side * 0.35;
    forearmGroup.add(radius);

    const ulna = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.25, 8), bMat);
    ulna.position.set(side * 0.415, 0.03, -0.010);
    ulna.rotation.z = -side * 0.35;
    forearmGroup.add(ulna);

    // Olecranon (elbow beak)
    const olecranon = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), bMat);
    olecranon.position.set(side * 0.375, 0.17, -0.015);
    forearmGroup.add(olecranon);

    // Hand: Carpal cluster + Metacarpals + 5 Fingers
    const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.032), bMat);
    wrist.position.set(side * 0.45, -0.11, 0);
    handGroup.add(wrist);

    // 5 Individual finger rays
    for (let f = 0; f < 5; f++) {
      const fAngle = (f - 2) * 0.008;
      const finger = new THREE.Mesh(
        new THREE.CylinderGeometry(0.003, 0.004, 0.055, 6),
        bMat
      );
      finger.position.set(side * (0.46 + f * 0.004), -0.155, (f - 2) * 0.008);
      finger.rotation.z = -side * 0.15 + fAngle;
      handGroup.add(finger);
    }
  }

  registerBone(humerusGroup, 'humerus', 'Humerus (Upper Arm)');
  registerBone(forearmGroup, 'radius_ulna', 'Radius & Ulna (Forearm)');
  registerBone(handGroup, 'hand_bones', 'Hand & Wrist Bones');

  // ── Pelvic Girdle & Hip Joints ──────────────────────────────────────────────
  const pelvisGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    // Iliac wing
    const ilium = new THREE.Mesh(scaledSphere(0.088, 1.05, 0.55, 0.78, 16, 12), bMat);
    ilium.position.set(side * 0.135, -0.14, 0);
    ilium.rotation.y = side * 0.2;
    pelvisGroup.add(ilium);

    // Acetabulum (hip socket cup)
    const acetabulum = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.009, 8, 16),
      bMat
    );
    acetabulum.position.set(side * 0.12, -0.21, 0.02);
    acetabulum.rotation.y = Math.PI / 2 + side * 0.3;
    pelvisGroup.add(acetabulum);
  }

  // Pubic arch & ischium
  const pubicArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.014, 8, 20, Math.PI),
    bMat
  );
  pubicArch.position.set(0, -0.23, 0.02);
  pubicArch.rotation.set(Math.PI / 2, 0, 0);
  pelvisGroup.add(pubicArch);

  registerBone(pelvisGroup, 'pelvis', 'Pelvis (Pelvic Girdle)');

  // ── Lower Limbs (Femur, Patella, Tibia, Fibula, Feet) ───────────────────────
  const femurGroup = new THREE.Group();
  const patellaGroup = new THREE.Group();
  const lowerLegGroup = new THREE.Group();
  const footGroup = new THREE.Group();

  for (const side of [-1, 1]) {
    // Femur shaft
    const fShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.020, 0.38, 12),
      bMat
    );
    fShaft.position.set(side * 0.105, -0.42, 0);
    fShaft.rotation.z = -side * 0.04;
    femurGroup.add(fShaft);

    // Femoral head & angled neck
    const fHead = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), bMat);
    fHead.position.set(side * 0.085, -0.22, 0.01);
    femurGroup.add(fHead);

    const fNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.045, 8), bMat);
    fNeck.position.set(side * 0.098, -0.235, 0.005);
    fNeck.rotation.z = -side * 0.55;
    femurGroup.add(fNeck);

    // Greater trochanter (lateral hip bump)
    const trochanter = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.030, 0.025), bMat);
    trochanter.position.set(side * 0.125, -0.245, -0.005);
    femurGroup.add(trochanter);

    // Femoral bicondylar knee surface
    const fCondyles = new THREE.Mesh(scaledSphere(0.028, 1.2, 0.7, 0.9, 10, 8), bMat);
    fCondyles.position.set(side * 0.105, -0.605, 0.005);
    femurGroup.add(fCondyles);

    // Patella (Kneecap)
    const patella = new THREE.Mesh(scaledSphere(0.018, 1.0, 1.2, 0.6, 10, 8), bMat);
    patella.position.set(side * 0.105, -0.615, 0.038);
    patellaGroup.add(patella);

    // Tibia (Shinbone)
    const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.014, 0.34, 12), bMat);
    tibia.position.set(side * 0.108, -0.79, 0.01);
    lowerLegGroup.add(tibia);

    // Medial malleolus (inner ankle bone)
    const medMall = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), bMat);
    medMall.position.set(side * 0.092, -0.965, 0.015);
    lowerLegGroup.add(medMall);

    // Fibula (lateral slender bone)
    const fibula = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.33, 8), bMat);
    fibula.position.set(side * 0.134, -0.79, 0.00);
    lowerLegGroup.add(fibula);

    // Lateral malleolus (outer ankle bone)
    const latMall = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), bMat);
    latMall.position.set(side * 0.138, -0.970, 0.005);
    lowerLegGroup.add(latMall);

    // Calcaneus (Heel bone)
    const calcaneus = new THREE.Mesh(scaledSphere(0.022, 0.85, 0.75, 1.45, 10, 8), bMat);
    calcaneus.position.set(side * 0.11, -0.99, -0.015);
    footGroup.add(calcaneus);

    // Talus & tarsal arch
    const talus = new THREE.Mesh(scaledSphere(0.024, 0.9, 0.6, 1.1, 10, 8), bMat);
    talus.position.set(side * 0.11, -0.975, 0.035);
    footGroup.add(talus);

    // 5 Metatarsals and toes
    for (let t = 0; t < 5; t++) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.055, 6), bMat);
      toe.position.set(side * (0.095 + t * 0.006), -1.01, 0.075);
      toe.rotation.x = Math.PI / 2 - 0.1;
      footGroup.add(toe);
    }
  }

  registerBone(femurGroup, 'femur', 'Femur (Thigh Bone)');
  registerBone(patellaGroup, 'patella', 'Patella (Kneecap)');
  registerBone(lowerLegGroup, 'tibia_fibula', 'Tibia & Fibula (Lower Leg)');
  registerBone(footGroup, 'foot_bones', 'Foot & Ankle Bones');

  return group;
}

// ── 3. REALISTIC MUSCULAR SYSTEM ─────────────────────────────────────────────

export function buildMuscularSystem() {
  const group = new THREE.Group();
  group.name = 'muscles';

  const mMat = muscleMaterial();

  function registerMuscle(mesh, id, name) {
    mesh.userData.isMuscle = true;
    mesh.userData.muscleId = id;
    mesh.userData.muscleName = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // ── Pectoralis Major (Chest) ────────────────────────────────────────────────
  const pecGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(
      scaledSphere(0.078, 1.25, 0.75, 0.52, 16, 12),
      mMat
    );
    pec.position.set(side * 0.088, 0.47, 0.085);
    pec.rotation.set(0.1, side * 0.25, side * 0.12);
    pecGroup.add(pec);
  }
  registerMuscle(pecGroup, 'pectoralis_major', 'Pectoralis Major (Chest)');

  // ── Deltoids (Shoulders) ────────────────────────────────────────────────────
  const deltGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const delt = new THREE.Mesh(
      scaledSphere(0.065, 0.95, 1.15, 0.85, 16, 12),
      mMat
    );
    delt.position.set(side * 0.28, 0.52, 0.01);
    delt.rotation.z = -side * 0.22;
    deltGroup.add(delt);
  }
  registerMuscle(deltGroup, 'deltoid', 'Deltoid (Shoulder Cap)');

  // ── Biceps Brachii ──────────────────────────────────────────────────────────
  const bicepGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const bicep = new THREE.Mesh(
      scaledSphere(0.042, 0.85, 1.45, 0.85, 14, 10),
      mMat
    );
    bicep.position.set(side * 0.33, 0.34, 0.025);
    bicep.rotation.z = -side * 0.22;
    bicepGroup.add(bicep);
  }
  registerMuscle(bicepGroup, 'biceps_brachii', 'Biceps Brachii');

  // ── Triceps Brachii ─────────────────────────────────────────────────────────
  const tricepGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const tricep = new THREE.Mesh(
      scaledSphere(0.045, 0.95, 1.40, 0.80, 14, 10),
      mMat
    );
    tricep.position.set(side * 0.34, 0.33, -0.028);
    tricep.rotation.z = -side * 0.22;
    tricepGroup.add(tricep);
  }
  registerMuscle(tricepGroup, 'triceps_brachii', 'Triceps Brachii');

  // ── Forearm Musculature ─────────────────────────────────────────────────────
  const forearmMuscGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const fArm = new THREE.Mesh(
      scaledSphere(0.038, 0.85, 1.55, 0.75, 14, 10),
      mMat
    );
    fArm.position.set(side * 0.41, 0.04, 0.005);
    fArm.rotation.z = -side * 0.35;
    forearmMuscGroup.add(fArm);
  }
  registerMuscle(forearmMuscGroup, 'forearm_muscles', 'Forearm Musculature');

  // ── Rectus Abdominis (Six-Pack with Linea Alba) ─────────────────────────────
  const absGroup = new THREE.Group();
  const absTiers = [0.38, 0.31, 0.24, 0.17];
  absTiers.forEach((y, tier) => {
    for (const side of [-1, 1]) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.042, 0.052, 0.024),
        mMat
      );
      seg.position.set(side * 0.028, y, 0.095);
      absGroup.add(seg);
    }
  });
  // Tendinous linea alba central divider
  const lineaAlba = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.28, 0.020),
    boneMaterial()
  );
  lineaAlba.position.set(0, 0.27, 0.098);
  absGroup.add(lineaAlba);

  registerMuscle(absGroup, 'rectus_abdominis', 'Rectus Abdominis (Abdominals)');

  // ── External Obliques (Flanks) ──────────────────────────────────────────────
  const obliqueGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const obl = new THREE.Mesh(
      scaledSphere(0.072, 0.75, 1.35, 0.75, 16, 12),
      mMat
    );
    obl.position.set(side * 0.125, 0.22, 0.045);
    obl.rotation.set(0, -side * 0.3, -side * 0.15);
    obliqueGroup.add(obl);
  }
  registerMuscle(obliqueGroup, 'external_oblique', 'External Obliques');

  // ── Trapezius (Upper Back & Neck) ───────────────────────────────────────────
  const trapGroup = new THREE.Group();
  const trap = new THREE.Mesh(
    scaledSphere(0.145, 1.35, 0.95, 0.38, 18, 12),
    mMat
  );
  trap.position.set(0, 0.60, -0.065);
  trapGroup.add(trap);
  registerMuscle(trapGroup, 'trapezius', 'Trapezius (Upper Back)');

  // ── Latissimus Dorsi (Broad Back Wings) ──────────────────────────────────────
  const latGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const lat = new THREE.Mesh(
      scaledSphere(0.095, 0.85, 1.45, 0.42, 16, 12),
      mMat
    );
    lat.position.set(side * 0.13, 0.34, -0.065);
    lat.rotation.set(-0.1, -side * 0.2, -side * 0.15);
    latGroup.add(lat);
  }
  registerMuscle(latGroup, 'latissimus_dorsi', 'Latissimus Dorsi');

  // ── Gluteus Maximus (Hips) ──────────────────────────────────────────────────
  const gluteGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const glute = new THREE.Mesh(
      scaledSphere(0.082, 1.15, 0.90, 0.95, 16, 12),
      mMat
    );
    glute.position.set(side * 0.11, -0.16, -0.065);
    gluteGroup.add(glute);
  }
  registerMuscle(gluteGroup, 'gluteus_maximus', 'Gluteus Maximus');

  // ── Quadriceps Femoris (Thigh Extensors) ─────────────────────────────────────
  const quadGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    // Rectus femoris (central belly)
    const rf = new THREE.Mesh(scaledSphere(0.052, 0.9, 1.7, 0.85, 14, 10), mMat);
    rf.position.set(side * 0.10, -0.42, 0.038);
    quadGroup.add(rf);

    // Vastus lateralis (outer thigh)
    const vl = new THREE.Mesh(scaledSphere(0.048, 0.95, 1.6, 0.80, 14, 10), mMat);
    vl.position.set(side * 0.145, -0.42, 0.015);
    quadGroup.add(vl);

    // Vastus medialis (tear-drop above knee)
    const vm = new THREE.Mesh(scaledSphere(0.042, 0.85, 1.3, 0.75, 12, 10), mMat);
    vm.position.set(side * 0.068, -0.52, 0.025);
    quadGroup.add(vm);
  }
  registerMuscle(quadGroup, 'quadriceps_femoris', 'Quadriceps Femoris');

  // ── Hamstrings (Posterior Thigh) ────────────────────────────────────────────
  const hamGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const ham = new THREE.Mesh(scaledSphere(0.056, 0.95, 1.7, 0.85, 14, 10), mMat);
    ham.position.set(side * 0.105, -0.42, -0.035);
    hamGroup.add(ham);
  }
  registerMuscle(hamGroup, 'hamstrings', 'Hamstrings');

  // ── Gastrocnemius & Soleus (Calf) ───────────────────────────────────────────
  const calfGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    // Two heads of gastrocnemius
    const medHead = new THREE.Mesh(scaledSphere(0.038, 0.85, 1.5, 0.80, 12, 10), mMat);
    medHead.position.set(side * 0.098, -0.74, -0.028);
    calfGroup.add(medHead);

    const latHead = new THREE.Mesh(scaledSphere(0.036, 0.85, 1.4, 0.80, 12, 10), mMat);
    latHead.position.set(side * 0.126, -0.74, -0.025);
    calfGroup.add(latHead);

    // Achilles tendon
    const achilles = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.012, 0.14, 8),
      boneMaterial()
    );
    achilles.position.set(side * 0.11, -0.90, -0.025);
    calfGroup.add(achilles);
  }
  registerMuscle(calfGroup, 'gastrocnemius', 'Gastrocnemius & Soleus (Calf)');

  // ── Tibialis Anterior (Shin Muscle) ─────────────────────────────────────────
  const tibGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const tib = new THREE.Mesh(scaledSphere(0.030, 0.75, 1.6, 0.75, 12, 10), mMat);
    tib.position.set(side * 0.125, -0.76, 0.030);
    tibGroup.add(tib);
  }
  registerMuscle(tibGroup, 'tibialis_anterior', 'Tibialis Anterior');

  return group;
}

// ── 4. DETAILED INTERNAL ORGANS ──────────────────────────────────────────────

export async function buildAllOrgans(organDataList, materialFactory) {
  const result = {};
  for (const organ of organDataList) {
    const mat = await materialFactory.createOrganMaterial(organ.id, organ.color);
    const { group } = buildSingleOrgan(organ, mat);
    group.name = organ.id;
    group.position.set(...organ.position);

    const materials = [];
    group.traverse(child => {
      if (child.isMesh) {
        child.userData.isOrgan = true;
        child.userData.organId = organ.id;
        child.castShadow = true;
        child.receiveShadow = true;
        materials.push(child.material);
      }
    });
    result[organ.id] = { group, materials };
  }
  return result;
}

function buildSingleOrgan(organ, baseMat) {
  let group;
  switch (organ.id) {
    case 'heart':           group = buildHeart(baseMat);                break;
    case 'brain':           group = buildBrain(baseMat);                break;
    case 'left_lung':       group = buildLung(baseMat, 'left');         break;
    case 'right_lung':      group = buildLung(baseMat, 'right');        break;
    case 'liver':           group = buildLiver(baseMat);                break;
    case 'left_kidney':     group = buildKidney(baseMat, 'left');       break;
    case 'right_kidney':    group = buildKidney(baseMat, 'right');      break;
    case 'stomach':         group = buildStomach(baseMat);              break;
    case 'small_intestine': group = buildSmallIntestine(baseMat);       break;
    case 'large_intestine': group = buildLargeIntestine(baseMat);       break;
    case 'pancreas':        group = buildPancreas(baseMat);             break;
    case 'spleen':          group = buildSpleen(baseMat);               break;
    case 'bladder':         group = buildBladder(baseMat);              break;
    default:                group = buildDefault(baseMat);              break;
  }
  return { group };
}

// ── Heart ──
function buildHeart(mat) {
  const g = new THREE.Group();

  // Left & Right Ventricles
  addMesh(g, scaledSphere(0.105, 1.02, 1.16, 0.92, 36, 28), mat);
  addMesh(g, scaledSphere(0.068, 1.00, 0.84, 0.90, 28, 22), mat, [0.065, 0.065, 0.016]);
  addMesh(g, scaledSphere(0.060, 0.95, 0.80, 0.88, 26, 20), mat, [-0.054, 0.068, -0.012]);

  // Right Atrium
  const raMat = mat.clone(); raMat.color.multiply(new THREE.Color(0.88, 0.78, 0.78));
  addMesh(g, scaledSphere(0.042, 0.92, 0.92, 0.82, 18, 14), raMat, [0.075, 0.105, 0.012]);

  // Left Atrium
  const laMat = mat.clone(); laMat.color.multiply(new THREE.Color(0.96, 0.72, 0.72));
  addMesh(g, scaledSphere(0.040, 0.88, 0.90, 0.80, 16, 12), laMat, [-0.058, 0.112, -0.022]);

  // Aortic Arch (Ascending aorta curving over)
  const aortaMat = mat.clone(); aortaMat.color.set('#C0392B');
  addMesh(g,
    new THREE.TorusGeometry(0.042, 0.015, 10, 26, Math.PI * 0.75),
    aortaMat, [0.012, 0.110, 0.018], [Math.PI / 2, 0, 0.30]);

  // Pulmonary Trunk & Bifurcation
  const pulmMat = mat.clone(); pulmMat.color.set('#2952a3');
  addMesh(g, new THREE.CylinderGeometry(0.013, 0.016, 0.062, 10),
    pulmMat, [-0.025, 0.125, 0.016], [0, 0, 0.32]);

  // Superior Vena Cava
  addMesh(g, new THREE.CylinderGeometry(0.011, 0.013, 0.052, 10),
    pulmMat, [0.065, 0.130, 0.008], [0, 0, -0.15]);

  // Coronary Arteries (LAD & RCA)
  const artMat = mat.clone(); artMat.color.set('#9A1A1A');
  const ladPts = [
    vec3(0.006,  0.088, 0.082),
    vec3(-0.012, 0.042, 0.098),
    vec3(-0.022,-0.012, 0.090),
    vec3(-0.026,-0.068, 0.072),
    vec3(-0.018,-0.098, 0.046),
  ];
  addMesh(g, tube(ladPts, 0.005, 20, 6), artMat);

  const rcaPts = [
    vec3(0.075,  0.088,  0.032),
    vec3(0.092,  0.042,  0.012),
    vec3(0.084, -0.022, -0.012),
    vec3(0.062, -0.075, -0.022),
    vec3(0.032, -0.098, -0.016),
  ];
  addMesh(g, tube(rcaPts, 0.0046, 18, 6), artMat);

  g.rotation.set(-0.08, 0.05, 0.18);
  return g;
}

// ── Brain ──
function buildBrain(mat) {
  const g = new THREE.Group();

  // Right & Left Cerebral Hemispheres
  addMesh(g, scaledSphere(0.134, 1.02, 0.98, 0.94, 40, 30), mat, [0.016, 0, 0]);
  addMesh(g, scaledSphere(0.131, 0.99, 0.97, 0.92, 38, 28), mat, [-0.016, 0, 0]);

  // Cerebellum (bilateral folia lobes)
  const cblMat = mat.clone(); cblMat.color.multiply(new THREE.Color(0.88, 0.82, 0.84));
  addMesh(g, scaledSphere(0.076, 0.92, 0.75, 0.88, 22, 18), cblMat, [0.026, 0.012, 0.094]);
  addMesh(g, scaledSphere(0.070, 0.88, 0.72, 0.84, 20, 16), cblMat, [-0.026, 0.010, 0.090]);

  // Pons & Medulla
  const ponsMat = mat.clone(); ponsMat.color.multiply(new THREE.Color(0.84, 0.80, 0.82));
  addMesh(g, scaledSphere(0.066, 0.88, 0.72, 0.85, 18, 14), ponsMat, [0, -0.022, 0.072]);
  addMesh(g, scaledSphere(0.076, 1.34, 0.64, 0.95, 20, 16), mat, [0, -0.098, -0.086]);

  // Brainstem
  addMesh(g, new THREE.CylinderGeometry(0.022, 0.030, 0.095, 14),
    mat, [0, -0.145, -0.034], [0.30, 0, 0]);

  // Frontal & Temporal Lobes
  addMesh(g, scaledSphere(0.058, 0.95, 0.82, 0.92, 18, 14), mat, [0, 0.032, 0.102]);
  for (const side of [-1, 1]) {
    addMesh(g, scaledSphere(0.056, 0.72, 0.92, 0.80, 16, 12), mat,
      [side * 0.118, -0.042, 0.026]);
  }

  return g;
}

// ── Lungs ──
function buildLung(mat, side) {
  const g = new THREE.Group();
  const isRight = side === 'right';
  const sx = isRight ? 1.0 : 0.88;
  const bDir = isRight ? -1 : 1;

  if (isRight) {
    // Right lung — 3 distinct anatomical lobes
    addMesh(g, scaledSphere(0.082, sx * 0.90, 1.08, 0.75), mat, [0, 0.105, 0]);      // Superior
    addMesh(g, scaledSphere(0.072, sx * 0.93, 0.75, 0.74), mat, [0.020, -0.020, 0.014]); // Middle
    addMesh(g, scaledSphere(0.095, sx * 0.96, 1.04, 0.80), mat, [0, -0.125, -0.022]); // Inferior
  } else {
    // Left lung — 2 lobes with cardiac notch
    addMesh(g, scaledSphere(0.076, sx * 0.90, 1.08, 0.74), mat, [0, 0.095, 0]);      // Superior
    addMesh(g, scaledSphere(0.086, sx * 0.93, 1.02, 0.78), mat, [0, -0.108, -0.022]); // Inferior
  }

  // Bronchial Tree
  const brMat = mat.clone(); brMat.color.multiply(new THREE.Color(0.85, 0.80, 0.78));
  addMesh(g, new THREE.CylinderGeometry(0.016, 0.019, 0.078, 10),
    brMat, [bDir * 0.044, 0.042, 0.024], [0, 0, bDir * 0.38]);

  // Pulmonary Artery branches
  const paMat = mat.clone(); paMat.color.set('#2952a3');
  const paPts = [
    vec3(bDir * 0.040,  0.060,  0.026),
    vec3(bDir * 0.054,  0.042,  0.032),
    vec3(bDir * 0.062,  0.012,  0.026),
    vec3(bDir * 0.058, -0.032,  0.016),
  ];
  addMesh(g, tube(paPts, 0.010, 14, 8), paMat);

  g.rotation.y = isRight ? -0.08 : 0.08;
  return g;
}

// ── Liver ──
function buildLiver(mat) {
  const g = new THREE.Group();

  // Right & Left Lobes
  addMesh(g, scaledSphere(0.145, 1.15, 0.50, 0.84), mat, [0.044, 0, 0]);
  addMesh(g, scaledSphere(0.080, 0.85, 0.45, 0.68), mat, [-0.110, 0.012, 0.014]);

  // Caudate & Quadrate Lobes
  const cMat = mat.clone(); cMat.color.multiply(new THREE.Color(0.82, 0.70, 0.70));
  addMesh(g, scaledSphere(0.042, 0.72, 0.42, 0.56), cMat, [0.024, -0.014, -0.060]);
  addMesh(g, scaledSphere(0.032, 0.70, 0.40, 0.52), cMat, [0.042, -0.026, 0.042]);

  // Gallbladder (pear-shaped green vesicle)
  const gbMat = mat.clone(); gbMat.color.set('#3d6e24');
  addMesh(g, scaledSphere(0.032, 0.72, 1.15, 0.68), gbMat, [0.074, -0.042, 0.034]);

  // Hepatic Portal Vein
  const pvMat = mat.clone(); pvMat.color.set('#4a154b');
  const pvPts = [
    vec3(0.042, -0.070, -0.016),
    vec3(0.062, -0.042, -0.006),
    vec3(0.074, -0.012,  0.002),
  ];
  addMesh(g, tube(pvPts, 0.009, 12, 8), pvMat);

  g.rotation.set(-0.08, 0, 0.06);
  return g;
}

// ── Kidneys ──
function buildKidney(mat, side) {
  const g = new THREE.Group();
  const mir = side === 'left' ? -1 : 1;

  // Renal Cortex (bean shaped)
  addMesh(g, scaledSphere(0.066, 0.74, 1.04, 0.60, 28, 20), mat);

  // Renal Medulla
  const medMat = mat.clone(); medMat.color.multiply(new THREE.Color(0.65, 0.50, 0.50));
  addMesh(g, scaledSphere(0.048, 0.62, 0.82, 0.44, 20, 14), medMat);

  // Renal Pelvis & Hilum
  const pelMat = mat.clone(); pelMat.color.multiply(new THREE.Color(0.80, 0.70, 0.60));
  addMesh(g, scaledSphere(0.026, 0.55, 0.68, 0.42, 14, 10), pelMat, [mir * 0.032, 0, 0]);

  // Renal Artery (Red) & Vein (Blue)
  const raMat = mat.clone(); raMat.color.set('#C0392B');
  const rvMat = mat.clone(); rvMat.color.set('#2952a3');
  addMesh(g, tube([vec3(mir * 0.065, 0.005, 0), vec3(mir * 0.120, 0.002, 0)], 0.007, 8, 6), raMat);
  addMesh(g, tube([vec3(mir * 0.065, -0.012, 0), vec3(mir * 0.130, -0.008, 0)], 0.009, 8, 6), rvMat);

  // Ureter
  const urMat = mat.clone(); urMat.color.multiply(new THREE.Color(0.92, 0.86, 0.68));
  addMesh(g, new THREE.CylinderGeometry(0.007, 0.007, 0.095, 8),
    urMat, [mir * 0.044, -0.072, 0], [0, 0, mir * 0.28]);

  // Adrenal Gland
  const adMat = mat.clone(); adMat.color.set('#c8973a');
  addMesh(g, scaledSphere(0.025, 0.92, 0.72, 0.62, 12, 8), adMat, [mir * -0.010, 0.074, 0]);

  g.rotation.y = mir * 0.18;
  return g;
}

// ── Stomach ──
function buildStomach(mat) {
  const g = new THREE.Group();

  // Fundus and Corpus
  addMesh(g, scaledSphere(0.076, 0.94, 0.98, 0.84), mat, [-0.024, 0.062, 0]);
  addMesh(g, scaledSphere(0.072, 0.92, 1.04, 0.80), mat, [-0.015, -0.024, 0.015]);

  // Pylorus & Sphincter
  addMesh(g, scaledSphere(0.052, 0.84, 0.82, 0.72), mat, [0.062, -0.060, 0.014]);
  addMesh(g, new THREE.TorusGeometry(0.028, 0.014, 10, 20),
    mat, [0.100, -0.070, 0.014], [Math.PI / 2, 0, 0]);

  // Cardia inlet
  addMesh(g, new THREE.CylinderGeometry(0.015, 0.019, 0.040, 10),
    mat, [-0.054, 0.100, 0.006], [0.3, 0, -0.2]);

  g.rotation.set(0.05, 0, -0.14);
  return g;
}

// ── Small Intestine ──
function buildSmallIntestine(mat) {
  const g = new THREE.Group();
  const turns = 4.2;

  const pts = [];
  for (let i = 0; i <= 420; i++) {
    const t = (i / 420) * turns * Math.PI * 2;
    const radius = 0.140 - (i / 420) * 0.032;
    const y = ((i / 420) - 0.5) * 0.295;
    const wobble = Math.sin(t * 2.4) * 0.014;
    pts.push(vec3(Math.cos(t) * radius + wobble, y, Math.sin(t) * radius + wobble));
  }
  const tubeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 420, 0.014, 8, false),
    mat.clone()
  );
  tubeMesh.castShadow = true;
  tubeMesh.receiveShadow = true;
  g.add(tubeMesh);

  // Duodenum C-Loop
  const duoPts = [];
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 1.1;
    duoPts.push(vec3(0.092 + Math.cos(t) * 0.068, 0.148 - Math.sin(t) * 0.068, 0.016));
  }
  const duoMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(duoPts), 60, 0.017, 8, false),
    mat.clone()
  );
  g.add(duoMesh);

  return g;
}

// ── Large Intestine (Colon) ──
function buildLargeIntestine(mat) {
  const g = new THREE.Group();

  const colonPts = [
    vec3( 0.145, -0.19,  0.00),  // Cecum
    vec3( 0.145, -0.10,  0.00),  // Ascending
    vec3( 0.148,  0.00,  0.00),
    vec3( 0.145,  0.08,  0.00),
    vec3( 0.140,  0.12, -0.01),  // Hepatic flexure
    vec3( 0.110,  0.13,  0.01),
    vec3( 0.050,  0.12,  0.025), // Transverse
    vec3(-0.010,  0.11,  0.028),
    vec3(-0.070,  0.12,  0.025),
    vec3(-0.110,  0.14,  0.012), // Splenic flexure
    vec3(-0.145,  0.13, -0.012),
    vec3(-0.145,  0.07,  0.00),  // Descending
    vec3(-0.148, -0.02,  0.00),
    vec3(-0.145, -0.11,  0.00),
    vec3(-0.130, -0.17,  0.012), // Sigmoid
    vec3(-0.070, -0.21,  0.022),
    vec3( 0.000, -0.22,  0.012),
    vec3( 0.010, -0.26,  0.000), // Rectum
    vec3( 0.005, -0.31, -0.022),
  ];

  const curve = new THREE.CatmullRomCurve3(colonPts, false, 'catmullrom', 0.4);
  const colMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 220, 0.022, 10, false),
    mat.clone()
  );
  colMesh.castShadow = true;
  colMesh.receiveShadow = true;
  g.add(colMesh);

  // Haustra sacculations (segmented colon bumps)
  const haustraMat = mat.clone();
  haustraMat.color.multiply(new THREE.Color(0.85, 0.80, 0.78));
  const haustraPoints = curve.getPoints(40);
  haustraPoints.forEach((pt, i) => {
    if (i % 3 !== 0) return;
    const bump = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 8, 6),
      haustraMat.clone()
    );
    bump.position.copy(pt);
    g.add(bump);
  });

  // Appendix
  const appPts = [
    vec3(0.145, -0.190,  0.000),
    vec3(0.160, -0.235,  0.012),
    vec3(0.152, -0.272,  0.012),
  ];
  addMesh(g, tube(appPts, 0.008, 20, 7), mat.clone());

  return g;
}

// ── Pancreas ──
function buildPancreas(mat) {
  const g = new THREE.Group();
  const panMat = mat.clone(); panMat.color.set('#d4ab6a');
  const pts = [
    vec3( 0.085, 0.095,  0.015), // Head in C-loop
    vec3( 0.040, 0.110,  0.010), // Body
    vec3(-0.020, 0.115,  0.005),
    vec3(-0.080, 0.125, -0.015), // Tail to spleen
  ];
  addMesh(g, tube(pts, 0.016, 18, 8), panMat);
  return g;
}

// ── Spleen ──
function buildSpleen(mat) {
  const g = new THREE.Group();
  const spMat = mat.clone(); spMat.color.set('#6a2434');
  addMesh(g, scaledSphere(0.052, 0.75, 1.15, 0.65, 16, 12), spMat, [-0.125, 0.13, -0.03]);
  return g;
}

// ── Bladder ──
function buildBladder(mat) {
  const g = new THREE.Group();
  const bldMat = mat.clone(); bldMat.color.set('#c98d60');
  addMesh(g, scaledSphere(0.055, 1.05, 0.95, 0.90, 18, 14), bldMat, [0, -0.26, 0.04]);
  return g;
}

function buildDefault(mat) {
  const g = new THREE.Group();
  addMesh(g, new THREE.SphereGeometry(0.08, 20, 16), mat);
  return g;
}

// ── 5. FULL SYSTEMIC & PULMONARY VASCULAR TREES ───────────────────────────────

export function buildBloodVessels() {
  const group = new THREE.Group();
  group.name = 'blood-vessels';

  const artMat = () => new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D32F2F'),
    emissive: new THREE.Color('#7A1010'),
    emissiveIntensity: 0.22,
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 0.92,
  });

  const venMat = () => new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1976D2'),
    emissive: new THREE.Color('#0A2A5A'),
    emissiveIntensity: 0.18,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    transparent: true,
    opacity: 0.90,
  });

  function addVessel(pts, radius, matFn, seg = 20, rad = 8, isArtery = true) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, seg, radius, rad, false);
    const mesh = new THREE.Mesh(geo, matFn());
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData.isVessel = true;
    mesh.userData.isArtery = isArtery;
    mesh.userData.isVein = !isArtery;
    group.add(mesh);
    return mesh;
  }

  // ── 1. Systemic Aorta (Ascending → Arch → Descending → Abdominal) ───────────
  addVessel([
    vec3( 0.025,  0.355,  0.085),
    vec3( 0.020,  0.420,  0.078),
    vec3( 0.010,  0.485,  0.062),
    vec3(-0.025,  0.510,  0.030), // Arch apex
    vec3(-0.035,  0.490, -0.020),
    vec3(-0.025,  0.440, -0.055), // Descending
    vec3(-0.018,  0.360, -0.065),
    vec3(-0.015,  0.270, -0.068),
    vec3(-0.012,  0.180, -0.065),
    vec3(-0.010,  0.090, -0.062),
    vec3(-0.008,  0.000, -0.058), // Abdominal
    vec3(-0.006, -0.090, -0.052),
    vec3(-0.004, -0.165, -0.048), // Bifurcation
  ], 0.016, artMat, 50, 10, true);

  // ── 2. Inferior Vena Cava (IVC) ─────────────────────────────────────────────
  addVessel([
    vec3( 0.038,  0.350,  0.072),
    vec3( 0.038,  0.270, -0.050),
    vec3( 0.036,  0.180, -0.055),
    vec3( 0.034,  0.090, -0.052),
    vec3( 0.032,  0.000, -0.048),
    vec3( 0.030, -0.090, -0.044),
    vec3( 0.028, -0.165, -0.040),
  ], 0.018, venMat, 40, 10, false);

  // ── 3. Superior Vena Cava (SVC) ─────────────────────────────────────────────
  addVessel([
    vec3( 0.038,  0.350,  0.072),
    vec3( 0.045,  0.440,  0.055),
    vec3( 0.048,  0.520,  0.035),
  ], 0.015, venMat, 16, 8, false);

  // ── 4. Carotid Arteries & Jugular Veins (Head / Brain Circulation) ──────────
  for (const side of [-1, 1]) {
    // Common carotid artery
    addVessel([
      vec3(side * 0.020, 0.510, 0.028),
      vec3(side * 0.055, 0.560, 0.010),
      vec3(side * 0.065, 0.640, -0.002),
      vec3(side * 0.065, 0.720, -0.004),
      vec3(side * 0.040, 0.820, 0.010),
    ], 0.008, artMat, 20, 8, true);

    // Internal jugular vein
    addVessel([
      vec3(side * 0.042, 0.820, 0.010),
      vec3(side * 0.070, 0.720, -0.004),
      vec3(side * 0.072, 0.640, 0.000),
      vec3(side * 0.068, 0.560, 0.012),
      vec3(side * 0.048, 0.520, 0.035),
    ], 0.009, venMat, 20, 8, false);
  }

  // ── 5. Subclavian, Brachial & Radial Arteries (Arms) ─────────────────────────
  for (const side of [-1, 1]) {
    // Subclavian & Brachial artery
    addVessel([
      vec3(side * 0.035, 0.510, 0.025),
      vec3(side * 0.120, 0.520, 0.015),
      vec3(side * 0.220, 0.490, -0.005),
      vec3(side * 0.310, 0.380, 0.000),
      vec3(side * 0.360, 0.220, 0.005),
      vec3(side * 0.410, 0.060, 0.010),
      vec3(side * 0.460, -0.100, 0.005),
    ], 0.007, artMat, 30, 8, true);

    // Cephalic / Brachial vein
    addVessel([
      vec3(side * 0.460, -0.100, 0.005),
      vec3(side * 0.410, 0.060, 0.010),
      vec3(side * 0.360, 0.220, 0.005),
      vec3(side * 0.310, 0.380, 0.000),
      vec3(side * 0.220, 0.490, -0.005),
      vec3(side * 0.120, 0.520, 0.015),
      vec3(side * 0.048, 0.520, 0.035),
    ], 0.008, venMat, 30, 8, false);
  }

  // ── 6. Pulmonary Circulation (Heart <-> Lungs) ──────────────────────────────
  // Pulmonary trunk and left/right pulmonary arteries (carrying deoxygenated blood to lungs)
  addVessel([
    vec3(-0.022, 0.418, 0.092),
    vec3(-0.045, 0.445, 0.065),
    vec3(-0.090, 0.448, 0.035),
    vec3(-0.145, 0.420, 0.005),
  ], 0.011, venMat, 16, 8, false); // blue (deoxygenated)

  addVessel([
    vec3(-0.022, 0.418, 0.092),
    vec3( 0.020, 0.445, 0.075),
    vec3( 0.080, 0.448, 0.035),
    vec3( 0.140, 0.420, 0.005),
  ], 0.011, venMat, 16, 8, false); // blue (deoxygenated)

  // Pulmonary veins (4 veins returning oxygenated red blood to left atrium)
  for (const side of [-1, 1]) {
    addVessel([
      vec3(side * 0.145, 0.420, 0.005),
      vec3(side * 0.090, 0.435, 0.025),
      vec3(side * 0.035, 0.410, 0.055),
      vec3(-0.025, 0.380, 0.075),
    ], 0.008, artMat, 14, 8, true); // bright red (oxygenated)
  }

  // ── 7. Abdominal Visceral Circulation (Celiac, Mesenteric, Renal) ────────────
  // Celiac trunk (Liver/Stomach)
  addVessel([
    vec3(-0.008, 0.090, -0.062),
    vec3( 0.035, 0.085, -0.025),
    vec3( 0.075, 0.080,  0.015),
  ], 0.007, artMat, 10, 6, true);

  // Superior mesenteric artery (Intestines)
  addVessel([
    vec3(-0.008,  0.045, -0.060),
    vec3( 0.010,  0.025, -0.030),
    vec3( 0.015, -0.020, -0.010),
    vec3( 0.005, -0.080,  0.010),
  ], 0.007, artMat, 14, 6, true);

  // Renal arteries & veins (bilateral)
  for (const side of [-1, 1]) {
    addVessel([
      vec3(-0.008, 0.025, -0.058),
      vec3(side * 0.060, 0.022, -0.028),
      vec3(side * 0.100, 0.020, -0.005),
    ], 0.007, artMat, 10, 6, true);

    addVessel([
      vec3(side * 0.100, 0.005, -0.005),
      vec3(side * 0.060, 0.008, -0.028),
      vec3( 0.034, 0.012, -0.050),
    ], 0.008, venMat, 10, 6, false);
  }

  // ── 8. Iliac, Femoral & Tibial Vessels (Legs & Feet) ─────────────────────────
  for (const side of [-1, 1]) {
    // Common iliac & Femoral artery
    addVessel([
      vec3(-0.004, -0.165, -0.048),
      vec3(side * 0.042, -0.190, -0.038),
      vec3(side * 0.078, -0.225, -0.022),
      vec3(side * 0.096, -0.285, -0.008),
      vec3(side * 0.102, -0.380,  0.000),
      vec3(side * 0.100, -0.520,  0.006),
      vec3(side * 0.105, -0.680,  0.008),
      vec3(side * 0.108, -0.840,  0.010),
      vec3(side * 0.110, -0.980,  0.045),
    ], 0.008, artMat, 36, 8, true);

    // Common iliac & Femoral vein
    addVessel([
      vec3(side * 0.110, -0.980,  0.045),
      vec3(side * 0.108, -0.840,  0.010),
      vec3(side * 0.105, -0.680,  0.008),
      vec3(side * 0.100, -0.520,  0.006),
      vec3(side * 0.102, -0.380,  0.000),
      vec3(side * 0.096, -0.285, -0.008),
      vec3(side * 0.078, -0.225, -0.022),
      vec3(side * 0.042, -0.190, -0.038),
      vec3( 0.028, -0.165, -0.040),
    ], 0.009, venMat, 36, 8, false);
  }

  return group;
}
