import { useEffect, useState } from 'react';
import { useAnatomy } from '../context/AnatomyContext.jsx';

const SCENARIOS = [
  {
    id: 'oxygen',
    label: '🫁 Oxygen Circulation',
    organs: ['left_lung','right_lung','heart'],
    steps: [
      { n: 1, label: 'Lungs receive air', detail: 'The diaphragm contracts, the lungs expand, and 500 mL of air (tidal volume) flows in with each breath. Oxygen content of inhaled air is ~21%.' },
      { n: 2, label: 'O₂ enters blood via alveoli', detail: 'Across 70 m² of alveolar surface, O₂ diffuses down its pressure gradient into pulmonary capillaries. Haemoglobin in red blood cells binds 4 O₂ molecules, turning the blood bright red.' },
      { n: 3, label: 'Oxygenated blood returns to heart', detail: 'Four pulmonary veins carry bright red, oxygenated blood back to the left atrium. The heart now has freshly oxygenated blood ready to pump.' },
      { n: 4, label: 'Heart pumps to body', detail: 'The left ventricle contracts with ~120 mmHg pressure, ejecting blood into the aorta. The heart beats ~72 times/min, maintaining continuous circulation.' },
      { n: 5, label: 'O₂ delivered to tissues', detail: 'As blood passes through capillaries in muscles and organs, O₂ dissociates from haemoglobin (driven by low local O₂ and high CO₂) and diffuses into cells for aerobic respiration.' },
    ],
  },
  {
    id: 'digestion',
    label: '🫃 Food Digestion',
    organs: ['stomach','small_intestine','large_intestine','liver'],
    steps: [
      { n: 1, label: 'Food enters digestive system', detail: 'Swallowed food passes through the oesophagus into the stomach. Gastric glands secrete HCl and pepsinogen, beginning protein digestion. Peristalsis churns food into chyme.' },
      { n: 2, label: 'Small intestine absorbs nutrients', detail: 'Chyme enters the duodenum. Bile from liver emulsifies fats; pancreatic enzymes complete digestion. The 200 m² villus surface absorbs glucose, amino acids, and fatty acids.' },
      { n: 3, label: 'Nutrients enter blood', detail: 'Glucose and amino acids enter blood capillaries in the villi, flowing through the portal vein to the liver. Fatty acids enter lacteals and travel via the lymphatic system.' },
      { n: 4, label: 'Liver processes nutrients', detail: 'The liver converts excess glucose to glycogen (storage), processes amino acids, and produces plasma proteins. It also detoxifies substances and secretes bile for the next meal.' },
      { n: 5, label: 'Large intestine absorbs water', detail: 'Undigested material enters the colon, where 1.3-1.5 L of water is absorbed daily. Gut bacteria ferment fibre, producing short-chain fatty acids. Faeces form and are stored until defecation.' },
    ],
  },
  {
    id: 'brain',
    label: '🧠 Brain Coordination',
    organs: ['brain','left_kidney','heart'],
    steps: [
      { n: 1, label: 'Brain receives sensory input', detail: 'Sensory neurons carry signals from the body (touch, proprioception, pain) via the spinal cord to the thalamus, which routes them to the appropriate cortical area for processing.' },
      { n: 2, label: 'Brain processes signals', detail: 'The somatosensory cortex interprets sensation. The prefrontal cortex evaluates context and plans a response. The limbic system adds emotional colouring to the experience.' },
      { n: 3, label: 'Nerve signals travel to spinal cord', detail: 'Motor commands from the primary motor cortex descend via the corticospinal tract through the brainstem and spinal cord, synapsing with lower motor neurons at each segmental level.' },
      { n: 4, label: 'Autonomic regulation', detail: 'The hypothalamus continuously regulates heart rate, blood pressure and breathing via the autonomic nervous system. The vagus nerve carries parasympathetic commands to the heart, lungs and gut.' },
      { n: 5, label: 'Body responds', detail: 'Muscles contract, glands secrete, and the cardiovascular system adjusts. The cerebellum continuously monitors actual vs intended movement, correcting errors in real time via cerebellar cortex circuits.' },
    ],
  },
  {
    id: 'circulation',
    label: '🔄 Full Circulation',
    organs: ['heart','left_lung','right_lung','left_kidney','right_kidney','brain','small_intestine'],
    steps: [
      { n: 1, label: 'Deoxygenated blood enters heart (right side)', detail: 'Blood depleted of O₂ from systemic circulation returns via the superior and inferior vena cava into the right atrium, then passes through the tricuspid valve into the right ventricle.' },
      { n: 2, label: 'Blood pumped to lungs', detail: 'The right ventricle pumps blood through the pulmonary valve into the pulmonary trunk and pulmonary arteries. Blood circulates through the alveolar capillaries, gaining O₂ and losing CO₂.' },
      { n: 3, label: 'Oxygenated blood returns — left side pumps', detail: 'Oxygenated blood returns via pulmonary veins to the left atrium → left ventricle → aorta. This systemic circulation delivers O₂ to every organ and tissue.' },
      { n: 4, label: 'Organs receive O₂ and nutrients', detail: 'The brain receives 15-20% of cardiac output via the internal carotid and vertebral arteries. Kidneys receive 20-25% via the renal arteries to filter 180 L of blood/day.' },
      { n: 5, label: 'Waste removed — cycle repeats', detail: 'Kidneys filter metabolic waste (urea, creatinine) into urine. CO₂ from tissues is carried to the lungs as bicarbonate. The cycle completes in ~1 minute at rest, indefinitely sustaining life.' },
    ],
  },
];

export default function ConnectedSystemsPage() {
  const { sceneRef, nervesRef, connectedRef } = useAnatomy();
  const [active, setActive]       = useState(null);
  const [stepIdx, setStepIdx]     = useState(0);

  useEffect(() => {
    sceneRef.current?.setPageMode?.('connected');
    sceneRef.current?.showAllOrgans?.();
    return () => {
      connectedRef.current?.stop?.();
    };
  }, [sceneRef, connectedRef]);

  function launchScenario(sc) {
    setActive(sc);
    setStepIdx(0);
    sceneRef.current?.showAllOrgans?.();
    // Highlight scenario organs
    sc.organs.forEach(oid => sceneRef.current?.highlightOrgan?.(oid));
    connectedRef.current?.run?.(sc.id, sc.organs);
  }

  function stop() {
    setActive(null);
    sceneRef.current?.showAllOrgans?.();
    nervesRef.current?.deselectAll?.();
    connectedRef.current?.stop?.();
  }

  const curStep = active?.steps?.[stepIdx];

  return (
    <div className="connected-wrap">
      {/* Scenario selector */}
      <div className="scenario-bar">
        <span style={{ fontSize: 11, color: 'var(--text-dim)', fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', marginRight: 4 }}>
          Scenario:
        </span>
        {SCENARIOS.map(sc => (
          <button
            key={sc.id}
            className={`scenario-btn ${active?.id === sc.id ? 'active' : ''}`}
            onClick={() => active?.id === sc.id ? stop() : launchScenario(sc)}
          >
            {sc.label}
          </button>
        ))}
        {active && (
          <button className="scenario-btn" style={{ marginLeft: 'auto', color: 'var(--text-dim)' }} onClick={stop}>
            ✕ Stop
          </button>
        )}
      </div>

      {/* Step panel */}
      {active && (
        <div className="conn-step-panel">
          <div>
            <div className="info-lbl">Active Scenario</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)', marginTop: 4 }}>
              {active.label}
            </div>
          </div>

          <div>
            <div className="info-lbl">Organs Involved</div>
            <p className="info-txt" style={{ color: 'var(--accent-nerve)', marginTop: 4 }}>
              {active.organs.join(' · ')}
            </p>
          </div>

          <div>
            <div className="info-lbl">Step {stepIdx + 1} of {active.steps.length}</div>
            <div className="step-heading" style={{ marginTop: 4 }}>{curStep?.label}</div>
            <p className="step-detail" style={{ marginTop: 6 }}>{curStep?.detail}</p>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button className="step-nav" onClick={() => setStepIdx(i => Math.max(0, i - 1))} disabled={stepIdx === 0}>
              ‹ Prev
            </button>
            <button className="step-nav" onClick={() => setStepIdx(i => Math.min(active.steps.length - 1, i + 1))} disabled={stepIdx >= active.steps.length - 1}>
              Next ›
            </button>
          </div>

          <div>
            <div className="info-lbl">All steps</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 6 }}>
              {active.steps.map((s, i) => (
                <button key={s.n}
                  className="step-nav"
                  style={{ textAlign: 'left', fontSize: 10, padding: '4px 8px', background: i === stepIdx ? 'rgba(79,195,247,0.12)' : '', color: i === stepIdx ? 'var(--accent)' : '' }}
                  onClick={() => setStepIdx(i)}
                >
                  {i + 1}. {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!active && (
        <div style={{ position: 'absolute', bottom: '40%', left: '50%', transform: 'translate(-50%,50%)', textAlign: 'center', pointerEvents: 'none' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔗</div>
          <div style={{ color: 'var(--text-sec)', fontSize: 14 }}>Select a scenario above to see how organs work together</div>
        </div>
      )}
    </div>
  );
}
