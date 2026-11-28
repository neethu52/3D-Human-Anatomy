import { createContext, useContext, useRef, useState, useEffect, useCallback } from 'react';
import organData   from '../data/organs.json';
import nerveData   from '../data/nerves.json';
import boneData    from '../data/bones.json';
import muscleData  from '../data/muscles.json';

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
  const [selectedOrgan,  setSelectedOrgan]  = useState(null);
  const [selectedNerve,  setSelectedNerve]  = useState(null);
  const [selectedBone,   setSelectedBone]   = useState(null);
  const [selectedMuscle, setSelectedMuscle] = useState(null);
  const [hoveredLabel,   setHoveredLabel]   = useState(null);
  const [pageMode,       setPageMode]       = useState('welcome');
  const [layers, setLayers] = useState({
    skin: true,
    muscular: false,
    skeletal: false,
    nervous: true,
    circulatory: true,
    respiratory: true,
    digestive: true,
    urinary: true,
  });
  const [bloodState, setBloodState] = useState({
    playing: true,
    speed: 1.0,
    filter: 'all', // 'all' | 'arteries' | 'veins' | 'pulmonary' | 'systemic'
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
    setSelectedBone(null);
    setSelectedMuscle(null);
  }, []);

  const onNerveSelected = useCallback((nerveId) => {
    setSelectedNerve(nerveId);
    setSelectedOrgan(null);
    setSelectedBone(null);
    setSelectedMuscle(null);
  }, []);

  const onBoneSelected = useCallback((boneId) => {
    setSelectedBone(boneId);
    setSelectedOrgan(null);
    setSelectedNerve(null);
    setSelectedMuscle(null);
    sceneRef.current?.selectBone?.(boneId);
  }, []);

  const onMuscleSelected = useCallback((muscleId) => {
    setSelectedMuscle(muscleId);
    setSelectedOrgan(null);
    setSelectedNerve(null);
    setSelectedBone(null);
    sceneRef.current?.selectMuscle?.(muscleId);
  }, []);

  const onOrganHovered = useCallback((organId) => {
    if (organId) {
      const o = organData.find(x => x.id === organId);
      setHoveredLabel(o?.name ?? organId);
    } else {
      setHoveredLabel(null);
    }
  }, []);

  const onBoneHovered = useCallback((boneId) => {
    if (boneId) {
      const b = boneData.find(x => x.id === boneId);
      setHoveredLabel(b?.name ?? boneId);
    } else {
      setHoveredLabel(null);
    }
  }, []);

  const onMuscleHovered = useCallback((muscleId) => {
    if (muscleId) {
      const m = muscleData.find(x => x.id === muscleId);
      setHoveredLabel(m?.name ?? muscleId);
    } else {
      setHoveredLabel(null);
    }
  }, []);

  const onOrganDeselected = useCallback(() => {
    setSelectedOrgan(null);
    setSelectedNerve(null);
    setSelectedBone(null);
    setSelectedMuscle(null);
    setHoveredLabel(null);
  }, []);

  /* ── Layer sync to SceneManager ──────────────────────────────────────── */
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setLayer('skin',        layers.skin);
    scene.setLayer('skeleton',    layers.skeletal);
    scene.setLayer('muscles',     layers.muscular);
    scene.setLayer('nerves',      layers.nervous);
    scene.setLayer('circulatory', layers.circulatory);

    // Organ visceral systems
    for (const organ of organData) {
      if (organ.system === 'respiratory') scene.setOrganVisible(organ.id, !!layers.respiratory);
      if (organ.system === 'digestive')   scene.setOrganVisible(organ.id, !!layers.digestive);
      if (organ.system === 'urinary')     scene.setOrganVisible(organ.id, !!layers.urinary);
    }
  }, [layers]);

  useEffect(() => { sceneRef.current?.setXRayMode(xrayMode); }, [xrayMode]);
  useEffect(() => { sceneRef.current?.setBioAnim(bioAnim);   }, [bioAnim]);

  const value = {
    /* data */
    organData, nerveData, boneData, muscleData,
    /* refs */
    sceneRef, controlsRef, nervesRef, simEngineRef, internalRef, connectedRef,
    /* state */
    isLoaded, setIsLoaded,
    fps, setFps,
    selectedOrgan, setSelectedOrgan,
    selectedNerve, setSelectedNerve,
    selectedBone, setSelectedBone,
    selectedMuscle, setSelectedMuscle,
    hoveredLabel, setHoveredLabel,
    pageMode, setPageMode,
    layers, setLayers,
    xrayMode, setXrayMode,
    bioAnim, setBioAnim,
    bloodState, setBloodState,
    simState, setSimState,
    connectedScenario, setConnectedScenario,
    /* callbacks */
    onOrganSelected, onNerveSelected, onBoneSelected, onMuscleSelected,
    onOrganHovered, onBoneHovered, onMuscleHovered, onOrganDeselected,
  };

  return (
    <AnatomyContext.Provider value={value}>
      {children}
    </AnatomyContext.Provider>
  );
}
