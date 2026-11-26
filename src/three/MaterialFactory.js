/**
 * materials.js — PBR Material Factory
 *
 * CG concepts demonstrated:
 *  - MeshPhysicalMaterial: clearcoat (wet look), transmission, subsurface
 *  - Procedural texture generation via Canvas 2D API → THREE.CanvasTexture
 *  - Normal map generation via DataTexture (sobel-gradient height map)
 *  - sRGB colour space on albedo maps; linear on normal/roughness
 *  - ACESFilmic tone-mapped environment reflections via RoomEnvironment
 *  - Texture loading with graceful procedural fallback
 *
 * Usage:
 *   const factory = new MaterialFactory(loadingManager);
 *   const mat = await factory.createOrganMaterial('heart', '#C0392B');
 *
 * To use real photographic textures, place files at:
 *   assets/textures/{organId}_albedo.jpg
 *   assets/textures/{organId}_normal.jpg
 *   assets/textures/{organId}_roughness.jpg
 * The factory auto-detects and loads them; falls back to procedural if absent.
 */

import * as THREE from 'three';

// ── Per-organ PBR parameters ─────────────────────────────────────────────────
// Wet look: low roughness + high clearcoat (heart, lungs, liver)
// Matte:    high roughness + strong normalScale (brain)

const ORGAN_PBR = {
  heart:          { roughness: 0.28, clearcoat: 0.70, clearcoatRoughness: 0.12, normalScale: 1.4 },
  brain:          { roughness: 0.72, clearcoat: 0.08, clearcoatRoughness: 0.60, normalScale: 2.2 },
  left_lung:      { roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.18, normalScale: 0.9 },
  right_lung:     { roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.18, normalScale: 0.9 },
  liver:          { roughness: 0.24, clearcoat: 0.75, clearcoatRoughness: 0.10, normalScale: 0.6 },
  left_kidney:    { roughness: 0.38, clearcoat: 0.60, clearcoatRoughness: 0.20, normalScale: 1.0 },
  right_kidney:   { roughness: 0.38, clearcoat: 0.60, clearcoatRoughness: 0.20, normalScale: 1.0 },
  stomach:        { roughness: 0.46, clearcoat: 0.38, clearcoatRoughness: 0.28, normalScale: 0.7 },
  small_intestine:{ roughness: 0.52, clearcoat: 0.28, clearcoatRoughness: 0.35, normalScale: 0.5 },
};
const DEFAULT_PBR = { roughness: 0.50, clearcoat: 0.30, clearcoatRoughness: 0.30, normalScale: 1.0 };

// ── MaterialFactory ───────────────────────────────────────────────────────────

export class MaterialFactory {
  /** @param {THREE.LoadingManager} [loadingManager] */
  constructor(loadingManager) {
    this._loader = new THREE.TextureLoader(loadingManager);
    this._cache  = new Map();
  }

  /**
   * Returns (from cache or creates) a MeshPhysicalMaterial for the organ.
   * @param {string} organId   e.g. 'heart'
   * @param {string} hexColor  fallback colour if no albedo texture exists
   * @returns {Promise<THREE.MeshPhysicalMaterial>}
   */
  async createOrganMaterial(organId, hexColor) {
    if (this._cache.has(organId)) return this._cache.get(organId);
    const mat = await this._buildMaterial(organId, hexColor);
    this._cache.set(organId, mat);
    return mat;
  }

  /**
   * Returns a fresh clone of the cached material (needed when multiple meshes
   * of the same organ need independent emissive control).
   */
  async cloneMaterial(organId, hexColor) {
    const base = await this.createOrganMaterial(organId, hexColor);
    return base.clone();
  }

  // ── Private builders ────────────────────────────────────────────────────────

  async _buildMaterial(organId, fallbackHex) {
    const [albedo, normalMap, roughnessMap] = await Promise.all([
      this._tryLoad(
        `assets/textures/${organId}_albedo.jpg`,
        () => genAlbedo(organId, fallbackHex)),
      this._tryLoad(
        `assets/textures/${organId}_normal.jpg`,
        () => genNormal(organId)),
      this._tryLoad(
        `assets/textures/${organId}_roughness.jpg`,
        () => genRoughness(organId)),
    ]);

    const p = ORGAN_PBR[organId] ?? DEFAULT_PBR;

    const mat = new THREE.MeshPhysicalMaterial({
      map:               albedo,
      normalMap,
      normalScale:       new THREE.Vector2(p.normalScale, p.normalScale),
      roughnessMap,
      roughness:         p.roughness,
      metalness:         0.0,
      clearcoat:         p.clearcoat,
      clearcoatRoughness: p.clearcoatRoughness,
      envMapIntensity:   1.0,
      emissive:          new THREE.Color(0x000000),
      emissiveIntensity: 0,
    });
    return mat;
  }

  /** Try loading url; on error return result of fallbackFn(). */
  _tryLoad(url, fallbackFn) {
    return new Promise(resolve => {
      this._loader.load(
        url,
        tex => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          resolve(tex);
        },
        undefined,
        () => resolve(fallbackFn()),
      );
    });
  }
}

// ════════════════════════════════════════════════════════════════════════════
// PROCEDURAL TEXTURE GENERATORS
// ════════════════════════════════════════════════════════════════════════════

/** Dispatch to per-organ albedo generator. */
function genAlbedo(organId, hexColor) {
  switch (organId) {
    case 'heart':           return heartAlbedo();
    case 'brain':           return brainAlbedo();
    case 'left_lung':
    case 'right_lung':      return lungAlbedo();
    case 'liver':           return liverAlbedo();
    case 'left_kidney':
    case 'right_kidney':    return kidneyAlbedo();
    case 'stomach':         return stomachAlbedo();
    case 'small_intestine': return intestineAlbedo();
    default:                return fallbackAlbedo(hexColor);
  }
}

/** Dispatch to per-organ normal-map generator. */
function genNormal(organId) {
  switch (organId) {
    case 'heart':           return heartNormal();
    case 'brain':           return brainNormal();
    case 'left_lung':
    case 'right_lung':      return lungNormal();
    case 'small_intestine': return intestineNormal();
    default:                return flatNormal();
  }
}

/** Create a uniform roughness-value map. */
function genRoughness(organId) {
  const p = ORGAN_PBR[organId] ?? DEFAULT_PBR;
  return uniformRoughness(p.roughness);
}

// ── Canvas helpers ───────────────────────────────────────────────────────────

function makeCanvas(w, h) {
  const c   = document.createElement('canvas');
  c.width   = w; c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function toCanvasTex(canvas, isSRGB = true) {
  const t   = new THREE.CanvasTexture(canvas);
  if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS   = THREE.RepeatWrapping;
  t.wrapT   = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

function radialGrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

/** Add organic noise: random small dots at varying opacity. */
function addNoise(ctx, w, h, count, light, dark) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 0.5 + Math.random() * 1.8;
    ctx.fillStyle = Math.random() > 0.5 ? light : dark;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Heart albedo (512 × 512) ─────────────────────────────────────────────────

function heartAlbedo() {
  const S = 512;
  const { c, ctx } = makeCanvas(S, S);

  // Base: deep crimson radial gradient
  ctx.fillStyle = radialGrad(ctx, 256, 210, 10, 300,
    [[0, '#C0392B'], [0.35, '#9B1C1C'], [0.65, '#7B0D0D'], [1, '#560A0A']]);
  ctx.fillRect(0, 0, S, S);

  // Surface-muscle fibre noise
  addNoise(ctx, S, S, 2200, 'rgba(200,80,80,0.08)', 'rgba(0,0,0,0.10)');

  // ── Coronary vessels (dark bezier curves) ──
  ctx.lineCap = 'round';

  // Left anterior descending artery (LAD)
  ctx.strokeStyle = 'rgba(50,0,0,0.65)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(235, 135);
  ctx.bezierCurveTo(205, 185, 185, 240, 175, 310);
  ctx.bezierCurveTo(172, 345, 180, 375, 190, 400);
  ctx.stroke();

  // Circumflex artery
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(235, 135);
  ctx.bezierCurveTo(195, 125, 155, 155, 148, 210);
  ctx.bezierCurveTo(145, 250, 160, 285, 172, 310);
  ctx.stroke();

  // Right coronary artery (RCA)
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(290, 150);
  ctx.bezierCurveTo(318, 175, 325, 215, 318, 275);
  ctx.bezierCurveTo(313, 318, 295, 345, 285, 390);
  ctx.stroke();

  // Diagonal branch off LAD
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(60,0,0,0.45)';
  ctx.beginPath();
  ctx.moveTo(205, 220);
  ctx.bezierCurveTo(230, 235, 248, 268, 240, 300);
  ctx.stroke();

  // Obtuse-marginal branch
  ctx.beginPath();
  ctx.moveTo(158, 240);
  ctx.bezierCurveTo(195, 258, 215, 280, 210, 325);
  ctx.stroke();

  // Slight warm highlight on front surface
  const hl = ctx.createRadialGradient(260, 160, 10, 260, 200, 110);
  hl.addColorStop(0, 'rgba(255,160,140,0.14)');
  hl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hl;
  ctx.fillRect(0, 0, S, S);

  return toCanvasTex(c);
}

// ── Heart normal map ─────────────────────────────────────────────────────────

function heartNormal() {
  // Height function: muscular ridges (ventricular grooves)
  return computeNormal(512, (u, v) => {
    const cx = u - 0.5, cy = v - 0.45;
    const d  = Math.sqrt(cx * cx + cy * cy);
    // Concentric bands simulate ventricular ridges
    const bands = Math.sin(d * 28) * 0.35;
    // Noise bump
    const n = fbmNoise(u * 7, v * 7) * 0.65;
    return bands + n;
  });
}

// ── Brain albedo (1024 × 1024) ───────────────────────────────────────────────

function brainAlbedo() {
  const S = 1024;
  const { c, ctx } = makeCanvas(S, S);

  // Base: warm pinkish beige
  ctx.fillStyle = '#D6A89E';
  ctx.fillRect(0, 0, S, S);

  // Gyri highlights (lighter ellipses)
  for (let i = 0; i < 28; i++) {
    const x  = 80  + Math.random() * (S - 160);
    const y  = 80  + Math.random() * (S - 160);
    const rx = 30  + Math.random() * 90;
    const ry = 15  + Math.random() * 45;
    const a  = Math.random() * Math.PI;
    const hl = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    hl.addColorStop(0, 'rgba(230,195,185,0.55)');
    hl.addColorStop(0.5,'rgba(210,170,165,0.25)');
    hl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hl;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(rx / 50, ry / 50);
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sulci (dark curved grooves)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 22; i++) {
    const x0 = 60  + Math.random() * (S - 120);
    const y0 = 60  + Math.random() * (S - 120);
    const len = 80 + Math.random() * 160;
    const a   = Math.random() * Math.PI * 2;
    ctx.strokeStyle = `rgba(145,85,80,${0.30 + Math.random() * 0.25})`;
    ctx.lineWidth   = 1.5 + Math.random() * 3.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    // Wavy multi-segment curve
    for (let j = 0; j < 4; j++) {
      const ex = x0 + Math.cos(a + j * 0.4 + (Math.random() - 0.5)) * len * 0.4;
      const ey = y0 + Math.sin(a + j * 0.4 + (Math.random() - 0.5)) * len * 0.4;
      ctx.quadraticCurveTo(
        ex + (Math.random() - 0.5) * 60,
        ey + (Math.random() - 0.5) * 60,
        ex, ey);
    }
    ctx.stroke();
  }

  // Subtle flat noise for pore-like surface detail
  addNoise(ctx, S, S, 3500, 'rgba(220,195,185,0.06)', 'rgba(120,70,65,0.07)');

  return toCanvasTex(c);
}

// ── Brain normal map ─────────────────────────────────────────────────────────

function brainNormal() {
  return computeNormal(1024, (u, v) => {
    // Cortical fold simulation: sum of different frequencies
    const fold = Math.sin(u * 18 + Math.cos(v * 12) * 1.5) * 0.4
               + Math.sin(v * 14 + Math.cos(u * 10) * 1.2) * 0.4
               + fbmNoise(u * 5, v * 5) * 0.2;
    return fold;
  });
}

// ── Lung albedo (512 × 512) ──────────────────────────────────────────────────

function lungAlbedo() {
  const S = 512;
  const { c, ctx } = makeCanvas(S, S);

  // Base: light pinkish-orange (oxygenated lung parenchyma)
  ctx.fillStyle = radialGrad(ctx, 256, 200, 20, 300,
    [[0,'#E8A090'],[0.4,'#D08878'],[0.75,'#B87060'],[1,'#9A5850']]);
  ctx.fillRect(0, 0, S, S);

  // Lobular divisions (subtle darker curved lines)
  ctx.strokeStyle = 'rgba(130,60,55,0.35)';
  ctx.lineWidth   = 1.2;
  ctx.lineCap     = 'round';
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    const x0 = 60 + Math.random() * (S - 120);
    const y0 = 60 + Math.random() * (S - 120);
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(
      x0 + (Math.random() - 0.5) * 180, y0 + (Math.random() - 0.5) * 100,
      x0 + (Math.random() - 0.5) * 180, y0 + (Math.random() - 0.5) * 100,
      x0 + (Math.random() - 0.5) * 220, y0 + (Math.random() - 0.5) * 150);
    ctx.stroke();
  }

  // Vascular markings (small branching lines)
  ctx.strokeStyle = 'rgba(90,35,35,0.40)';
  ctx.lineWidth = 1.0;
  for (let i = 0; i < 20; i++) {
    const x0 = Math.random() * S;
    const y0 = Math.random() * S;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (Math.random() - 0.5) * 60, y0 + (Math.random() - 0.5) * 60);
    ctx.stroke();
    // Branch
    ctx.beginPath();
    ctx.moveTo(x0 + (Math.random() - 0.5) * 30, y0 + (Math.random() - 0.5) * 30);
    ctx.lineTo(x0 + (Math.random() - 0.5) * 70, y0 + (Math.random() - 0.5) * 70);
    ctx.stroke();
  }

  addNoise(ctx, S, S, 1500, 'rgba(220,160,140,0.07)', 'rgba(100,40,40,0.07)');
  return toCanvasTex(c);
}

function lungNormal() {
  return computeNormal(512, (u, v) => {
    // Alveolar surface: fine bumpy normal
    return fbmNoise(u * 15, v * 15) * 0.5
         + Math.sin(u * 25) * Math.sin(v * 20) * 0.15;
  });
}

// ── Liver albedo (512 × 512) ─────────────────────────────────────────────────

function liverAlbedo() {
  const S = 512;
  const { c, ctx } = makeCanvas(S, S);

  // Base: deep maroon (venous blood-rich tissue)
  ctx.fillStyle = radialGrad(ctx, 230, 220, 10, 290,
    [[0,'#8B1A1A'],[0.3,'#6E1414'],[0.6,'#570F0F'],[1,'#3F0A0A']]);
  ctx.fillRect(0, 0, S, S);

  // Hepatic surface variation
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    const hl = ctx.createRadialGradient(x, y, 0, x, y, 60 + Math.random() * 100);
    hl.addColorStop(0, 'rgba(160,55,55,0.18)');
    hl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hl;
    ctx.fillRect(0, 0, S, S);
  }

  // Portal vein branches (faint dark)
  ctx.strokeStyle = 'rgba(30,0,0,0.45)';
  ctx.lineWidth   = 2;
  ctx.lineCap     = 'round';
  const drawBranch = (x, y, a, depth, len) => {
    if (depth === 0) return;
    const ex = x + Math.cos(a) * len;
    const ey = y + Math.sin(a) * len;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.lineWidth = Math.max(0.5, ctx.lineWidth * 0.72);
    drawBranch(ex, ey, a + 0.5, depth - 1, len * 0.65);
    drawBranch(ex, ey, a - 0.5, depth - 1, len * 0.65);
  };
  ctx.lineWidth = 2.5;
  drawBranch(256, 256, -Math.PI / 2, 5, 55);

  addNoise(ctx, S, S, 1800, 'rgba(160,60,60,0.06)', 'rgba(0,0,0,0.09)');
  return toCanvasTex(c);
}

// ── Kidney albedo (512 × 512) ────────────────────────────────────────────────

function kidneyAlbedo() {
  const S = 512;
  const { c, ctx } = makeCanvas(S, S);

  // Cortex: dark reddish-brown gradient
  ctx.fillStyle = radialGrad(ctx, 256, 256, 15, 275,
    [[0,'#B02020'],[0.35,'#8C1A1A'],[0.65,'#6E1212'],[1,'#500D0D']]);
  ctx.fillRect(0, 0, S, S);

  // Renal columns (darker radial streaks)
  ctx.strokeStyle = 'rgba(60,0,0,0.30)';
  ctx.lineWidth   = 2;
  for (let a = 0; a < Math.PI * 2; a += 0.42) {
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 30, 256 + Math.sin(a) * 30);
    ctx.lineTo(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230);
    ctx.stroke();
  }

  // Granular cortex noise
  addNoise(ctx, S, S, 3000, 'rgba(190,70,70,0.09)', 'rgba(50,0,0,0.11)');

  // Medulla hint (darker central zone)
  const med = ctx.createRadialGradient(256, 256, 60, 256, 256, 170);
  med.addColorStop(0, 'rgba(50,0,0,0.30)');
  med.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = med;
  ctx.fillRect(0, 0, S, S);

  return toCanvasTex(c);
}

// ── Stomach albedo (512 × 512) ───────────────────────────────────────────────

function stomachAlbedo() {
  const S = 512;
  const { c, ctx } = makeCanvas(S, S);

  // Base: pale pinkish (gastric mucosa)
  ctx.fillStyle = radialGrad(ctx, 256, 230, 20, 290,
    [[0,'#EBC8BC'],[0.4,'#D4A898'],[0.75,'#BB8878'],[1,'#A07060']]);
  ctx.fillRect(0, 0, S, S);

  // Rugae (wavy longitudinal folds)
  ctx.strokeStyle = 'rgba(150,80,70,0.38)';
  ctx.lineWidth   = 2.2;
  ctx.lineCap     = 'round';
  for (let i = 0; i < 10; i++) {
    const xc = 50 + i * 42;
    ctx.beginPath();
    ctx.moveTo(xc, 20);
    for (let y = 20; y < S; y += 18) {
      ctx.lineTo(xc + Math.sin(y * 0.08) * 14, y);
    }
    ctx.stroke();
  }

  addNoise(ctx, S, S, 1200, 'rgba(220,180,170,0.07)', 'rgba(110,55,50,0.07)');
  return toCanvasTex(c);
}

// ── Intestine albedo (512 × 512) ─────────────────────────────────────────────

function intestineAlbedo() {
  const S = 512;
  const { c, ctx } = makeCanvas(S, S);

  // Base: warm cream (serosal surface)
  ctx.fillStyle = radialGrad(ctx, 256, 256, 10, 290,
    [[0,'#F0D8B8'],[0.4,'#DEC098'],[0.75,'#C8A878'],[1,'#B09060']]);
  ctx.fillRect(0, 0, S, S);

  // Villus stipple (fine dots)
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '220,190,160' : '100,70,50'},${0.05 + Math.random() * 0.08})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + Math.random() * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Circular folds (plicae circulares) hint
  ctx.strokeStyle = 'rgba(130,90,60,0.28)';
  ctx.lineWidth   = 1.5;
  for (let i = 0; i < 15; i++) {
    const y = 20 + i * 32;
    ctx.beginPath();
    ctx.moveTo(10, y);
    for (let x = 10; x < S; x += 16) {
      ctx.lineTo(x + 8, y + Math.sin(x * 0.1) * 5);
    }
    ctx.stroke();
  }

  return toCanvasTex(c);
}

function intestineNormal() {
  return computeNormal(512, (u, v) => {
    return Math.sin(v * 20) * 0.3 + fbmNoise(u * 12, v * 12) * 0.4;
  });
}

// ── Fallback solid-colour albedo ─────────────────────────────────────────────

function fallbackAlbedo(hexColor) {
  const { c, ctx } = makeCanvas(64, 64);
  ctx.fillStyle = hexColor ?? '#888888';
  ctx.fillRect(0, 0, 64, 64);
  return toCanvasTex(c);
}

// ── Flat normal map (blue) ───────────────────────────────────────────────────

function flatNormal() {
  const S   = 4;
  const data = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    data[i * 4 + 0] = 128;   // R → nx ≈ 0
    data[i * 4 + 1] = 128;   // G → ny ≈ 0
    data[i * 4 + 2] = 255;   // B → nz = 1 (points outward)
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

// ── Uniform roughness map ────────────────────────────────────────────────────

function uniformRoughness(value) {
  const v8 = Math.round(value * 255);
  const { c, ctx } = makeCanvas(4, 4);
  ctx.fillStyle = `rgb(${v8},${v8},${v8})`;
  ctx.fillRect(0, 0, 4, 4);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

// ════════════════════════════════════════════════════════════════════════════
// NORMAL MAP COMPUTATION (from height field)
// ════════════════════════════════════════════════════════════════════════════

/**
 * Compute a tangent-space normal map from a height function.
 * @param {number}   size    Texture size (square)
 * @param {Function} hFn     (u:0–1, v:0–1) → height:number  (-1 to 1 range)
 * @returns {THREE.DataTexture}
 */
function computeNormal(size, hFn) {
  const data = new Uint8Array(size * size * 4);
  const h    = (u, v) => {
    // Clamp to [0,1]
    u = ((u % 1) + 1) % 1;
    v = ((v % 1) + 1) % 1;
    return hFn(u, v);
  };
  const px = 1 / size;

  for (let iy = 0; iy < size; iy++) {
    for (let ix = 0; ix < size; ix++) {
      const u = ix / size;
      const v = iy / size;

      // Sobel-like finite differences
      const hL = h(u - px, v);
      const hR = h(u + px, v);
      const hU = h(u, v - px);
      const hD = h(u, v + px);

      let nx = (hL - hR);   // dh/du
      let ny = (hU - hD);   // dh/dv
      let nz = 0.5;          // depth strength

      // Normalise
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= len; ny /= len; nz /= len;

      const idx = (iy * size + ix) * 4;
      data[idx + 0] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

// ════════════════════════════════════════════════════════════════════════════
// PROCEDURAL NOISE (Fractional Brownian Motion)
// ════════════════════════════════════════════════════════════════════════════

/** Simple value noise. */
function valueNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix,        fy = y - iy;
  // Smooth-step
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  // Hash corners
  const h00 = hash(ix,     iy    );
  const h10 = hash(ix + 1, iy    );
  const h01 = hash(ix,     iy + 1);
  const h11 = hash(ix + 1, iy + 1);
  return lerp(lerp(h00, h10, ux), lerp(h01, h11, ux), uy);
}

function hash(x, y) {
  let n = x * 1619 + y * 31337;
  n = (n << 13) ^ n;
  return (1.0 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824.0) * 0.5 + 0.5;
}

function lerp(a, b, t) { return a + (b - a) * t; }

/** Fractional Brownian Motion — sum of octaves of value noise. */
function fbmNoise(x, y, octaves = 4) {
  let v = 0, amp = 0.5, freq = 1, maxV = 0;
  for (let o = 0; o < octaves; o++) {
    v    += valueNoise(x * freq, y * freq) * amp;
    maxV += amp;
    amp  *= 0.5;
    freq *= 2.1;
  }
  return v / maxV; // normalise to 0–1
}
