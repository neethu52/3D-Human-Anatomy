# AnatomiX 3D — Human Anatomy Visualizer

---

## How to Run

The app uses ES Modules and `fetch()` to load JSON data, so it **must be served from a local HTTP server** (not opened directly as a file://… URL).

### Option 1 — VS Code Live Server (recommended)
1. Open the `computer graphics/` folder in VS Code.
2. Install the **Live Server** extension (Ritwick Dey).
3. Right-click `index.html` → **Open with Live Server**.
4. Browser opens at `http://127.0.0.1:5500`.

### Option 2 — Python
```bash
# In the project root folder:
python -m http.server 8080
# Then visit: http://localhost:8080
```

### Option 3 — Node.js
```bash
npx serve .
```

> **Internet required on first load** — Three.js is loaded from jsDelivr CDN  
> (`https://cdn.jsdelivr.net/npm/three@0.168.0/`).  
> After the browser caches it, subsequent loads work offline.

---

## Project Structure

```
computer graphics/
├── index.html              ← Canvas and UI chrome (semantic HTML5)
├── style.css               ← Dark-mode design system (CSS variables, glassmorphism)
├── src/
│   ├── main.js             ← Entry point: loads data, wires modules, starts loop
│   ├── scene.js            ← Renderer, camera, lights, organ mesh management
│   ├── organs.js           ← Procedural 3D organ geometry (no external models)
│   ├── controls.js         ← OrbitControls + raycasting picker + keyboard shortcuts
│   └── ui.js               ← All DOM interactions (panel, tabs, checklist, tooltip)
├── data/
│   └── organs.json         ← Organ metadata: name, system, description, function, position
└── README.md               ← This file
```

---

## Computer Graphics Concepts — Code Mapping

| CG Concept | Location in Code | Description |
|------------|-----------------|-------------|
| **WebGL / OpenGL ES** | `scene.js → _initRenderer()` | `THREE.WebGLRenderer` wraps WebGL 2 context; antialiasing, shadow maps, tone mapping |
| **Perspective Projection** | `scene.js → _initCamera()` | `PerspectiveCamera(fov=45, aspect, near=0.01, far=100)` — view frustum, perspective divide |
| **Model Transformations** | `organs.js → buildSingleOrgan()` | Each organ group uses `position.set()`, `rotation.set()`, and `scale.set()` — TRS matrix |
| **Geometric Modelling** | `organs.js → buildHeart()` etc. | Organs constructed from scaled and combined parametric primitives (SphereGeometry, CylinderGeometry, TubeGeometry, TorusGeometry, CapsuleGeometry) |
| **Lighting — Ambient** | `scene.js → _addLights()` | `AmbientLight` fills all shadow areas equally (Ia in Phong model) |
| **Lighting — Diffuse/Specular** | `scene.js → _addLights()` | `DirectionalLight` (key + fill) → PBR `MeshStandardMaterial` with `roughness` and `metalness` parameters |
| **Phong / PBR Shading** | `organs.js → organMat()` | `MeshStandardMaterial` implements Cook-Torrance BRDF; roughness ≈ inverse of Phong shininess |
| **Shadow Mapping** | `scene.js → keyLight.castShadow` | PCFSoft shadow map (2-pass: depth pass + shadow comparison) |
| **Hemisphere Light** | `scene.js → _addLights()` | `HemisphereLight` simulates sky/ground global illumination |
| **Camera Control (Arcball)** | `controls.js → _initOrbit()` | `OrbitControls` implements arcball rotation, dolly zoom, pan; damped inertia via dampingFactor |
| **Ray-Casting / Picking** | `controls.js → _pickOrgan()` | `THREE.Raycaster.setFromCamera()` → ray–triangle intersection test across all organ meshes |
| **Transparency / Alpha** | `scene.js → _refreshVisuals()` | `material.transparent = true; material.opacity = 0.25` — alpha blending for deselected organs and body silhouette |
| **Emissive Highlight** | `scene.js → _refreshVisuals()` | `material.emissive` set to amber on selection, blue on hover — no post-processing required |
| **Tone Mapping** | `scene.js → _initRenderer()` | `ACESFilmicToneMapping` maps HDR radiance to LDR display colours |
| **Colour Space** | `scene.js → _initRenderer()` | `SRGBColorSpace` output — gamma-correct rendering |
| **Smooth Camera Tween** | `scene.js → _animateCam()` | Quadratic ease-in-out interpolation using `Vector3.lerpVectors()` per frame |
| **Fog** | `scene.js → _initScene()` | `FogExp2` for atmospheric depth cueing |
| **Coiled Tube Geometry** | `organs.js → buildSmallIntestine()` | `CatmullRomCurve3` path → `TubeGeometry` for small intestine coils |

---

## Organs Included (v1)

| Organ | System | Priority |
|-------|--------|---------|
| Heart | Cardiovascular | P0 |
| Brain | Nervous | P0 |
| Left Lung | Respiratory | P0 |
| Right Lung | Respiratory | P0 |
| Liver | Digestive | P0 |
| Left Kidney | Urinary | P0 |
| Right Kidney | Urinary | P0 |
| Stomach | Digestive | P1 |
| Small Intestine | Digestive | P1 |

---

## Controls

| Input | Action |
|-------|--------|
| Left-drag | Rotate model |
| Scroll wheel | Zoom in/out |
| Right-drag / Middle-drag | Pan |
| Click on organ | Select — shows info panel |
| Click on background | Deselect |
| `R` | Reset camera to default view |
| `H` | Toggle body silhouette |
| `I` | Isolate selected organ (zoom in) |
| `F` / `B` / `T` | Front / Back / Top camera preset |
| `Esc` | Deselect organ |

---

## Technology Stack

| Component | Technology |
|-----------|-----------|
| 3D Rendering | Three.js r168 (WebGL 2) |
| Structure | HTML5 (semantic) |
| Styling | Vanilla CSS (design tokens, glassmorphism) |
| Logic | ES Modules (no build step) |
| Fonts | Google Fonts — Inter, Orbitron |
| Modelling | Procedural Three.js geometry |

---

## References

1. Three.js documentation — https://threejs.org/docs/
2. Foley, van Dam, Feiner & Hughes — *Computer Graphics: Principles and Practice*, 3rd ed.
3. Netter, F.H. — *Atlas of Human Anatomy*, 7th ed. (anatomical position reference)
4. MDN Web Docs — WebGL API
5. Cook, R.L. & Torrance, K.E. — "A Reflectance Model for Computer Graphics" (PBR basis)

> This application is for **educational purposes only** and does not constitute medical advice.
