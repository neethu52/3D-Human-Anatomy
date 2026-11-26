import { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAnatomy } from '../context/AnatomyContext.jsx';

export default function SimulationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { organData, sceneRef, simEngineRef, setSelectedOrgan, simState, setSimState } = useAnatomy();

  const organ = organData.find(o => o.id === id);

  useEffect(() => {
    if (!organ || !sceneRef.current) return;
    setSelectedOrgan(id);
    sceneRef.current.setPageMode?.('simulation');
    sceneRef.current.isolateOrgan?.(id);

    if (simEngineRef.current) {
      simEngineRef.current.load(id);
      setSimState({
        playing: false, step: 0,
        totalSteps: organ.simulation?.totalSteps ?? 0,
        speed: 1,
        label: organ.simulation?.steps?.[0]?.label ?? '',
        detail: organ.simulation?.steps?.[0]?.detail ?? '',
        organId: id,
      });
    }
    return () => { simEngineRef.current?.pause?.(); };
  }, [id, organ, sceneRef, simEngineRef, setSelectedOrgan, setSimState]);

  if (!organ) return <div style={{ padding: 40 }}>Organ not found.</div>;

  const sim = organ.simulation;
  const steps = sim?.steps ?? [];
  const currentStep = steps[simState.step] ?? steps[0];
  const progress = simState.totalSteps > 0
    ? (simState.step / (simState.totalSteps - 1)) * 100
    : 0;

  function play()    { simEngineRef.current?.play();    setSimState(s => ({ ...s, playing: true })); }
  function pause()   { simEngineRef.current?.pause();   setSimState(s => ({ ...s, playing: false })); }
  function restart() { simEngineRef.current?.restart(); setSimState(s => ({ ...s, step: 0, playing: false, label: steps[0]?.label ?? '', detail: steps[0]?.detail ?? '' })); }
  function setSpeed(sp) { simEngineRef.current?.setSpeed(sp); setSimState(s => ({ ...s, speed: sp })); }

  function prevStep() {
    const n = Math.max(0, simState.step - 1);
    simEngineRef.current?.seekTo(n);
    setSimState(s => ({ ...s, step: n, label: steps[n]?.label ?? '', detail: steps[n]?.detail ?? '' }));
  }
  function nextStep() {
    const n = Math.min(simState.totalSteps - 1, simState.step + 1);
    simEngineRef.current?.seekTo(n);
    setSimState(s => ({ ...s, step: n, label: steps[n]?.label ?? '', detail: steps[n]?.detail ?? '' }));
  }

  return (
    <div className="sim-layout">
      {/* Step info panel */}
      <aside className="sim-step-panel">
        <button className="show-all-btn" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(`/organ/${id}`)}>
          ← {organ.name}
        </button>

        <div>
          <div className="info-lbl" style={{ marginBottom: 6 }}>Simulation</div>
          <div style={{ font: '600 13px var(--font-brand)', color: 'var(--accent)', letterSpacing: '.04em' }}>
            {sim?.name}
          </div>
        </div>

        <div>
          <div className="info-lbl">Step {simState.step + 1} of {simState.totalSteps}</div>
          <div className="step-heading" style={{ marginTop: 4 }}>{currentStep?.label}</div>
        </div>

        <div>
          <div className="info-lbl">What's happening</div>
          <p className="step-detail" style={{ marginTop: 4 }}>{currentStep?.detail}</p>
        </div>

        <div className="step-nav-btns">
          <button className="step-nav" onClick={prevStep} disabled={simState.step <= 0}>‹ Prev</button>
          <button className="step-nav" onClick={nextStep} disabled={simState.step >= simState.totalSteps - 1}>Next ›</button>
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <div className="info-lbl">All steps</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
            {steps.map((s, i) => (
              <button
                key={s.step}
                className={`step-nav ${i === simState.step ? 'active' : ''}`}
                style={{ textAlign: 'left', padding: '5px 8px', fontSize: 11, background: i === simState.step ? 'rgba(79,195,247,0.12)' : '', borderColor: i === simState.step ? 'var(--border-hi)' : '', color: i === simState.step ? 'var(--accent)' : '' }}
                onClick={() => {
                  simEngineRef.current?.seekTo(i);
                  setSimState(ss => ({ ...ss, step: i, label: s.label, detail: s.detail }));
                }}
              >
                {i + 1}. {s.label.slice(0, 36)}{s.label.length > 36 ? '…' : ''}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Controls bar at bottom */}
      <div className="sim-controls">
        <button className="sim-btn" onClick={restart} title="Restart">⟳</button>
        <button className="sim-btn" onClick={prevStep} title="Previous step">‹</button>
        <button className={`sim-btn play-btn`} onClick={simState.playing ? pause : play}>
          {simState.playing ? '⏸' : '▶'}
        </button>
        <button className="sim-btn" onClick={nextStep} title="Next step">›</button>

        <div className="sim-timeline">
          <div className="sim-step-label">{currentStep?.label}</div>
          <div className="sim-track" onClick={e => {
            const rect = e.currentTarget.getBoundingClientRect();
            const frac = (e.clientX - rect.left) / rect.width;
            const n = Math.round(frac * (simState.totalSteps - 1));
            simEngineRef.current?.seekTo(n);
            setSimState(s => ({ ...s, step: n, label: steps[n]?.label ?? '', detail: steps[n]?.detail ?? '' }));
          }}>
            <div className="sim-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="sim-step-counter">
          {simState.step + 1} / {simState.totalSteps}
        </div>

        <div className="sim-speed-btns">
          {[0.5, 1, 2].map(sp => (
            <button key={sp} className={`speed-btn ${simState.speed === sp ? 'active' : ''}`} onClick={() => setSpeed(sp)}>
              {sp}×
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
