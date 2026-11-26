# AnatomiX 3D — Asset Credits

## Procedural Textures

All textures in the current build are **procedurally generated** at runtime using the
HTML5 Canvas 2D API inside `src/materials.js`. No external image files are required.

| Organ | Technique | Notes |
|-------|-----------|-------|
| Heart | Radial gradient + Bézier coronary vessels | 512 × 512 |
| Brain | Wavy gyri/sulci via sinusoidal lines | 1024 × 1024 |
| Lungs | Lobular gradient + fine vascular lines | 512 × 512 |
| Liver | Smooth radial gradient + subtle surface variation | 512 × 512 |
| Kidneys | Granular noise + hilum accent | 512 × 512 |
| Stomach | Pale gradient + rugae fold lines | 512 × 512 |
| Small Intestine | Warm stipple texture + villi noise | 512 × 512 |

---

## Replacing Procedural Textures with Real Assets

To replace any organ's procedural texture with a real photographic texture:

1. Create / export your texture from Blender or GIMP.
2. Save the files here with these exact names:

```
assets/textures/{organId}_albedo.jpg      ← base colour (sRGB)
assets/textures/{organId}_normal.jpg      ← tangent-space normal map (linear)
assets/textures/{organId}_roughness.jpg   ← roughness (linear, R channel)
```

Where `{organId}` is one of: `heart`, `brain`, `left_lung`, `right_lung`,
`liver`, `left_kidney`, `right_kidney`, `stomach`, `small_intestine`.

The code in `src/materials.js` will **automatically use the real file** and fall back
to procedural only if the file is absent.

---

## Recommended Free Texture Sources (for real replacement)

| Source | URL | Licence |
|--------|-----|---------|
| Poly Haven Textures | https://polyhaven.com/textures | CC0 |
| OpenGameArt | https://opengameart.org | CC0 / CC BY |
| Visible Body (educational) | https://www.visiblebody.com | Commercial — check licence |
| BioDigital Human | https://human.biodigital.com | Commercial — check licence |
| Blender Market (free section) | https://blendermarket.com | Varies |

> **Important**: Verify that any downloaded asset permits academic / non-commercial use
> before including it. Add a row to this table for each asset used.

---

## 3D Models

| Asset | Source | Author | URL | Licence |
|-------|--------|--------|-----|---------|
| All organ geometry | Procedural (Three.js) | AnatomiX 3D Team | — | In-house |
| Body silhouette | Procedural (Three.js) | AnatomiX 3D Team | — | In-house |
| Nervous system | Procedural (CatmullRomCurve3) | AnatomiX 3D Team | — | In-house |
| Skeleton | Procedural (Three.js) | AnatomiX 3D Team | — | In-house |

---

## Libraries

| Library | Version | URL | Licence |
|---------|---------|-----|---------|
| Three.js | 0.168.0 | https://threejs.org | MIT |
| Three.js OrbitControls | 0.168.0 | https://threejs.org/examples | MIT |
| Three.js RoomEnvironment | 0.168.0 | https://threejs.org/examples | MIT |
| Google Fonts – Inter | — | https://fonts.google.com/specimen/Inter | OFL |
| Google Fonts – Orbitron | — | https://fonts.google.com/specimen/Orbitron | OFL |

---

*Last updated: November 2026 — GEC Hassan CSE, Computer Graphics 2026-27*
