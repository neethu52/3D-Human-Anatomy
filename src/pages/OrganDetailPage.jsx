import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAnatomy } from '../context/AnatomyContext.jsx';

export default function OrganDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { organData, sceneRef, nervesRef, internalRef, setSelectedOrgan } = useAnatomy();
  const [activeTab, setActiveTab] = useState('anatomy');
  const [selComp, setSelComp] = useState(null);

  const organ = organData.find(o => o.id === id);

  useEffect(() => {
    if (!organ || !sceneRef.current) return;
    setSelectedOrgan(id);
    sceneRef.current.setPageMode?.('detail');
    sceneRef.current.isolateOrgan?.(id);
    nervesRef.current?.highlightForOrgan(id);
    internalRef.current?.show?.(id);
    return () => {
      internalRef.current?.hide?.();
    };
  }, [id, organ, sceneRef, nervesRef, internalRef, setSelectedOrgan]);

  if (!organ) return (
    <div style={{ padding: 40, color: 'var(--text-sec)' }}>Organ not found. <button className="show-all-btn" onClick={() => navigate('/explore')}>← Back</button></div>
  );

  const comp = organ.components?.find(c => c.id === selComp);

  return (
    <div className="main-area">
      {/* Left — component list */}
      <aside className="sidebar sidebar-left">
        <div className="sidebar-section">
          <button className="show-all-btn" style={{ marginBottom: 10 }} onClick={() => navigate('/explore')}>
            ← Back
          </button>
          <div className="sidebar-heading">
            <span>{organ.icon} {organ.name}</span>
          </div>

          <div className="detail-tabs">
            {['anatomy','function','working'].map(t => (
              <button key={t} className={`detail-tab ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {activeTab === 'anatomy' && (
            <ul className="component-list" style={{ marginTop: 10 }}>
              {organ.components?.map(c => (
                <li
                  key={c.id}
                  className={`component-item ${selComp === c.id ? 'selected' : ''}`}
                  onClick={() => {
                    setSelComp(c.id);
                    sceneRef.current?.focusComponent?.(id, c.id);
                  }}
                >
                  <div className="comp-name">{c.icon} {c.name}</div>
                  <div className="comp-func">{c.function.slice(0, 70)}…</div>
                </li>
              ))}
            </ul>
          )}

          {activeTab === 'function' && (
            <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="info-block">
                <div className="info-lbl">Primary Function</div>
                <p className="info-txt">{organ.function}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Location</div>
                <p className="info-txt">{organ.location}</p>
              </div>
              <div className="info-block">
                <div className="info-lbl">Overview</div>
                <p className="info-txt">{organ.description}</p>
              </div>
            </div>
          )}

          {activeTab === 'working' && (
            <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p className="info-txt">
                {organ.simulation?.name} — {organ.simulation?.totalSteps} step simulation
              </p>
              {organ.simulation?.steps?.slice(0, 3).map(s => (
                <div key={s.step} className="info-block">
                  <div className="info-lbl">Step {s.step}</div>
                  <p className="info-txt">{s.label}</p>
                </div>
              ))}
              <button className="panel-btn primary" onClick={() => navigate(`/sim/${id}`)}>
                ▶ Launch Full Simulation
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Right — component detail */}
      <aside className={`sidebar sidebar-right ${comp ? '' : 'hidden'}`}>
        {comp && (
          <div className="info-panel">
            <button className="close-btn" onClick={() => setSelComp(null)}>✕</button>
            <div className="organ-icon-big">{comp.icon}</div>
            <h2 className="organ-title">{comp.name}</h2>
            <div className="info-block">
              <div className="info-lbl">Function</div>
              <p className="info-txt">{comp.function}</p>
            </div>
            <div className="info-block">
              <div className="info-lbl">Description</div>
              <p className="info-txt">{comp.description}</p>
            </div>
            <div className="panel-actions">
              <button className="panel-btn primary" onClick={() => navigate(`/sim/${id}`)}>
                ▶ Simulation
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
