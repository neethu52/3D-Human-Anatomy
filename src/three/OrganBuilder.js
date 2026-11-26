/**
 * organs.js — Procedural organ geometry builder (v2)
 *
 * CG concepts demonstrated:
 *  - 3D Transformations: position, rotation, scale on organ groups
 *  - Geometric modelling: combining parametric primitives
 *  - MeshPhysicalMaterial: clearcoat (wet look), PBR texturing
 *  - CatmullRomCurve3 + TubeGeometry (intestines)
 *  - Skeleton: TubeGeometry ribs extruded along curved paths
 *  - UV unwrapping is handled per-primitive by Three.js
 */

import * as THREE from 'three';

// ─── Low-level helpers ────────────────────────────────────────────────────────

function scaledSphere(radius, sx, sy, sz, wSeg = 28, hSeg = 20) {
  const geo = new THREE.SphereGeometry(radius, wSeg, hSeg);
  geo.applyMatrix4(new THREE.Matrix4().makeScale(sx, sy, sz));
  return geo;
}

/**
 * Add a mesh to a group with given material, position and rotation.
 * The material is cloned so each mesh has independent emissive control.
 */
function addMesh(group, geo, material, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material.clone());
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow    = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

// ─── Body silhouette (skin layer) ────────────────────────────────────────────

export function buildBodySilhouette() {
  const group     = new THREE.Group();
  group.name      = 'body-silhouette';
  const materials = [];

  const COLOR   = '#a8c0d8';
  const OPACITY = 0.13;

  function add(geo, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.MeshPhysicalMaterial({
      color:        new THREE.Color(COLOR),
      transparent:  true,
      opacity:      OPACITY,
      side:         THREE.DoubleSide,
      roughness:    0.4,
      metalness:    0.0,
      clearcoat:    0.3,
      clearcoatRoughness: 0.5,
    });
    materials.push(m);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = mesh.receiveShadow = false;
    group.add(mesh);
    return mesh;
  }

  add(new THREE.SphereGeometry(0.145, 24, 18),          0,      0.90,  0);
  add(new THREE.CylinderGeometry(0.055, 0.067, 0.11, 14), 0,    0.76,  0);
  add(new THREE.CapsuleGeometry(0.195, 0.38, 6, 14),    0,      0.44,  0);
  add(new THREE.CapsuleGeometry(0.175, 0.24, 6, 14),    0,      0.11,  0);
  add(scaledSphere(0.19, 1.15, 0.6, 0.98),              0,     -0.09,  0);
  add(new THREE.SphereGeometry(0.07, 14, 10),          -0.26,   0.57,  0);
  add(new THREE.SphereGeometry(0.07, 14, 10),           0.26,   0.57,  0);
  add(new THREE.CapsuleGeometry(0.057, 0.28, 4, 10),   -0.33,   0.33,  0, 0, 0,  0.22);
  add(new THREE.CapsuleGeometry(0.057, 0.28, 4, 10),    0.33,   0.33,  0, 0, 0, -0.22);
  add(new THREE.CapsuleGeometry(0.046, 0.26, 4, 10),   -0.40,   0.03,  0, 0, 0,  0.35);
  add(new THREE.CapsuleGeometry(0.046, 0.26, 4, 10),    0.40,   0.03,  0, 0, 0, -0.35);
  add(new THREE.CapsuleGeometry(0.078, 0.33, 4, 10),   -0.10,  -0.40,  0);
  add(new THREE.CapsuleGeometry(0.078, 0.33, 4, 10),    0.10,  -0.40,  0);
  add(new THREE.CapsuleGeometry(0.057, 0.31, 4, 10),   -0.11,  -0.79,  0.01);
  add(new THREE.CapsuleGeometry(0.057, 0.31, 4, 10),    0.11,  -0.79,  0.01);
  add(new THREE.CapsuleGeometry(0.040, 0.10, 4, 8),    -0.10,  -0.99,  0.04, 0, 0, Math.PI / 2);
  add(new THREE.CapsuleGeometry(0.040, 0.10, 4, 8),     0.10,  -0.99,  0.04, 0, 0, Math.PI / 2);

  return { group, materials };
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

/**
 * Procedural skeleton: skull, spine, 10-rib cage per side, pelvis.
 * Uses bone-white MeshStandardMaterial.
 */
export function buildSkeleton() {
  const group = new THREE.Group();
  group.name  = 'skeleton';

  const boneMat = () => new THREE.MeshStandardMaterial({
    color:     '#E8E0CC',
    roughness: 0.65,
    metalness: 0.0,
    emissive:  new THREE.Color(0x111008),
    emissiveIntensity: 0.05,
  });

  const addBone = (geo, px, py, pz, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, boneMat());
    m.position.set(px, py, pz);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  };

  // ── Skull ──
  addBone(scaledSphere(0.138, 1.0, 1.1, 0.95, 20, 16), 0, 0.90, 0);
  // Mandible (lower jaw)
  addBone(scaledSphere(0.055, 1.0, 0.45, 0.8, 12, 8),  0, 0.73, 0.04);

  // ── Spine (C1-L5 as stacked discs) ──
  const spineY   = [0.72, 0.65, 0.57, 0.49, 0.41, 0.33, 0.25, 0.17, 0.09, 0.03, -0.05, -0.12, -0.18];
  const spineR   = [0.025, 0.027, 0.028, 0.029, 0.030, 0.031, 0.032, 0.033, 0.033, 0.034, 0.035, 0.036, 0.034];
  for (let i = 0; i < spineY.length; i++) {
    const r = spineR[i];
    addBone(new THREE.CylinderGeometry(r, r, 0.028, 10), 0, spineY[i], -0.05 - i * 0.002);
  }
  // Sacrum (flatter, wider)
  addBone(scaledSphere(0.055, 1.6, 0.6, 0.8, 12, 8), 0, -0.27, -0.03);

  // ── Rib cage (10 ribs per side, curved TubeGeometry) ──
  const ribLevels = [
    { y: 0.60, rOuter: 0.145, zTip:  0.11 },  // R1
    { y: 0.54, rOuter: 0.165, zTip:  0.12 },  // R2
    { y: 0.48, rOuter: 0.182, zTip:  0.13 },  // R3
    { y: 0.42, rOuter: 0.192, zTip:  0.14 },  // R4
    { y: 0.36, rOuter: 0.198, zTip:  0.14 },  // R5
    { y: 0.30, rOuter: 0.200, zTip:  0.14 },  // R6
    { y: 0.24, rOuter: 0.198, zTip:  0.13 },  // R7
    { y: 0.18, rOuter: 0.192, zTip:  0.11 },  // R8
    { y: 0.12, rOuter: 0.182, zTip:  0.08 },  // R9
    { y: 0.07, rOuter: 0.168, zTip:  0.04 },  // R10
  ];

  for (const { y, rOuter, zTip } of ribLevels) {
    for (const side of [-1, 1]) {
      // Rib curves from spine posteriorly → around laterally → to sternum anteriorly
      const ribPts = [
        new THREE.Vector3(side * 0.025, y, -0.06),    // origin at spine
        new THREE.Vector3(side * 0.08,  y,  -0.09),
        new THREE.Vector3(side * rOuter, y, -0.02),   // lateral peak
        new THREE.Vector3(side * rOuter, y,  0.05),
        new THREE.Vector3(side * 0.09,  y,  zTip),   // near sternum
        new THREE.Vector3(side * 0.025, y,  zTip),    // sternum
      ];
      const curve   = new THREE.CatmullRomCurve3(ribPts);
      const ribGeo  = new THREE.TubeGeometry(curve, 24, 0.009, 6, false);
      const ribMesh = new THREE.Mesh(ribGeo, boneMat());
      ribMesh.castShadow = ribMesh.receiveShadow = true;
      group.add(ribMesh);
    }
  }

  // ── Sternum ──
  addBone(new THREE.CapsuleGeometry(0.014, 0.28, 4, 8), 0, 0.40, 0.11, 0, 0, 0);

  // ── Clavicles ──
  for (const side of [-1, 1]) {
    const cPts = [
      new THREE.Vector3(side * 0.02,  0.60,  0.06),
      new THREE.Vector3(side * 0.14,  0.60,  0.05),
      new THREE.Vector3(side * 0.22,  0.59,  0.02),
    ];
    const c     = new THREE.CatmullRomCurve3(cPts);
    const geo   = new THREE.TubeGeometry(c, 12, 0.010, 6, false);
    const mesh  = new THREE.Mesh(geo, boneMat());
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }

  // ── Pelvis (simplified half-torus + iliac wings) ──
  addBone(new THREE.TorusGeometry(0.14, 0.022, 8, 24, Math.PI), 0, -0.18, 0, Math.PI / 2, 0, 0);
  for (const side of [-1, 1]) {
    addBone(scaledSphere(0.090, 1.0, 0.5, 0.75, 12, 8), side * 0.14, -0.16, 0);
  }

  return group;
}

// ─── Organ factory (async — uses MaterialFactory) ────────────────────────────

/**
 * Build all organ meshes from the JSON data array.
 * @param {object[]} organDataList     Parsed organs.json
 * @param {import('./materials.js').MaterialFactory} materialFactory
 * @returns {Promise<Record<string,{group:THREE.Group, materials:THREE.Material[]}>>}
 */
export async function buildAllOrgans(organDataList, materialFactory) {
  const result = {};
  for (const organ of organDataList) {
    const mat             = await materialFactory.createOrganMaterial(organ.id, organ.color);
    const { group }       = buildSingleOrgan(organ, mat);
    group.name            = organ.id;
    group.position.set(...organ.position);

    // Collect cloned materials for highlight control
    const materials = [];
    group.traverse(child => {
      if (child.isMesh) {
        child.userData.isOrgan = true;
        child.userData.organId = organ.id;
        child.castShadow    = true;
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
    default:                group = buildDefault(baseMat);              break;
  }
  return { group };
}

// ─── Individual organ builders ────────────────────────────────────────────────

function buildHeart(mat) {
  const g = new THREE.Group();
  addMesh(g, scaledSphere(0.100, 1.00, 1.12, 0.88), mat);
  addMesh(g, scaledSphere(0.062, 1.00, 0.80, 0.88), mat, [0.062, 0.062, 0.015]);
  addMesh(g, scaledSphere(0.055, 0.92, 0.76, 0.84), mat, [-0.050, 0.065, -0.010]);

  // Aortic arch
  addMesh(g, new THREE.TorusGeometry(0.038, 0.013, 8, 20, Math.PI * 0.72),
    mat, [0.010, 0.100, 0.015], [Math.PI / 2, 0, 0.30]);
  // Pulmonary trunk
  addMesh(g, new THREE.CylinderGeometry(0.011, 0.014, 0.055, 8),
    mat, [-0.022, 0.118, 0.012], [0, 0, 0.32]);
  // Superior vena cava
  addMesh(g, new THREE.CylinderGeometry(0.009, 0.011, 0.045, 8),
    mat, [0.058, 0.120, 0.005], [0, 0, -0.15]);

  g.rotation.set(-0.08, 0.05, 0.18);
  return g;
}

function buildBrain(mat) {
  const g = new THREE.Group();
  addMesh(g, scaledSphere(0.130, 1.02, 0.96, 0.92, 32, 24), mat, [0.014, 0, 0]);
  addMesh(g, scaledSphere(0.127, 0.99, 0.95, 0.90, 30, 22), mat, [-0.014, 0, 0]);
  addMesh(g, scaledSphere(0.072, 0.90, 0.72, 0.85),          mat, [0, 0.012, 0.090]);
  addMesh(g, scaledSphere(0.062, 0.86, 0.68, 0.82),          mat, [0, -0.018, -0.090]);
  addMesh(g, scaledSphere(0.072, 1.30, 0.60, 0.92),          mat, [0, -0.095, -0.082]);
  addMesh(g, new THREE.CylinderGeometry(0.021, 0.028, 0.088, 12),
    mat, [0, -0.138, -0.030], [0.30, 0, 0]);
  return g;
}

function buildLung(mat, side) {
  const g = new THREE.Group();
  const isRight = side === 'right';
  const sx = isRight ? 1.0 : 0.88;

  if (isRight) {
    addMesh(g, scaledSphere(0.078, sx * 0.90, 1.05, 0.72), mat, [0, 0.100, 0]);
    addMesh(g, scaledSphere(0.068, sx * 0.92, 0.72, 0.70), mat, [0.018, -0.018, 0.010]);
    addMesh(g, scaledSphere(0.090, sx * 0.95, 1.00, 0.76), mat, [0, -0.118, -0.018]);
  } else {
    addMesh(g, scaledSphere(0.072, sx * 0.90, 1.05, 0.70), mat, [0, 0.090, 0]);
    addMesh(g, scaledSphere(0.082, sx * 0.92, 0.98, 0.74), mat, [0, -0.102, -0.018]);
  }
  const bDir = isRight ? -1 : 1;
  addMesh(g, new THREE.CylinderGeometry(0.014, 0.017, 0.072, 8),
    mat, [bDir * 0.040, 0.038, 0.020], [0, 0, bDir * 0.38]);
  g.rotation.y = isRight ? -0.08 : 0.08;
  return g;
}

function buildLiver(mat) {
  const g = new THREE.Group();
  addMesh(g, scaledSphere(0.140, 1.12, 0.48, 0.80), mat, [0.040, 0, 0]);
  addMesh(g, scaledSphere(0.075, 0.82, 0.42, 0.65), mat, [-0.105, 0.010, 0.010]);
  addMesh(g, scaledSphere(0.040, 0.70, 0.38, 0.55), mat, [0.020, -0.012, -0.055]);

  // Gallbladder (pear-shaped — slightly different material tint via clone)
  const gbMat = mat.clone();
  gbMat.color.set('#4a7c2a');
  addMesh(g, scaledSphere(0.028, 0.70, 1.10, 0.65), gbMat, [0.070, -0.038, 0.030]);

  g.rotation.set(-0.08, 0, 0.06);
  return g;
}

function buildKidney(mat, side) {
  const g   = new THREE.Group();
  const mir = side === 'left' ? -1 : 1;

  addMesh(g, scaledSphere(0.062, 0.72, 1.00, 0.56), mat);
  addMesh(g, scaledSphere(0.055, 0.70, 0.98, 0.52), mat);
  // Hilum indent (darker tinted clone)
  const hilumMat = mat.clone();
  hilumMat.color.multiply(new THREE.Color(0.6, 0.5, 0.5));
  addMesh(g, scaledSphere(0.028, 0.38, 0.55, 0.36), hilumMat, [mir * 0.044, 0, 0]);
  // Ureter stub
  addMesh(g, new THREE.CylinderGeometry(0.007, 0.007, 0.075, 6),
    mat, [mir * 0.040, -0.065, 0], [0, 0, mir * 0.28]);

  g.rotation.y = mir * 0.18;
  return g;
}

function buildStomach(mat) {
  const g = new THREE.Group();
  addMesh(g, scaledSphere(0.072, 0.90, 0.95, 0.80), mat, [-0.022, 0.058, 0]);
  addMesh(g, scaledSphere(0.068, 0.88, 1.00, 0.76), mat, [-0.012, -0.020, 0.012]);
  addMesh(g, scaledSphere(0.048, 0.80, 0.78, 0.68), mat, [0.058, -0.055, 0.010]);
  addMesh(g, new THREE.TorusGeometry(0.025, 0.012, 8, 16),
    mat, [0.095, -0.065, 0.010], [Math.PI / 2, 0, 0]);
  g.rotation.set(0.05, 0, -0.14);
  return g;
}

function buildSmallIntestine(mat) {
  const g   = new THREE.Group();
  const pts = [];
  const turns = 3.5;
  for (let i = 0; i <= 320; i++) {
    const t      = (i / 320) * turns * Math.PI * 2;
    const radius = 0.135 - (i / 320) * 0.028;
    pts.push(new THREE.Vector3(Math.cos(t) * radius, ((i / 320) - 0.5) * 0.28, Math.sin(t) * radius));
  }
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.013, 7, false),
    mat.clone());
  tube.castShadow = tube.receiveShadow = true;
  g.add(tube);

  // Duodenum (C-loop)
  const duoPts = [];
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 1.1;
    duoPts.push(new THREE.Vector3(0.09 + Math.cos(t) * 0.06, 0.14 - Math.sin(t) * 0.06, 0.01));
  }
  const duoMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(duoPts), 60, 0.015, 7, false),
    mat.clone());
  duoMesh.castShadow = duoMesh.receiveShadow = true;
  g.add(duoMesh);

  return g;
}

/**
 * Large intestine — ascending, transverse, descending, sigmoid colon frame
 * built as a single TubeGeometry along a rectangular path with haustra bumps.
 */
function buildLargeIntestine(mat) {
  const g = new THREE.Group();

  // Define the colon path (ascending → transverse → descending → sigmoid → rectum)
  const colonPts = [
    // Start: cecum (lower right)
    new THREE.Vector3( 0.145, -0.19,  0.00),
    // Ascending colon (right side going up)
    new THREE.Vector3( 0.145, -0.10,  0.00),
    new THREE.Vector3( 0.148, -0.00,  0.00),
    new THREE.Vector3( 0.145,  0.08,  0.00),
    // Hepatic flexure (top right)
    new THREE.Vector3( 0.140,  0.12, -0.01),
    new THREE.Vector3( 0.110,  0.13,  0.01),
    // Transverse colon (top, right to left)
    new THREE.Vector3( 0.050,  0.12,  0.02),
    new THREE.Vector3(-0.010,  0.11,  0.025),
    new THREE.Vector3(-0.070,  0.12,  0.02),
    // Splenic flexure (top left, slightly higher)
    new THREE.Vector3(-0.110,  0.14,  0.01),
    new THREE.Vector3(-0.145,  0.13, -0.01),
    // Descending colon (left side going down)
    new THREE.Vector3(-0.145,  0.07,  0.00),
    new THREE.Vector3(-0.148, -0.02,  0.00),
    new THREE.Vector3(-0.145, -0.11,  0.00),
    // Sigmoid colon (S-curve lower left)
    new THREE.Vector3(-0.130, -0.17,  0.01),
    new THREE.Vector3(-0.070, -0.21,  0.02),
    new THREE.Vector3( 0.000, -0.22,  0.01),
    // Rectum (centre, going down)
    new THREE.Vector3( 0.010, -0.26,  0.00),
    new THREE.Vector3( 0.005, -0.31, -0.02),
  ];

  const curve = new THREE.CatmullRomCurve3(colonPts, false, 'catmullrom', 0.4);

  // Main colon tube — slightly larger radius than small intestine
  const tubeMat = mat.clone();
  const colMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 180, 0.020, 8, false),
    tubeMat);
  colMesh.castShadow = colMesh.receiveShadow = true;
  g.add(colMesh);

  // Haustra: small bumps along the tube via small torus/sphere primitives
  const haustraMat = mat.clone();
  haustraMat.color.multiply(new THREE.Color(0.85, 0.80, 0.78));
  const haustraPoints = curve.getPoints(32);
  haustraPoints.forEach((pt, i) => {
    if (i % 4 !== 0) return;
    const bump = new THREE.Mesh(
      new THREE.SphereGeometry(0.023, 6, 5),
      haustraMat.clone());
    bump.position.copy(pt);
    bump.castShadow = false;
    g.add(bump);
  });

  // Appendix stub (from cecum)
  const appPts = [
    new THREE.Vector3( 0.145, -0.19,  0.00),
    new THREE.Vector3( 0.158, -0.230, 0.01),
    new THREE.Vector3( 0.150, -0.265, 0.01),
  ];
  const appMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(appPts), 20, 0.008, 6, false),
    mat.clone());
  appMesh.castShadow = false;
  g.add(appMesh);

  return g;
}

function buildDefault(mat) {
  const g = new THREE.Group();
  addMesh(g, new THREE.SphereGeometry(0.08, 20, 16), mat);
  return g;
}
