/**
 * ui.js — UIManager (v2)
 *
 * Manages all DOM interactions:
 *  - Organ checklist + visibility toggles
 *  - System filter tabs
 *  - Layer toggles (skin, skeleton, organs, nerves, circulatory)
 *  - X-ray and animation toggles
 *  - Organ info panel (with connected nerves list)
 *  - Nerve info panel
 *  - Hover tooltip
 *  - Camera preset buttons
 *  - Progress bar
 */

export class UIManager {
  /**
   * @param {import('./scene.js').SceneManager}       scene
   * @param {import('./controls.js').ControlsManager} controls
   * @param {object[]}                                organData
   * @param {object[]}                                nerveData
   * @param {import('./nerves.js').NervesManager}     nervesManager
   */
  constructor(scene, controls, organData, nerveData, nervesManager) {
    this.scene         = scene;
    this.controls      = controls;
    this.organData     = organData;
    this.nerveData     = nerveData;
    this.nervesManager = nervesManager;
    this.dataMap       = Object.fromEntries(organData.map(o => [o.id, o]));
    this.nerveMap      = Object.fromEntries(nerveData.map(n => [n.id, n]));
    this.visibility    = Object.fromEntries(organData.map(o => [o.id, true]));

    this._buildChecklist();
    this._bindSystemTabs();
    this._bindTopbar();
    this._bindLayerPanel();
    this._bindInfoPanel();
    this._bindNervePanel();
    this._bindCameraPresets();
  }

  // ── Progress bar ─────────────────────────────────────────────────────────

  setProgress(fraction) {
    const bar = document.getElementById('progress-fill');
    if (bar) bar.style.width = `${Math.round(fraction * 100)}%`;
  }

  hideProgress() {
    const wrap = document.getElementById('progress-bar');
    if (wrap) {
      wrap.style.opacity = '0';
      setTimeout(() => wrap.remove(), 500);
    }
  }

  // ── Organ checklist ───────────────────────────────────────────────────────

  _buildChecklist() {
    const list = document.getElementById('organ-checklist');
    if (!list) return;
    list.innerHTML = '';

    for (const organ of this.organData) {
      const li = document.createElement('li');
      li.className       = 'checklist-item';
      li.dataset.organId = organ.id;

      li.innerHTML = `
        <span class="organ-dot" style="background:${organ.color};box-shadow:0 0 6px ${organ.color}66"></span>
        <span class="organ-label">${organ.name}</span>
        <button class="visibility-btn active" data-organ-id="${organ.id}"
                title="Toggle ${organ.name}" aria-pressed="true">
          <svg class="eye-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        </button>`;

      li.addEventListener('click', e => {
        if (e.target.closest('.visibility-btn')) return;
        this.scene.selectOrgan(organ.id);
        this.showOrganInfo(organ.id);
        // Highlight connected nerves
        this.nervesManager.highlightForOrgan(organ.id);
        this.hideNerveInfo();
      });

      li.querySelector('.visibility-btn').addEventListener('click', e => {
        e.stopPropagation();
        this._toggleVisibility(organ.id);
      });

      list.appendChild(li);
    }
  }

  _toggleVisibility(organId) {
    this.visibility[organId] = !this.visibility[organId];
    const v = this.visibility[organId];
    this.scene.setOrganVisibility(organId, v);
    const btn = document.querySelector(`.visibility-btn[data-organ-id="${organId}"]`);
    if (!btn) return;
    btn.classList.toggle('active', v);
    btn.classList.toggle('inactive', !v);
    btn.setAttribute('aria-pressed', String(v));
  }

  // ── System filter tabs ────────────────────────────────────────────────────

  _bindSystemTabs() {
    document.querySelectorAll('.sys-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.sys-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const system = tab.dataset.system;
        this.scene.filterBySystem(system);
        this.hideOrganInfo();
        this.hideNerveInfo();
        this.nervesManager.deselectAll();
        this.organData.forEach(organ => {
          const row = document.querySelector(`.checklist-item[data-organ-id="${organ.id}"]`);
          if (row) row.style.display = (system === 'all' || organ.system === system) ? '' : 'none';
        });
      });
    });
  }

  // ── Top-bar buttons ───────────────────────────────────────────────────────

  _bindTopbar() {
    document.getElementById('btn-toggle-body')?.addEventListener('click', () => {
      const v = this.scene.toggleBodyVisibility();
      const btn = document.getElementById('btn-toggle-body');
      if (btn) { btn.classList.toggle('active', v); btn.title = v ? 'Hide body (H)' : 'Show body (H)'; }
    });

    document.getElementById('btn-reset-view')?.addEventListener('click', () => {
      this.controls.resetCamera();
    });
  }

  // ── Layer toggles ─────────────────────────────────────────────────────────

  _bindLayerPanel() {
    // Checkbox layers
    ['skin','skeleton','organs','nerves','circulatory'].forEach(layer => {
      const cb = document.getElementById(`layer-${layer}`);
      if (!cb) return;
      cb.addEventListener('change', () => {
        this.scene.setLayerVisible(layer, cb.checked);
      });
    });

    // X-ray mode toggle
    document.getElementById('btn-xray')?.addEventListener('click', () => {
      const btn  = document.getElementById('btn-xray');
      const isOn = btn.classList.toggle('active');
      this.scene.setXRayMode(isOn);
      btn.textContent = isOn ? '🔬 Exit X-Ray' : '🔬 X-Ray Mode';
    });

    // Animations toggle
    document.getElementById('btn-anim')?.addEventListener('click', () => {
      const btn  = document.getElementById('btn-anim');
      const stop = btn.classList.toggle('paused');
      this.scene.toggleBioAnimations(!stop);
      this.nervesManager.togglePulses(!stop);
      btn.textContent = stop ? '▶ Resume Animations' : '⏸ Pause Animations';
    });
  }

  // ── Organ info panel ──────────────────────────────────────────────────────

  static SYSTEM_COLORS = {
    cardiovascular: '#E74C3C',
    respiratory:    '#3498DB',
    nervous:        '#9B59B6',
    digestive:      '#E67E22',
    urinary:        '#F39C12',
  };
  static SYSTEM_LABELS = {
    cardiovascular: 'Cardiovascular System',
    respiratory:    'Respiratory System',
    nervous:        'Nervous System',
    digestive:      'Digestive System',
    urinary:        'Urinary System',
  };

  _bindInfoPanel() {
    document.getElementById('close-info')?.addEventListener('click', () => {
      this.scene.showAllOrgans();
      this.nervesManager.deselectAll();
      this.hideOrganInfo();
    });
    document.getElementById('btn-isolate')?.addEventListener('click', () => {
      if (this.scene.selectedId) this.controls.isolateOrgan(this.scene.selectedId);
    });
    document.getElementById('btn-show-all')?.addEventListener('click', () => {
      this.scene.showAllOrgans();
      this.nervesManager.deselectAll();
      this.hideOrganInfo();
    });
  }

  showOrganInfo(organId) {
    const organ = this.dataMap[organId];
    if (!organ) return;

    // Switch panel to organ mode
    document.getElementById('organ-info-content')?.classList.remove('hidden');
    document.getElementById('nerve-info-content')?.classList.add('hidden');
    document.getElementById('sidebar-right')?.classList.remove('hidden');

    const color = UIManager.SYSTEM_COLORS[organ.system] ?? '#4FC3F7';
    const label = UIManager.SYSTEM_LABELS[organ.system] ?? organ.system;

    const badge = document.getElementById('organ-badge');
    if (badge) {
      badge.textContent          = label;
      badge.style.background     = color + '22';
      badge.style.color          = color;
      badge.style.borderColor    = color + '55';
    }
    this._setText('organ-icon',        organ.icon        ?? '🫀');
    this._setText('organ-name',        organ.name        ?? '');
    this._setText('organ-function',    organ.function    ?? '—');
    this._setText('organ-description', organ.description ?? '—');
    this._setText('organ-location',    organ.location    ?? '—');

    // Connected nerves section
    const nerveNames = this.nervesManager.getNerveNamesForOrgan(organId);
    const nerveEl    = document.getElementById('organ-nerves');
    if (nerveEl) {
      nerveEl.textContent = nerveNames.length ? nerveNames.join(', ') : 'None mapped';
    }

    // Highlight checklist row
    document.querySelectorAll('.checklist-item').forEach(item => {
      item.classList.toggle('selected', item.dataset.organId === organId);
    });
  }

  hideOrganInfo() {
    document.getElementById('sidebar-right')?.classList.add('hidden');
    document.querySelectorAll('.checklist-item').forEach(i => i.classList.remove('selected'));
  }

  // ── Nerve info panel ──────────────────────────────────────────────────────

  static NERVE_CATEGORY_COLORS = {
    CNS:       '#27AE60',
    PNS:       '#2980B9',
    Autonomic: '#8E44AD',
  };

  _bindNervePanel() {
    document.getElementById('close-nerve-info')?.addEventListener('click', () => {
      this.nervesManager.deselectAll();
      this.scene.deselectOrgan();
      this.hideNerveInfo();
    });
  }

  showNerveInfo(nerveId) {
    const nerve = this.nerveMap[nerveId];
    if (!nerve) return;

    // Switch panel to nerve mode
    document.getElementById('organ-info-content')?.classList.add('hidden');
    document.getElementById('nerve-info-content')?.classList.remove('hidden');
    document.getElementById('sidebar-right')?.classList.remove('hidden');

    const color = UIManager.NERVE_CATEGORY_COLORS[nerve.category] ?? '#4FC3F7';
    const badge = document.getElementById('nerve-badge');
    if (badge) {
      badge.textContent       = nerve.category + ' Nerve';
      badge.style.background  = color + '22';
      badge.style.color       = color;
      badge.style.borderColor = color + '55';
    }

    this._setText('nerve-icon',        '⚡');
    this._setText('nerve-name',        nerve.name        ?? '');
    this._setText('nerve-function',    nerve.function    ?? '—');
    this._setText('nerve-description', nerve.description ?? '—');

    const suppliedOrgans = (nerve.suppliedOrgans ?? [])
      .map(id => this.dataMap[id]?.name ?? id)
      .join(', ') || 'None';
    this._setText('nerve-organs', suppliedOrgans);

    // Clear checklist selection
    document.querySelectorAll('.checklist-item').forEach(i => i.classList.remove('selected'));
  }

  hideNerveInfo() {
    document.getElementById('sidebar-right')?.classList.add('hidden');
    document.getElementById('nerve-info-content')?.classList.add('hidden');
  }

  // ── Hover tooltip ─────────────────────────────────────────────────────────

  showTooltip(label) {
    const tt = document.getElementById('hover-tooltip');
    if (!tt) return;
    if (!label) { tt.classList.add('hidden'); return; }
    tt.textContent = label;
    tt.classList.remove('hidden');
  }

  updateTooltipPos(clientX, clientY) {
    const tt = document.getElementById('hover-tooltip');
    if (!tt || tt.classList.contains('hidden')) return;
    const rect = document.getElementById('canvas-container')?.getBoundingClientRect();
    if (!rect) return;
    tt.style.left = `${Math.min(clientX - rect.left + 14, rect.width - 160)}px`;
    tt.style.top  = `${Math.max(clientY - rect.top  - 32, 4)}px`;
  }

  // ── Camera presets ────────────────────────────────────────────────────────

  _bindCameraPresets() {
    document.querySelectorAll('.preset-btn').forEach(btn => {
      btn.addEventListener('click', () => this.controls.setCameraPreset(btn.dataset.angle));
    });
  }

  // ── Utility ───────────────────────────────────────────────────────────────

  _setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
}
