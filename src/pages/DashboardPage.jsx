import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAnatomy } from '../context/AnatomyContext.jsx';

const SYSTEM_COLORS = {
  cardiovascular: '#E74C3C',
  respiratory: '#3498DB',
  nervous: '#9B59B6',
  digestive: '#E67E22',
  urinary: '#F39C12',
  skeletal: '#D4AF37',
  muscular: '#E74C3C',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    organData, nerveData, boneData, muscleData,
    sceneRef, controlsRef, nervesRef,
    selectedOrgan, setSelectedOrgan,
    selectedNerve, setSelectedNerve,
    selectedBone, setSelectedBone,
    selectedMuscle, setSelectedMuscle,
    hoveredLabel,
    layers, setLayers,
    xrayMode, setXrayMode,
    bioAnim, setBioAnim,
    bloodState, setBloodState,
  } = useAnatomy();

  const [activeCatalog, setActiveCatalog] = useState('organs'); // 'organs' | 'skeleton' | 'muscles'
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [sysFilter, setSysFilter] = useState('all');
  const [boneFilter, setBoneFilter] = useState('all');
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [visibility, setVisibility] = useState(() =>
    Object.fromEntries(organData.map(o => [o.id, true]))
  );

  /* Notify SceneManager of page mode */
  useEffect(() => {
    sceneRef.current?.setPageMode?.('dashboard');
  }, [sceneRef]);

  /* Track mouse for tooltip */
  useEffect(() => {
    const c = document.getElementById('canvas-layer');
    if (!c) return;
    const h = (e) => setTooltipPos({ x: e.clientX, y: e.clientY });
    c.addEventListener('mousemove', h);
    return () => c.removeEventListener('mousemove', h);
  }, []);

  function selectOrgan(id) {
    setSelectedOrgan(id);
    setSelectedNerve(null);
    setSelectedBone(null);
    setSelectedMuscle(null);
    sceneRef.current?.selectOrgan(id);
    nervesRef.current?.highlightForOrgan(id);
  }

  function selectBone(id) {
    setSelectedBone(id);
    setSelectedOrgan(null);
    setSelectedNerve(null);
    setSelectedMuscle(null);
    sceneRef.current?.selectBone(id);
  }

  function selectMuscle(id) {
    setSelectedMuscle(id);
    setSelectedOrgan(null);
    setSelectedNerve(null);
    setSelectedBone(null);
    sceneRef.current?.selectMuscle(id);
  }

  function deselectAll() {
    setSelectedOrgan(null);
    setSelectedNerve(null);
    setSelectedBone(null);
    setSelectedMuscle(null);
    sceneRef.current?.showAllOrgans();
    sceneRef.current?.selectBone(null);
    sceneRef.current?.selectMuscle(null);
    nervesRef.current?.deselectAll();
  }

  function toggleVis(id, e) {
    e.stopPropagation();
    const next = !visibility[id];
    setVisibility(v => ({ ...v, [id]: next }));
    sceneRef.current?.setOrganVisible(id, next);
  }

  function resetCamera() {
    controlsRef.current?.resetCamera();
    deselectAll();
  }

  // ── Blood Circulation Handlers ──────────────────────────────────────────────
  function handleBloodPlayToggle() {
    const next = !bloodState.playing;
    setBloodState(s => ({ ...s, playing: next }));
    if (next) sceneRef.current?._bloodFlow?.play();
    else sceneRef.current?._bloodFlow?.pause();
  }

  function handleBloodSpeed(speed) {
    setBloodState(s => ({ ...s, speed }));
    sceneRef.current?.setBloodSpeed(speed);
  }

  function handleBloodFilter(filter) {
    setBloodState(s => ({ ...s, filter }));
    sceneRef.current?.setBloodFilter(filter);
  }

  function handleFocusPulmonary() {
    handleBloodFilter('pulmonary');
    sceneRef.current?.focusPulmonary();
  }

  function handleFocusSystemic() {
    handleBloodFilter('systemic');
    sceneRef.current?.focusSystemic();
  }

  // ── Preset Layer Configurations ─────────────────────────────────────────────
  function applyLayerPreset(preset) {
    if (preset === 'all') {
      setLayers({
        skin: true, muscular: true, skeletal: true, nervous: true,
        circulatory: true, respiratory: true, digestive: true, urinary: true,
      });
    } else if (preset === 'skeleton') {
      setLayers({
        skin: false, muscular: false, skeletal: true, nervous: false,
        circulatory: false, respiratory: false, digestive: false, urinary: false,
      });
    } else if (preset === 'musculoskeletal') {
      setLayers({
        skin: false, muscular: true, skeletal: true, nervous: false,
        circulatory: false, respiratory: false, digestive: false, urinary: false,
      });
    } else if (preset === 'organs') {
      setLayers({
        skin: false, muscular: false, skeletal: false, nervous: false,
        circulatory: false, respiratory: true, digestive: true, urinary: true,
      });
    } else if (preset === 'cardiopulmonary') {
      setLayers({
        skin: false, muscular: false, skeletal: false, nervous: false,
        circulatory: true, respiratory: true, digestive: false, urinary: false,
      });
      handleFocusPulmonary();
    }
  }

  // ── Data lookups for selection ──────────────────────────────────────────────
  const organ = organData.find(o => o.id === selectedOrgan);
  const nerve = nerveData.find(n => n.id === selectedNerve);
  const bone = boneData?.find(b => b.id === selectedBone);
  const muscle = muscleData?.find(m => m.id === selectedMuscle);

  // Filtered lists
  const filteredOrgans = organData.filter(o => {
    const matchSys = sysFilter === 'all' || o.system === sysFilter;
    const matchQ = !searchQuery || o.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSys && matchQ;
  });

  const filteredBones = (boneData || []).filter(b => {
    const matchCat = boneFilter === 'all' || b.category.toLowerCase().includes(boneFilter.toLowerCase());
    const matchQ = !searchQuery || b.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQ;
  });

  const filteredMuscles = (muscleData || []).filter(m => {
    const matchGrp = muscleFilter === 'all' || m.group.toLowerCase().includes(muscleFilter.toLowerCase());
    const matchQ = !searchQuery || m.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchGrp && matchQ;
  });

  return (
    <>
      <div className="main-area">
        {/* ── Left Sidebar: Explorer & Layer Controls ──────────────────────── */}
        <aside className="sidebar sidebar-left">
          {/* Catalog Selection Tabs */}
          <div className="catalog-tabs">
            <button
              className={`catalog-tab ${activeCatalog === 'organs' ? 'active' : ''}`}
              onClick={() => setActiveCatalog('organs')}
            >
              🫀 Organs
            </button>
            <button
              className={`catalog-tab ${activeCatalog === 'skeleton' ? 'active' : ''}`}
              onClick={() => {
                setActiveCatalog('skeleton');
                if (!layers.skeletal) setLayers(l => ({ ...l, skeletal: true }));
              }}
            >
              🦴 Skeleton
            </button>
            <button
              className={`catalog-tab ${activeCatalog === 'muscles' ? 'active' : ''}`}
              onClick={() => {
                setActiveCatalog('muscles');
                if (!layers.muscular) setLayers(l => ({ ...l, muscular: true }));
              }}
            >
              💪 Muscles
            </button>
          </div>

          {/* Search box */}
          <div style={{ padding: '8px 12px 0 12px' }}>
            <input
              type="text"
              placeholder="Search anatomy..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="anatomy-search-input"
            />
          </div>

          {/* ── CATALOG 1: ORGANS ── */}
          {activeCatalog === 'organs' && (
            <div className="sidebar-section">
              <div className="sidebar-heading">
                <span>Internal Organs</span>
                <button className="show-all-btn" onClick={deselectAll}>Show All</button>
              </div>

              {/* System filter pills */}
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
                {['all','cardiovascular','respiratory','nervous','digestive','urinary'].map(s => (
                  <button
                    key={s}
                    className={`sys-tab ${sysFilter === s ? 'active' : ''}`}
                    style={{ fontSize: 10, padding: '3px 8px' }}
                    onClick={() => { setSysFilter(s); sceneRef.current?.filterBySystem(s); }}
                  >
                    {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1, 5)}
                  </button>
                ))}
              </div>

              <ul className="organ-list" role="list">
                {filteredOrgans.map(o => (
                  <li
                    key={o.id}
                    className={`organ-item ${selectedOrgan === o.id ? 'selected' : ''}`}
                    onClick={() => selectOrgan(o.id)}
                    role="button"
                  >
                    <span className="organ-dot" style={{ background: o.color }} />
                    <span className="organ-name-label">{o.name}</span>
                    <button
                      className={`vis-btn ${visibility[o.id] ? '' : 'off'}`}
                      onClick={(e) => toggleVis(o.id, e)}
                      title={visibility[o.id] ? 'Hide' : 'Show'}
                    >
                      {visibility[o.id] ? '👁' : '🚫'}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ── CATALOG 2: SKELETON ── */}
          {activeCatalog === 'skeleton' && (
            <div className="sidebar-section">
              <div className="sidebar-heading">
                <span>Skeletal System</span>
                <button className="show-all-btn" onClick={deselectAll}>Clear</button>
              </div>

              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
                {['all', 'axial', 'appendicular'].map(cat => (
                  <button
                    key={cat}
                    className={`sys-tab ${boneFilter === cat ? 'active' : ''}`}
                    style={{ fontSize: 10, padding: '3px 8px' }}
                    onClick={() => setBoneFilter(cat)}
                  >
                    {cat === 'all' ? 'All Bones' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </button>
                ))}
              </div>

              <ul className="organ-list" role="list">
                {filteredBones.map(b => (
                  <li
                    key={b.id}
                    className={`organ-item ${selectedBone === b.id ? 'selected' : ''}`}
                    onClick={() => selectBone(b.id)}
                    role="button"
                  >
                    <span className="organ-dot" style={{ background: b.color || '#E8E0CD' }} />
                    <span className="organ-name-label">{b.name}</span>
                    <span style={{ fontSize: 9, color: 'var(--text-dim)', marginLeft: 'auto' }}>
                      {b.region}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ── CATALOG 3: MUSCLES ── */}
          {activeCatalog === 'muscles' && (
            <div className="sidebar-section">
              <div className="sidebar-heading">
                <span>Muscular System</span>
                <button className="show-all-btn" onClick={deselectAll}>Clear</button>
              </div>

              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
                {['all', 'thorax', 'arm', 'wall', 'thigh', 'leg'].map(grp => (
                  <button
                    key={grp}
                    className={`sys-tab ${muscleFilter === grp ? 'active' : ''}`}
                    style={{ fontSize: 10, padding: '3px 8px' }}
                    onClick={() => setMuscleFilter(grp)}
                  >
                    {grp === 'all' ? 'All' : grp.charAt(0).toUpperCase() + grp.slice(1)}
                  </button>
                ))}
              </div>

              <ul className="organ-list" role="list">
                {filteredMuscles.map(m => (
                  <li
                    key={m.id}
                    className={`organ-item ${selectedMuscle === m.id ? 'selected' : ''}`}
                    onClick={() => selectMuscle(m.id)}
                    role="button"
                  >
                    <span className="organ-dot" style={{ background: m.color || '#A83232' }} />
                    <span className="organ-name-label">{m.name}</span>
                    <span style={{ fontSize: 9, color: 'var(--text-dim)', marginLeft: 'auto' }}>
                      {m.group.split(' ')[0]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ── Anatomical Layers Panel ── */}
          <div className="sidebar-section layer-panel-wrap">
            <div className="sidebar-heading">
              <span>Anatomical Layers</span>
            </div>

            <div className="preset-quick-pills">
              <button onClick={() => applyLayerPreset('all')}>All</button>
              <button onClick={() => applyLayerPreset('skeleton')}>Bones</button>
              <button onClick={() => applyLayerPreset('musculoskeletal')}>Musculo-skel</button>
              <button onClick={() => applyLayerPreset('organs')}>Viscera</button>
              <button onClick={() => applyLayerPreset('cardiopulmonary')}>Cardio-Pulm</button>
            </div>

            <div className="layer-list">
              {[
                ['skin',        '👤 Skin (Integumentary)', 'skin-dot'],
                ['muscular',    '💪 Muscular System',     'muscle-dot-l'],
                ['skeletal',    '🦴 Skeletal System',     'skel-dot'],
                ['nervous',     '🧠 Nervous System',      'nerve-dot-l'],
                ['circulatory', '🩸 Circulatory (Blood)', 'circ-dot-l'],
                ['respiratory', '🫁 Respiratory System',  'organ-dot-l'],
                ['digestive',   '🫃 Digestive System',    'organ-dot-l'],
                ['urinary',     '🫘 Urinary System',      'organ-dot-l'],
              ].map(([key, lbl, dotCls]) => (
                <label key={key} className="layer-row">
                  <input
                    type="checkbox"
                    className="layer-cb"
                    checked={!!layers[key]}
                    onChange={e => setLayers(l => ({ ...l, [key]: e.target.checked }))}
                  />
                  <span className={`layer-dot ${dotCls}`} />
                  <span className="layer-lbl">{lbl}</span>
                </label>
              ))}
            </div>

            <div className="mode-btns">
              <button className={`mode-btn ${xrayMode ? 'active' : ''}`} onClick={() => setXrayMode(x => !x)}>
                🔬 X-Ray Transparency
              </button>
              <button className={`mode-btn ${!bioAnim ? 'active' : ''}`} onClick={() => setBioAnim(a => !a)}>
                {bioAnim ? '⏸' : '▶'} {bioAnim ? 'Pause' : 'Resume'} Organ Animation
              </button>
            </div>
          </div>

          {/* Camera Presets */}
          <div className="sidebar-section">
            <div className="sidebar-heading">View Angles</div>
            <div className="preset-grid">
              {['front', 'back', 'left', 'right', 'top'].map(a => (
                <button key={a} className="preset-btn" onClick={() => controlsRef.current?.setAngle(a)}>
                  {a.charAt(0).toUpperCase() + a.slice(1)}
                </button>
              ))}
              <button className="preset-btn" onClick={resetCamera}>↺ Reset</button>
            </div>
          </div>
        </aside>

        {/* ── Central Bottom: Blood Circulation Simulation HUD Bar ────────── */}
        <div className="blood-sim-hud">
          <div className="hud-title-col">
            <div className="hud-live-tag">
              <span className="live-pulse-dot" /> LIVE HEMODYNAMICS
            </div>
            <div className="hud-label">Blood Circulation Simulator</div>
            <div className="hud-disclaimer">
              *Educational anatomical visualization — not a clinically validated hemodynamic model.
            </div>
          </div>

          <div className="hud-btn-group">
            <button
              className={`hud-ctrl-btn ${bloodState.playing ? 'active' : ''}`}
              onClick={handleBloodPlayToggle}
              title={bloodState.playing ? 'Pause Blood Flow' : 'Resume Blood Flow'}
            >
              {bloodState.playing ? '⏸ Pause' : '▶ Flow'}
            </button>

            <div className="hud-speed-selector">
              <span className="speed-label">Speed:</span>
              {[0.5, 1.0, 2.0].map(sp => (
                <button
                  key={sp}
                  className={`speed-pill ${bloodState.speed === sp ? 'active' : ''}`}
                  onClick={() => handleBloodSpeed(sp)}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>

          <div className="hud-circuit-filters">
            <button
              className={`circuit-btn ${bloodState.filter === 'all' ? 'active' : ''}`}
              onClick={() => handleBloodFilter('all')}
            >
              All Vessels
            </button>
            <button
              className={`circuit-btn artery-btn ${bloodState.filter === 'arteries' ? 'active' : ''}`}
              onClick={() => handleBloodFilter('arteries')}
            >
              🔴 Arteries
            </button>
            <button
              className={`circuit-btn vein-btn ${bloodState.filter === 'veins' ? 'active' : ''}`}
              onClick={() => handleBloodFilter('veins')}
            >
              🔵 Veins
            </button>
            <button
              className={`circuit-btn pulm-btn ${bloodState.filter === 'pulmonary' ? 'active' : ''}`}
              onClick={handleFocusPulmonary}
            >
              🫁 Pulmonary
            </button>
            <button
              className={`circuit-btn sys-btn ${bloodState.filter === 'systemic' ? 'active' : ''}`}
              onClick={handleFocusSystemic}
            >
              🌐 Systemic
            </button>
          </div>
        </div>

        {/* ── Right Sidebar: Premium Anatomical Details Panel ───────────────── */}
        <aside className={`sidebar sidebar-right ${(organ || nerve || bone || muscle) ? '' : 'hidden'}`}>
          {/* ORGAN INFO */}
          {organ && (
            <div className="info-panel">
              <button className="close-btn" onClick={deselectAll}>✕</button>
              <span className="sys-badge" style={{ color: SYSTEM_COLORS[organ.system] || 'var(--accent)', borderColor: (SYSTEM_COLORS[organ.system] || 'var(--accent)') + '55' }}>
                {organ.system}
              </span>
              <div className="organ-icon-big">{organ.icon}</div>
              <h2 className="organ-title">{organ.name}</h2>

              <div className="info-block">
                <div className="info-lbl">Physiological Function</div>
                <p className="info-txt">{organ.function}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Anatomical Location</div>
                <p className="info-txt">{organ.location}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Clinical & Morphological Overview</div>
                <p className="info-txt">{organ.description}</p>
              </div>

              {organ.components && (
                <div className="info-block">
                  <div className="info-lbl">Internal Structures ({organ.components.length})</div>
                  <p className="info-txt" style={{ color: 'var(--accent-nerve)' }}>
                    {organ.components.slice(0, 5).map(c => c.name).join(' · ')}
                    {organ.components.length > 5 && ` + ${organ.components.length - 5} more`}
                  </p>
                </div>
              )}

              <div className="panel-actions">
                <button className="panel-btn primary" onClick={() => navigate(`/organ/${organ.id}`)}>
                  🔍 Explore Internal Anatomy
                </button>
                <button className="panel-btn" onClick={() => navigate(`/sim/${organ.id}`)}>
                  ▶ Live Simulation
                </button>
              </div>
            </div>
          )}

          {/* BONE INFO */}
          {bone && !organ && (
            <div className="info-panel">
              <button className="close-btn" onClick={deselectAll}>✕</button>
              <span className="sys-badge" style={{ color: '#D4AF37', borderColor: 'rgba(212,175,55,0.45)' }}>
                {bone.category}
              </span>
              <div className="organ-icon-big">🦴</div>
              <h2 className="organ-title">{bone.name}</h2>
              <div style={{ fontSize: 11, fontStyle: 'italic', color: 'var(--text-dim)', marginBottom: 12 }}>
                {bone.latinName}
              </div>

              <div className="info-block">
                <div className="info-lbl">Anatomical Region & Location</div>
                <p className="info-txt">{bone.location}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Biomechanics & Function</div>
                <p className="info-txt">{bone.function}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Articulations & Connected Bones</div>
                <p className="info-txt" style={{ color: '#D4AF37' }}>{bone.articulations}</p>
              </div>
              {bone.clinicalNote && (
                <div className="info-block">
                  <div className="info-lbl">Clinical Considerations</div>
                  <p className="info-txt" style={{ color: '#E57373' }}>{bone.clinicalNote}</p>
                </div>
              )}

              <div className="panel-actions">
                <button className="panel-btn primary" onClick={() => applyLayerPreset('skeleton')}>
                  🦴 Isolate Skeleton
                </button>
              </div>
            </div>
          )}

          {/* MUSCLE INFO */}
          {muscle && !organ && !bone && (
            <div className="info-panel">
              <button className="close-btn" onClick={deselectAll}>✕</button>
              <span className="sys-badge" style={{ color: '#E74C3C', borderColor: 'rgba(231,76,60,0.45)' }}>
                {muscle.group}
              </span>
              <div className="organ-icon-big">💪</div>
              <h2 className="organ-title">{muscle.name}</h2>
              <div style={{ fontSize: 11, fontStyle: 'italic', color: 'var(--text-dim)', marginBottom: 12 }}>
                {muscle.latinName}
              </div>

              <div className="info-block">
                <div className="info-lbl">Origin & Insertion</div>
                <p className="info-txt"><strong>Origin:</strong> {muscle.origin}</p>
                <p className="info-txt" style={{ marginTop: 4 }}><strong>Insertion:</strong> {muscle.insertion}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Action & Movement</div>
                <p className="info-txt">{muscle.action}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Innervation</div>
                <p className="info-txt" style={{ color: 'var(--accent-nerve)' }}>{muscle.innervation}</p>
              </div>
              {muscle.clinicalNote && (
                <div className="info-block">
                  <div className="info-lbl">Clinical Relevance</div>
                  <p className="info-txt" style={{ color: '#E57373' }}>{muscle.clinicalNote}</p>
                </div>
              )}

              <div className="panel-actions">
                <button className="panel-btn primary" onClick={() => applyLayerPreset('musculoskeletal')}>
                  💪 Isolate Musculature
                </button>
              </div>
            </div>
          )}

          {/* NERVE INFO */}
          {nerve && !organ && !bone && !muscle && (
            <div className="info-panel">
              <button className="close-btn" onClick={deselectAll}>✕</button>
              <span className="sys-badge" style={{ color: '#EDE8C0', borderColor: 'rgba(237,232,192,0.4)' }}>
                {nerve.category ?? 'Nerve Pathway'}
              </span>
              <div className="organ-icon-big">⚡</div>
              <h2 className="organ-title">{nerve.name}</h2>
              {nerve.function && (
                <div className="info-block">
                  <div className="info-lbl">Neural Function</div>
                  <p className="info-txt">{nerve.function}</p>
                </div>
              )}
              {nerve.suppliedOrgans?.length > 0 && (
                <div className="info-block">
                  <div className="info-lbl">Supplied Visceral Targets</div>
                  <p className="info-txt" style={{ color: 'var(--accent-nerve)' }}>
                    {nerve.suppliedOrgans.join(', ')}
                  </p>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Floating Hover Tooltip */}
      {hoveredLabel && (
        <div
          className="tooltip"
          style={{ left: tooltipPos.x + 14, top: tooltipPos.y - 10, pointerEvents: 'none' }}
        >
          {hoveredLabel}
        </div>
      )}
    </>
  );
}
