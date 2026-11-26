import { createContext, useContext, useRef, useState, useEffect, useCallback } from 'react';
import organData  from '../data/organs.json';
import nerveData  from '../data/nerves.json';

const AnatomyContext = createContext(null);
export const useAnatomy = () => useContext(AnatomyContext);

export function AnatomyProvider({ children }) {
  /* ── Three.js instance refs ───────────────────────────────────────────── */
  const sceneRef      = useRef(null);
  const controlsRef   = useRef(null);
  const nervesRef     = useRef(null);
  const simEngineRef  = useRef(null);
  const internalRef   = useRef(null);   // InternalAnatomy manager
  const connectedRef  = useRef(null);   // ConnectedSystems manager

  /* ── UI state ─────────────────────────────────────────────────────────── */
  const [isLoaded,      setIsLoaded]      = useState(false);
  const [fps,           setFps]           = useState(0);
  const [selectedOrgan, setSelectedOrgan] = useState(null);
  const [selectedNerve, setSelectedNerve] = useState(null);
  const [hoveredLabel,  setHoveredLabel]  = useState(null);
  const [pageMode,      setPageMode]      = useState('welcome');
  const [layers, setLayers] = useState({
    skin: true, skeleton: false, organs: true, nerves: true, circulatory: false,
  });
  const [xrayMode,  setXrayMode]  = useState(false);
  const [bioAnim,   setBioAnim]   = useState(true);
  const [simState,  setSimState]  = useState({
    playing: false, step: 0, totalSteps: 0, speed: 1,
    label: '', detail: '', organId: null,
  });
  const [connectedScenario, setConnectedScenario] = useState(null);

  /* ── Callbacks wired from ThreeCanvas into React state ───────────────── */
  const onOrganSelected = useCallback((organId) => {
    setSelectedOrgan(organId);
    setSelectedNerve(null);
  }, []);

  const onNerveSelected = useCallback((nerveId) => {
    setSelectedNerve(nerveId);
  }, []);

  const onOrganHovered = useCallback((organId) => {
    if (organId) {
      const o = organData.find(x => x.id === organId);
      setHoveredLabel(o?.name ?? organId);
    } else {
      setHoveredLabel(null);
    }
  }, []);

  const onOrganDeselected = useCallback(() => {
    setSelectedOrgan(null);
    setSelectedNerve(null);
    setHoveredLabel(null);
  }, []);

  /* ── Layer sync to SceneManager ──────────────────────────────────────── */
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setLayer('skin',        layers.skin);
    scene.setLayer('skeleton',    layers.skeleton);
    scene.setLayer('organs',      layers.organs);
    scene.setLayer('nerves',      layers.nerves);
    scene.setLayer('circulatory', layers.circulatory);
  }, [layers]);

  useEffect(() => { sceneRef.current?.setXRayMode(xrayMode); }, [xrayMode]);
  useEffect(() => { sceneRef.current?.setBioAnim(bioAnim);   }, [bioAnim]);

  const value = {
    /* data */
    organData, nerveData,
    /* refs */
    sceneRef, controlsRef, nervesRef, simEngineRef, internalRef, connectedRef,
    /* state */
    isLoaded, setIsLoaded,
    fps, setFps,
    selectedOrgan, setSelectedOrgan,
    selectedNerve, setSelectedNerve,
    hoveredLabel, setHoveredLabel,
    pageMode, setPageMode,
    layers, setLayers,
    xrayMode, setXrayMode,
    bioAnim, setBioAnim,
    simState, setSimState,
    connectedScenario, setConnectedScenario,
    /* callbacks */
    onOrganSelected, onNerveSelected, onOrganHovered, onOrganDeselected,
  };

  return (
    <AnatomyContext.Provider value={value}>
      {children}
    </AnatomyContext.Provider>
  );
}
