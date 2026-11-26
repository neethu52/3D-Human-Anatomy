import { useNavigate } from 'react-router-dom';
import { useAnatomy } from '../context/AnatomyContext.jsx';

export default function WelcomePage() {
  const navigate = useNavigate();
  const { isLoaded } = useAnatomy();

  return (
    <div className="welcome-overlay">
      {/* Hero content */}
      <div className="welcome-top">
        <div>
          <div className="welcome-brand">
            Anatomy<span className="accent">X</span> <span className="accent">3D</span>
          </div>
          <div style={{ fontFamily: 'var(--font-brand)', fontSize: '12px', letterSpacing: '0.15em', color: 'var(--text-dim)', marginTop: '6px' }}>
            HUMAN ANATOMY VISUALIZER
          </div>
        </div>

        <p className="welcome-tagline">
          Explore the complete human body in 3D. Select any organ, examine its internal structures,
          and watch live biological simulations of how it works.
        </p>

        <div className="welcome-btns">
          <button className="btn-primary" onClick={() => navigate('/explore')} disabled={!isLoaded}>
            {isLoaded ? '🔬 Start Exploring' : '⏳ Loading…'}
          </button>
          <button className="btn-secondary" onClick={() => navigate('/connected')}>
            🔗 Body Systems
          </button>
        </div>

        <div className="welcome-features">
          {['6 Major Organs', 'Internal Anatomy', 'Live Simulations', 'Nervous System', 'Quiz Mode', 'PBR Lighting'].map(f => (
            <span key={f} className="feature-pill">{f}</span>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="welcome-footer" style={{ justifyContent: 'flex-end' }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--font-brand)', fontSize: '11px', color: 'var(--text-dim)', letterSpacing: '.1em' }}>POWERED BY</div>
            <div style={{ fontSize: '12px', color: 'var(--text-sec)' }}>Three.js · React · WebGL</div>
          </div>
        </div>
      </div>

      {/* Scroll hint */}
      <div className="welcome-scroll" style={{ color: 'var(--text-dim)', fontSize: '10px', position: 'absolute', bottom: '90px', right: '48px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
        <span style={{ fontSize: '20px' }}>↓</span>
        <span>Drag to rotate</span>
      </div>
    </div>
  );
}
