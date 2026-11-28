import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAnatomy } from '../context/AnatomyContext.jsx';

const SYSTEMS = [
  { id: 'all',           label: 'All Systems' },
  { id: 'cardiovascular',label: '❤ Cardio' },
  { id: 'respiratory',   label: '🫁 Respiratory' },
  { id: 'nervous',       label: '🧠 Nervous' },
  { id: 'digestive',     label: '🫃 Digestive' },
  { id: 'urinary',       label: '🫘 Urinary' },
];

export default function Topbar() {
  const navigate = useNavigate();
  const loc = useLocation();
  const {
    fps, sceneRef, controlsRef, nervesRef,
    xrayMode, setXrayMode, bioAnim, setBioAnim,
    setSelectedOrgan, setSelectedNerve,
    layers, setLayers,
  } = useAnatomy();

  const isExplore   = loc.pathname === '/explore';
  const isOrganPage = loc.pathname.startsWith('/organ');

  const [autoRotate, setAutoRotate] = useState(true);

  const fpsClass = fps >= 50 ? 'good' : fps >= 30 ? '' : 'low';

  function handleSystemFilter(sysId) {
    // filter organ list via scene
    sceneRef.current?.filterBySystem(sysId);
  }

  function handleReset() {
    controlsRef.current?.resetCamera();
    sceneRef.current?.showAllOrgans();
    nervesRef.current?.deselectAll();
    setSelectedOrgan(null);
    setSelectedNerve(null);
  }

  function toggleBody() {
    const v = sceneRef.current?.toggleBodyVisibility();
    setLayers(l => ({ ...l, skin: v ?? !l.skin }));
  }

  function handleAutoRotate() {
    const next = controlsRef.current?.toggleAutoRotate?.();
    if (next !== undefined) setAutoRotate(next);
  }

  function handleBloodToggle() {
    setLayers(l => ({ ...l, circulatory: !l.circulatory }));
  }

  return (
    <div className="topbar">
      {/* Brand */}
      <div className="topbar-brand" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
        <span className="brand-icon">🫀</span>
        <span className="brand-name">AnatomiX <span className="accent">3D</span></span>
      </div>

      {/* Nav links */}
      <div className="topbar-sep" />
      <nav style={{ display: 'flex', gap: 4 }}>
        {[
          ['/explore',   '🏠 Explore'],
          ['/connected', '🔗 Systems'],
        ].map(([path, label]) => (
          <button
            key={path}
            className={`sys-tab ${loc.pathname === path ? 'active' : ''}`}
            onClick={() => navigate(path)}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* System filter (only on dashboard) */}
      {isExplore && (
        <>
          <div className="topbar-sep" />
          <nav className="sys-tabs" aria-label="Body system filter">
            {SYSTEMS.map(s => (
              <button key={s.id} className="sys-tab" onClick={() => handleSystemFilter(s.id)}>
                {s.label}
              </button>
            ))}
          </nav>
        </>
      )}

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Actions */}
      <div className="topbar-actions">
        {(isExplore || isOrganPage) && (
          <button className={`action-btn ${layers.skin ? 'active' : ''}`} onClick={toggleBody} title="Toggle body (H)">
            👤 Body
          </button>
        )}
        <button className="action-btn" onClick={handleReset} title="Reset camera (R)">
          ↺ Reset
        </button>
        <button
          className={`action-btn ${autoRotate ? 'active' : ''}`}
          onClick={handleAutoRotate}
          title="360° Auto-Rotate"
        >
          🔄 Rotate
        </button>
        <button
          className={`action-btn ${layers.circulatory ? 'active' : ''}`}
          onClick={handleBloodToggle}
          title="Toggle blood circulation & vessels"
          style={{ color: layers.circulatory ? '#ff5566' : undefined }}
        >
          🩸 Blood
        </button>
        <button className={`action-btn ${xrayMode ? 'active' : ''}`} onClick={() => setXrayMode(x => !x)} title="X-Ray mode">
          🔬 X-Ray
        </button>
        <button className={`action-btn ${!bioAnim ? 'active' : ''}`} onClick={() => setBioAnim(a => !a)} title="Pause animations">
          {bioAnim ? '⏸' : '▶'} Anim
        </button>
        <div className={`fps ${fpsClass}`}>{fps || '—'} FPS</div>
      </div>
    </div>
  );
}
