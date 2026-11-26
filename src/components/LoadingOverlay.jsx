import { useState, useEffect } from 'react';
import { useAnatomy } from '../context/AnatomyContext.jsx';

export default function LoadingOverlay() {
  const { isLoaded } = useAnatomy();
  const [phase, setPhase] = useState('visible'); // visible → fading → gone

  useEffect(() => {
    if (!isLoaded) return;
    // Start fade after short settle
    const t1 = setTimeout(() => setPhase('fading'), 300);
    const t2 = setTimeout(() => setPhase('gone'),   900);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [isLoaded]);

  if (phase === 'gone') return null;

  return (
    <div className={`loading-overlay ${phase === 'fading' ? 'fade' : ''}`}>
      <div className="loading-content">
        <div className="dna-spinner" aria-hidden="true">
          <div className="helix-strand" />
          <div className="helix-strand d" />
        </div>
        <p className="load-title">AnatomiX <span className="accent">3D</span></p>
        <p className="load-sub">Building PBR materials…</p>
        <div className="load-bar-wrap">
          <div className="load-bar-track">
            <div className="load-bar-fill" style={{ width: isLoaded ? '100%' : '60%' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
