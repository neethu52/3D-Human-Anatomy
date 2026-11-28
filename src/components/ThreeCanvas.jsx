import { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { useAnatomy } from '../context/AnatomyContext.jsx';
import { SceneManager }    from '../three/SceneManager.js';
import { NervesManager }   from '../three/NervesManager.js';
import { ControlsManager } from '../three/ControlsManager.js';
import { MaterialFactory } from '../three/MaterialFactory.js';
import { SimulationEngine }  from '../three/SimulationEngine.js';
import { ConnectedSystems }  from '../three/ConnectedSystems.js';
import { InternalAnatomy }   from '../three/InternalAnatomy.js';

export default function ThreeCanvas() {
  const canvasRef   = useRef(null);
  const initDone    = useRef(false);

  const {
    organData, nerveData,
    sceneRef, controlsRef, nervesRef, simEngineRef, internalRef, connectedRef,
    setIsLoaded, setFps, setSimState,
    onOrganSelected, onNerveSelected, onBoneSelected, onMuscleSelected,
    onOrganHovered, onBoneHovered, onMuscleHovered, onOrganDeselected,
  } = useAnatomy();

  const handleMouseMove = useCallback((e) => {
    const ctrl = controlsRef.current;
    if (ctrl) ctrl.onMouseMove?.(e);
  }, [controlsRef]);

  const handleMouseLeave = useCallback(() => {
    onOrganHovered(null);
  }, [onOrganHovered]);

  useEffect(() => {
    if (!canvasRef.current || initDone.current || !organData.length) return;
    initDone.current = true;

    const canvas = canvasRef.current;
    const lm = new THREE.LoadingManager();
    const mf = new MaterialFactory(lm);

    const scene = new SceneManager(canvas, organData, lm, mf);

    scene.populate().then(() => {
      /* Nerves */
      const nerves = new NervesManager(scene, nerveData);
      nerves.build();

      /* Controls */
      const controls = new ControlsManager(scene);
      controls.setNervesManager(nerves);

      /* Wire callbacks */
      controls.onOrganSelected   = onOrganSelected;
      controls.onOrganHovered    = onOrganHovered;
      controls.onOrganDeselected = onOrganDeselected;
      controls.onNerveSelected   = onNerveSelected;
      controls.onNerveHovered    = (nId) => {};   // tooltip via onOrganHovered pattern
      controls.onBoneSelected    = onBoneSelected;
      controls.onBoneHovered     = onBoneHovered;
      controls.onMuscleSelected  = onMuscleSelected;
      controls.onMuscleHovered   = onMuscleHovered;

      /* Simulation engine */
      const simEng = new SimulationEngine(scene, organData);
      simEng.onStep = (info) => setSimState(prev => ({ ...prev, ...info }));

      /* Connected systems */
      const conn = new ConnectedSystems(scene, nerves);

      /* Internal anatomy manager */
      const internal = new InternalAnatomy(scene);
      scene.internalAnatomy = internal;

      /* Store refs */
      sceneRef.current     = scene;
      nervesRef.current    = nerves;
      controlsRef.current  = controls;
      simEngineRef.current = simEng;
      connectedRef.current = conn;
      internalRef.current  = internal;

      /* FPS tracking */
      scene.onFps = (f) => setFps(f);

      /* Start render loop */
      scene.start(nerves, simEng, conn);
      setIsLoaded(true);
    }).catch(err => {
      console.error('Scene init failed:', err);
      setIsLoaded(true); // unhide UI even on error
    });
  }, [organData]);   // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <canvas
      ref={canvasRef}
      id="three-canvas"
      style={{ display: 'block', width: '100%', height: '100%' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    />
  );
}
