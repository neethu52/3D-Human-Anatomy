/**
 * main.js — Application Entry Point (v2)
 *
 * Loads organs.json + nerves.json, creates MaterialFactory and all managers,
 * wires event callbacks, shows a progress bar during async material build,
 * then starts the render loop.
 */

import * as THREE from 'three';
import { MaterialFactory }  from './materials.js';
import { SceneManager }     from './scene.js';
import { ControlsManager }  from './controls.js';
import { NervesManager }    from './nerves.js';
import { UIManager }        from './ui.js';

// ── Progress bar ──────────────────────────────────────────────────────────────

function updateProgress(loaded, total) {
  const fill = document.getElementById('progress-fill');
  if (fill && total > 0) fill.style.width = `${Math.round((loaded / total) * 100)}%`;
}

function hideLoading(durationMs = 500) {
  const overlay = document.getElementById('loading-overlay');
  if (!overlay) return;
  overlay.classList.add('fade-out');
  setTimeout(() => overlay.remove(), durationMs);
}

function showError(message) {
  const overlay = document.getElementById('loading-overlay');
  if (!overlay) { console.error(message); return; }
  overlay.innerHTML = `
    <div style="text-align:center;padding:2rem;max-width:420px">
      <div style="font-size:40px;margin-bottom:16px">⚠</div>
      <p style="font-size:16px;color:#ff6b6b;font-weight:600;margin-bottom:8px">Initialisation Error</p>
      <p style="font-size:13px;color:#8A97B0;line-height:1.6;margin-bottom:12px">${message}</p>
      <p style="font-size:11px;color:#4A5568;line-height:1.6">
        Open with a local server:<br>
        • VS Code → Live Server → "Go Live"<br>
        • <code style="background:#111;padding:2px 6px;border-radius:4px">python -m http.server 8080</code>
      </p>
    </div>`;
}

// ── Main init ─────────────────────────────────────────────────────────────────

async function init() {
  // 1. Load data files in parallel
  let organData, nerveData;
  try {
    [organData, nerveData] = await Promise.all([
      fetch('./data/organs.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
      fetch('./data/nerves.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
    ]);
  } catch (err) {
    showError(`Failed to load data: ${err.message}`);
    return;
  }

  // 2. Get canvas
  const canvas = document.getElementById('three-canvas');
  if (!canvas) { showError('Canvas element not found.'); return; }

  // 3. Loading manager (drives progress bar during texture generation)
  const loadingManager = new THREE.LoadingManager(
    () => { /* onLoad — handled below */ },
    (url, loaded, total) => updateProgress(loaded, total),
    url => console.warn('Asset not found (using procedural):', url),
  );

  // 4. Material factory
  const materialFactory = new MaterialFactory(loadingManager);

  // 5. SceneManager + populate (async — creates PBR materials)
  let sceneManager;
  try {
    sceneManager = new SceneManager(canvas, organData, loadingManager, materialFactory);
    await sceneManager.populate();   // builds organs with PBR materials
  } catch (err) {
    console.error(err);
    showError(`3D scene initialisation failed: ${err.message}`);
    return;
  }

  // 6. NervesManager
  const nervesManager = new NervesManager(sceneManager, nerveData);
  nervesManager.build();

  // 7. ControlsManager
  const controlsManager = new ControlsManager(sceneManager);
  controlsManager.setNervesManager(nervesManager);

  // 8. UIManager
  const uiManager = new UIManager(
    sceneManager, controlsManager,
    organData, nerveData, nervesManager,
  );

  // 9. Wire event callbacks
  controlsManager.onOrganSelected = (organId) => {
    sceneManager.selectOrgan(organId);
    nervesManager.highlightForOrgan(organId);
    uiManager.showOrganInfo(organId);
    uiManager.hideNerveInfo();
  };

  controlsManager.onOrganHovered = (organId) => {
    sceneManager.hoverOrgan(organId);
    if (organId) {
      const organ = organData.find(o => o.id === organId);
      uiManager.showTooltip(organ?.name ?? organId);
    } else {
      uiManager.showTooltip(null);
    }
  };

  controlsManager.onOrganDeselected = () => {
    sceneManager.showAllOrgans();
    nervesManager.deselectAll();
    uiManager.hideOrganInfo();
    uiManager.hideNerveInfo();
    uiManager.showTooltip(null);
  };

  controlsManager.onNerveSelected = (nerveId) => {
    const def = nervesManager.selectNerve(nerveId);
    // Subtly highlight organs supplied by this nerve
    sceneManager.deselectOrgan();
    uiManager.showNerveInfo(nerveId);
    uiManager.hideOrganInfo();
  };

  controlsManager.onNerveHovered = (nerveId) => {
    if (nerveId) {
      const nerve = nerveData.find(n => n.id === nerveId);
      uiManager.showTooltip(nerve?.name ?? nerveId);
    } else {
      if (!sceneManager.hoveredId) uiManager.showTooltip(null);
    }
  };

  // 10. Tooltip position tracking
  const container = document.getElementById('canvas-container');
  container?.addEventListener('mousemove', e => uiManager.updateTooltipPos(e.clientX, e.clientY));
  container?.addEventListener('mouseleave', () => {
    uiManager.showTooltip(null);
    sceneManager.hoverOrgan(null);
  });

  // 11. Start render loop
  sceneManager.start(nervesManager);

  // 12. Hide loading overlay after short settle
  setTimeout(() => hideLoading(), 450);

  // 13. Debug handle
  window._anatomy = { scene: sceneManager, controls: controlsManager, nerves: nervesManager, ui: uiManager };

  console.info(
    '%c AnatomiX 3D v2 %c ready — %d organs · %d nerves ',
    'background:#4FC3F7;color:#000;font-weight:bold;padding:2px 6px',
    'background:transparent;color:#4FC3F7',
    organData.length, nerveData.length,
  );
}

init().catch(err => { console.error('Unhandled init error:', err); showError(err.message); });
