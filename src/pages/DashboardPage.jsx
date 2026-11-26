import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAnatomy } from '../context/AnatomyContext.jsx';

const SYSTEM_COLORS = {
  cardiovascular: '#E74C3C', respiratory: '#3498DB',
  nervous: '#9B59B6', digestive: '#E67E22', urinary: '#F39C12',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    organData, nerveData,
    sceneRef, controlsRef, nervesRef,
    selectedOrgan, setSelectedOrgan,
    selectedNerve, setSelectedNerve,
    hoveredLabel,
    layers, setLayers,
    xrayMode, setXrayMode,
    bioAnim, setBioAnim,
  } = useAnatomy();

  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [sysFilter,  setSysFilter]  = useState('all');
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
    sceneRef.current?.selectOrgan(id);
    nervesRef.current?.highlightForOrgan(id);
  }

  function deselectAll() {
    setSelectedOrgan(null);
    setSelectedNerve(null);
    sceneRef.current?.showAllOrgans();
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

  /* Filter organs by system */
  const visibleOrgans = sysFilter === 'all'
    ? organData
    : organData.filter(o => o.system === sysFilter);

  const organ = organData.find(o => o.id === selectedOrgan);
  const nerve = nerveData.find(n => n.id === selectedNerve);

  /* Badge color for selected organ */
  const badgeColor = organ ? (SYSTEM_COLORS[organ.system] ?? 'var(--accent)') : 'var(--accent)';

  return (
    <>
      <div className="main-area">
        {/* ── Left sidebar ───────────────────────────────────────── */}
        <aside className="sidebar sidebar-left">
          {/* Organs */}
          <div className="sidebar-section">
            <div className="sidebar-heading">
              <span>Organs</span>
              <button className="show-all-btn" onClick={deselectAll}>Show All</button>
            </div>

            {/* System filter pills */}
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
              {['all','cardiovascular','respiratory','nervous','digestive','urinary'].map(s => (
                <button
                  key={s}
                  className={`sys-tab ${sysFilter === s ? 'active' : ''}`}
                  style={{ fontSize: 10, padding: '2px 7px' }}
                  onClick={() => { setSysFilter(s); sceneRef.current?.filterBySystem(s); }}
                >
                  {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1, 5)}
                </button>
              ))}
            </div>

            <ul className="organ-list" role="list">
              {visibleOrgans.map(o => (
                <li key={o.id}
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

          {/* Layers */}
          <div className="sidebar-section" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div className="sidebar-heading">Layers</div>
            <div className="layer-list">
              {[
                ['skin',        'Skin',           'skin-dot'],
                ['skeleton',    'Skeleton',        'skel-dot'],
                ['organs',      'Organs',          'organ-dot-l'],
                ['nerves',      'Nervous System',  'nerve-dot-l'],
                ['circulatory', 'Circulatory',     'circ-dot-l'],
              ].map(([key, lbl, dotCls]) => (
                <label key={key} className="layer-row">
                  <input
                    type="checkbox"
                    className="layer-cb"
                    checked={!!layers[key]}
                    disabled={key === 'circulatory'}
                    onChange={e => setLayers(l => ({ ...l, [key]: e.target.checked }))}
                  />
                  <span className={`layer-dot ${dotCls}`} />
                  <span className="layer-lbl">
                    {lbl}
                    {key === 'circulatory' && <span className="badge-soon"> soon</span>}
                  </span>
                </label>
              ))}
            </div>
            <div className="mode-btns">
              <button className={`mode-btn ${xrayMode ? 'active' : ''}`} onClick={() => setXrayMode(x => !x)}>
                🔬 X-Ray Mode
              </button>
              <button className={`mode-btn ${!bioAnim ? 'active' : ''}`} onClick={() => setBioAnim(a => !a)}>
                {bioAnim ? '⏸' : '▶'} {bioAnim ? 'Pause' : 'Resume'} Animations
              </button>
            </div>
          </div>

          {/* Camera presets */}
          <div className="sidebar-section">
            <div className="sidebar-heading">Camera</div>
            <div className="preset-grid">
              {['front','back','left','right'].map(a => (
                <button key={a} className="preset-btn" onClick={() => controlsRef.current?.setAngle(a)}>
                  {a.charAt(0).toUpperCase() + a.slice(1)}
                </button>
              ))}
              <button className="preset-btn span2" onClick={resetCamera}>↺ Reset View</button>
            </div>
            <div className="key-hints">
              <span>R Reset</span><span>H Body</span><span>Esc Clear</span>
            </div>
          </div>
        </aside>

        {/* ── Right sidebar — info ─────────────────────────────────── */}
        <aside className={`sidebar sidebar-right ${(organ || nerve) ? '' : 'hidden'}`}>
          {organ && (
            <div className="info-panel">
              <button className="close-btn" onClick={deselectAll}>✕</button>

              <span className="sys-badge" style={{ color: badgeColor, borderColor: badgeColor + '55' }}>
                {organ.system}
              </span>
              <div className="organ-icon-big">{organ.icon}</div>
              <h2 className="organ-title">{organ.name}</h2>

              <div className="info-block">
                <div className="info-lbl">Function</div>
                <p className="info-txt">{organ.function}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Location</div>
                <p className="info-txt">{organ.location}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Description</div>
                <p className="info-txt">{organ.description}</p>
              </div>

              {organ.components && (
                <div className="info-block">
                  <div className="info-lbl">Internal Structures ({organ.components.length})</div>
                  <p className="info-txt" style={{ color: 'var(--accent-nerve)' }}>
                    {organ.components.slice(0, 4).map(c => c.name).join(' · ')}
                    {organ.components.length > 4 && ` + ${organ.components.length - 4} more`}
                  </p>
                </div>
              )}

              <div className="panel-actions">
                <button className="panel-btn primary" onClick={() => navigate(`/organ/${organ.id}`)}>
                  🔍 Explore Anatomy
                </button>
                <button className="panel-btn" onClick={() => navigate(`/sim/${organ.id}`)}>
                  ▶ Live Simulation
                </button>
              </div>
            </div>
          )}

          {nerve && !organ && (
            <div className="info-panel">
              <button className="close-btn" onClick={deselectAll}>✕</button>
              <span className="sys-badge" style={{ color: '#EDE8C0', borderColor: 'rgba(237,232,192,0.4)' }}>
                {nerve.category ?? 'Nerve'}
              </span>
              <div className="organ-icon-big">⚡</div>
              <h2 className="organ-title">{nerve.name}</h2>
              {nerve.function && (
                <div className="info-block">
                  <div className="info-lbl">Function</div>
                  <p className="info-txt">{nerve.function}</p>
                </div>
              )}
              {nerve.suppliedOrgans?.length > 0 && (
                <div className="info-block">
                  <div className="info-lbl">Organs Supplied</div>
                  <p className="info-txt" style={{ color: 'var(--accent-nerve)' }}>
                    {nerve.suppliedOrgans.join(', ')}
                  </p>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Hover tooltip */}
      {hoveredLabel && (
        <div
          className="tooltip"
          style={{ left: tooltipPos.x, top: tooltipPos.y, pointerEvents: 'none' }}
        >
          {hoveredLabel}
        </div>
      )}
    </>
  );
}
