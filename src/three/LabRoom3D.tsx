import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { IG, SLIDE3_FRESH_AND_CUT, SLIDE3_SOLUTIONS, SLIDE4_FUME_HOOD, TN, TOOL_RACK_1, TOOL_RACK_2, TOOL_RACK_3, WEIGHING_CRYSTALS } from "../data/chemistry";
import { MD, mdl } from "./models";
import {
  createBalanceLcdUpdater,
  createFumePanelUpdater,
  createSashBadgeUpdater,
  getCabinetLabelPlateTexture,
  getChoppingBoardWoodTexture,
  getDoorSignTexture,
  getFumeAirflowChevronTexture,
  getLabFloorTileTexture,
  getLabWallTileTexture,
  getStainlessSteelTexture,
} from "./labRoomTextures";
import {
  addStudioLighting,
  applyStudioEnvironment,
  disposeObject3D,
  enableShadows,
  getOptimalDpr,
  getShadowMapType,
  isCoarseMobile,
  isSoftwareGl,
} from "./studioEnv";
import { getEpoxyBenchTexture, getEpoxyRoughnessTexture, getWoodBumpTexture, getWoodGrainTexture } from "./textures";
import { SceneState } from "./Viewport3D";

export type LabRoomMode = "slide1_racks" | "slide2_bench" | "slide3_materials" | "slide4_fume_and_weigh";

export interface ProjectedRoomItem {
  k: string;
  xPct: number;
  yPct: number;
}

export interface LabRoom3DProps {
  mode: LabRoomMode;
  active?: boolean;
  // Slide 1
  openCab?: null | 1 | 2 | 3;
  zoomed?: boolean;
  placedKeys?: string[];
  // Slide 2
  washBottleOnBench?: boolean;
  onRackBottleAnchor?: (pos: { xPct: number; yPct: number } | null) => void;
  // Slide 3
  zoomFocus?: "all" | "left" | "top" | "cut";
  cuttingKey?: string | null;
  heldCutKey?: string | null;
  cutStage?: number;
  ovenPower?: boolean;
  ovenVacuum?: boolean;
  ovenDoorOpen?: boolean;
  ovenTempC?: number;
  ovenSampleKey?: string | null;
  ovenDrying?: boolean;
  // Slide 4
  inWeighRoom?: boolean;
  hoodZoomed?: boolean;
  fumeExhaustOn?: boolean;
  fumeSashCm?: number;
  scaleZoomed?: boolean;
  weighedKey?: string | null;
  displayMass?: number;
  wasteDiscarded?: number;
  mechSampleKey?: string | null;
  mechSampleMass?: number;
  mechTargetGrams?: number;
  // Shared
  expectedKey?: string | null;
  lockedKeys?: string[];
  interactive?: boolean;
  onTapItem?: (k: string, hitZone?: string) => void;
  onDoubleTapItem?: (k: string) => void;
  onLongPressItem?: (k: string) => void;
  onDragStartItem?: (k: string, clientX: number, clientY: number) => void;
  onDragMoveItem?: (clientX: number, clientY: number) => void;
  onDragEndItem?: (k: string, clientX: number, clientY: number, dropZone?: string) => void;
  onTapZone?: (zone: string) => void;
  onChangeFumeSashCm?: (cm: number) => void;
  onBlockedFumeSashOpen?: () => void;
  onBenchBounds?: (bounds: { topPct: number; bottomPct: number; leftPct: number; rightPct: number }) => void;
  className?: string;
}

const _v3 = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function buildNormalizedProp(
  k: string,
  targetH: number,
  camera: THREE.Camera,
  scene: THREE.Scene
): { group: THREE.Group; tk?: (t: number) => void } | null {
  const bKey = mdl(k);
  const builder = MD[bKey];
  if (!builder) return null;
  const it = IG[k];
  const group = new THREE.Group();
  const st: SceneState = {
    rx: 0,
    ry: 0,
    z: 1,
    drag: false,
    pr: {
      c: it?.c ?? "#bfe3ff",
      f: it?.f ?? "",
      q: it?.q ?? "",
      n: it?.n ?? k,
      k,
      kind: it?.kind,
      op: it?.op,
    },
  };
  const tk = builder(group, st, camera as THREE.PerspectiveCamera, scene) || undefined;
  if (tk) tk(0.25);

  if (bKey === "senter") group.rotation.set(0.08, -0.5, 0.14);
  else if (bKey === "termo") group.rotation.set(0.04, -0.2, -0.2);
  else group.rotation.y = -0.22;

  group.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(group);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const normScale = targetH / Math.max(rawSize.y, rawSize.x * 0.85, 0.42);
  group.scale.setScalar(normScale);
  group.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  const wrapper = new THREE.Group();
  group.position.set(-center.x, -scaledBox.min.y, -center.z);
  wrapper.add(group);
  return { group: wrapper, tk };
}

export const LabRoom3D: React.FC<LabRoom3DProps> = ({
  mode,
  active = true,
  openCab = null,
  zoomed = false,
  placedKeys = [],
  washBottleOnBench = false,
  onRackBottleAnchor,
  zoomFocus = "all",
  cuttingKey = null,
  heldCutKey = null,
  cutStage = 0,
  ovenPower = false,
  ovenVacuum = false,
  ovenDoorOpen = false,
  ovenTempC = 65,
  ovenSampleKey = null,
  ovenDrying = false,
  inWeighRoom = false,
  hoodZoomed = false,
  fumeExhaustOn = false,
  fumeSashCm = 0,
  scaleZoomed = false,
  weighedKey = null,
  displayMass = 0,
  wasteDiscarded = 0,
  mechSampleKey = null,
  mechSampleMass = 0,
  mechTargetGrams = 5,
  expectedKey = null,
  lockedKeys = [],
  interactive = true,
  onTapItem,
  onDoubleTapItem,
  onLongPressItem,
  onDragStartItem,
  onDragMoveItem,
  onDragEndItem,
  onTapZone,
  onChangeFumeSashCm,
  onBlockedFumeSashOpen,
  onBenchBounds,
  className = "",
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [mountWebGl, setMountWebGl] = useState(active);
  const [canvasReady, setCanvasReady] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [contextEpoch, setContextEpoch] = useState(0);
  const [labels, setLabels] = useState<ProjectedRoomItem[]>([]);
  const wakeRenderRef = useRef<(() => void) | null>(null);

  // Unmount inactive rooms immediately so mobile GPUs never hold two full-room WebGL contexts at once
  useEffect(() => {
    if (!active) {
      setMountWebGl(false);
      return;
    }
    if (mountWebGl) return;
    if (!isCoarseMobile) {
      setMountWebGl(true);
      return;
    }
    const id = window.setTimeout(() => setMountWebGl(true), 60);
    return () => window.clearTimeout(id);
  }, [active, mountWebGl]);

  useEffect(() => {
    if (active) {
      wakeRenderRef.current?.();
    }
  }, [
    active,
    openCab,
    zoomed,
    washBottleOnBench,
    zoomFocus,
    inWeighRoom,
    hoodZoomed,
    fumeExhaustOn,
    fumeSashCm,
    scaleZoomed,
    weighedKey,
    cuttingKey,
    cutStage,
  ]);

  // Mutable state ref for animation loop without tearing down WebGL
  const stateRef = useRef({
    active,
    openCab,
    zoomed,
    placedKeys,
    washBottleOnBench,
    onRackBottleAnchor,
    zoomFocus,
    cuttingKey,
    heldCutKey,
    cutStage,
    ovenPower,
    ovenVacuum,
    ovenDoorOpen,
    ovenTempC,
    ovenSampleKey,
    ovenDrying,
    inWeighRoom,
    hoodZoomed,
    fumeExhaustOn,
    fumeSashCm,
    scaleZoomed,
    weighedKey,
    displayMass,
    wasteDiscarded,
    mechSampleKey,
    mechSampleMass,
    mechTargetGrams,
    expectedKey,
    lockedKeys,
    onTapItem,
    onDoubleTapItem,
    onLongPressItem,
    onDragStartItem,
    onDragMoveItem,
    onDragEndItem,
    onTapZone,
    onChangeFumeSashCm,
    onBlockedFumeSashOpen,
    onBenchBounds,
    chopPulse: 0,
    wastePulse: 0,
  });

  const prevCutStageRef = useRef(cutStage);
  const prevWasteRef = useRef(wasteDiscarded);
  const fbLpTimerRef = useRef<number | null>(null);
  const fbLpTriggeredRef = useRef(false);
  const clearFbLp = () => {
    if (fbLpTimerRef.current !== null) {
      window.clearTimeout(fbLpTimerRef.current);
      fbLpTimerRef.current = null;
    }
  };
  useEffect(() => () => clearFbLp(), []);
  if (cutStage !== prevCutStageRef.current) {
    prevCutStageRef.current = cutStage;
    stateRef.current.chopPulse = 1;
  }
  if (wasteDiscarded !== prevWasteRef.current) {
    prevWasteRef.current = wasteDiscarded;
    stateRef.current.wastePulse = 1;
  }

  stateRef.current.active = active;
  stateRef.current.openCab = openCab;
  stateRef.current.zoomed = zoomed;
  stateRef.current.placedKeys = placedKeys;
  stateRef.current.washBottleOnBench = washBottleOnBench;
  stateRef.current.onRackBottleAnchor = onRackBottleAnchor;
  stateRef.current.zoomFocus = zoomFocus;
  stateRef.current.cuttingKey = cuttingKey;
  stateRef.current.heldCutKey = heldCutKey;
  stateRef.current.cutStage = cutStage;
  stateRef.current.ovenPower = ovenPower;
  stateRef.current.ovenVacuum = ovenVacuum;
  stateRef.current.ovenDoorOpen = ovenDoorOpen;
  stateRef.current.ovenTempC = ovenTempC;
  stateRef.current.ovenSampleKey = ovenSampleKey;
  stateRef.current.ovenDrying = ovenDrying;
  stateRef.current.inWeighRoom = inWeighRoom;
  stateRef.current.hoodZoomed = hoodZoomed;
  stateRef.current.fumeExhaustOn = fumeExhaustOn;
  stateRef.current.fumeSashCm = fumeSashCm;
  stateRef.current.scaleZoomed = scaleZoomed;
  stateRef.current.weighedKey = weighedKey;
  stateRef.current.displayMass = displayMass;
  stateRef.current.wasteDiscarded = wasteDiscarded;
  stateRef.current.mechSampleKey = mechSampleKey;
  stateRef.current.mechSampleMass = mechSampleMass;
  stateRef.current.mechTargetGrams = mechTargetGrams;
  stateRef.current.expectedKey = expectedKey;
  stateRef.current.lockedKeys = lockedKeys;
  stateRef.current.onTapItem = onTapItem;
  stateRef.current.onDoubleTapItem = onDoubleTapItem;
  stateRef.current.onLongPressItem = onLongPressItem;
  stateRef.current.onDragStartItem = onDragStartItem;
  stateRef.current.onDragMoveItem = onDragMoveItem;
  stateRef.current.onDragEndItem = onDragEndItem;
  stateRef.current.onTapZone = onTapZone;
  stateRef.current.onChangeFumeSashCm = onChangeFumeSashCm;
  stateRef.current.onBlockedFumeSashOpen = onBlockedFumeSashOpen;
  stateRef.current.onBenchBounds = onBenchBounds;

  useEffect(() => {
    if (!mountWebGl) return;
    const container = mountRef.current;
    if (!container) return;

    setCanvasReady(false);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isCoarseMobile,
        alpha: false,
        powerPreference: isCoarseMobile ? "default" : "high-performance",
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglLost(true);
      return;
    }

    setWebglLost(false);
    const w0 = Math.max(240, container.clientWidth || 360);
    const h0 = Math.max(200, container.clientHeight || 460);
    const useShadows = !isSoftwareGl && !isCoarseMobile;

    renderer.setPixelRatio(getOptimalDpr("high", isCoarseMobile));
    renderer.setSize(w0, h0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    if (useShadows) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = getShadowMapType();
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
    }

    const canvas = renderer.domElement;
    canvas.className = "w-full h-full block select-none transition-opacity duration-200 ease-out";
    canvas.style.opacity = "0";
    canvas.style.touchAction = interactive ? "none" : "auto";
    container.appendChild(canvas);

    const getAdaptiveFov = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      return aspect < 0.72 ? Math.min(64, 50 * Math.sqrt(0.72 / Math.max(0.45, aspect))) : 50;
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mode === "slide4_fume_and_weigh" ? 0xd4e5f3 : 0xdbeaf6);

    const camera = new THREE.PerspectiveCamera(getAdaptiveFov(w0, h0), w0 / h0, 0.1, 90);
    const disposeEnv = applyStudioEnvironment(renderer, scene);
    addStudioLighting(scene, useShadows, { bounds: 9, mapSize: isCoarseMobile ? 512 : 1024, keyPos: [4.2, 7.5, 7.5] });

    const root = new THREE.Group();
    scene.add(root);

    // Shared architectural materials
    const wallMat = new THREE.MeshStandardMaterial({
      map: getLabWallTileTexture(6, 4),
      roughness: 0.42,
      metalness: 0.04,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: getLabFloorTileTexture(6, 5),
      roughness: 0.55,
      metalness: 0.05,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      map: getStainlessSteelTexture(),
      roughness: 0.28,
      metalness: 0.78,
    });
    const slateFrameMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.42,
      metalness: 0.45,
    });
    const whiteCabMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.06,
    });
    const epoxyMat = new THREE.MeshStandardMaterial({
      map: getEpoxyBenchTexture(),
      roughnessMap: getEpoxyRoughnessTexture(),
      roughness: 0.36,
      metalness: 0.08,
    });
    const woodDarkMat = new THREE.MeshStandardMaterial({
      map: getWoodGrainTexture("dark"),
      bumpMap: getWoodBumpTexture("dark"),
      bumpScale: 0.02,
      roughness: 0.55,
    });
    const woodLightMat = new THREE.MeshStandardMaterial({
      map: getWoodGrainTexture("light"),
      bumpMap: getWoodBumpTexture("light"),
      bumpScale: 0.015,
      roughness: 0.5,
    });
    const glassMat =
      isSoftwareGl || isCoarseMobile
        ? new THREE.MeshPhongMaterial({
            color: 0xdbeafe,
            transparent: true,
            opacity: 0.28,
            specular: 0xffffff,
            shininess: 110,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        : new THREE.MeshPhysicalMaterial({
            color: 0xdcf0ff,
            transparent: true,
            opacity: 0.24,
            roughness: 0.06,
            metalness: 0.05,
            clearcoat: 1.0,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

    const hitMeshes: THREE.Mesh[] = [];
    const itemRings: Record<string, THREE.Mesh> = {};
    const itemGroups: Record<string, THREE.Object3D> = {};
    const anchors: { k: string; worldPos: THREE.Vector3; groupTag?: string }[] = [];
    const itemTks: ((t: number) => void)[] = [];

    // Helper to build standard tiled lab room shell with baseboard trim & ceiling LED strip
    const addLabShell = (w = 24, h = 11, d = 28, floorY = -2.8, wallZ = -3.6, offsetX = 0) => {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(offsetX, floorY, 3.0);
      floor.receiveShadow = true;

      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
      backWall.position.set(offsetX, floorY + h / 2, wallZ);
      backWall.receiveShadow = true;

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, 0.08), slateFrameMat);
      plinth.position.set(offsetX, floorY + 0.11, wallZ + 0.04);

      const ceiling = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 })
      );
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.set(offsetX, floorY + h, 3.0);

      const ledFixture = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(10, w * 0.45), 0.12, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 0.85 })
      );
      ledFixture.position.set(offsetX, floorY + h - 0.1, wallZ + 2.4);

      root.add(floor, backWall, plinth, ceiling, ledFixture);
    };

    // Animated scene refs per mode
    let doorL1: THREE.Group | null = null;
    let doorR1: THREE.Group | null = null;
    let doorL2: THREE.Group | null = null;
    let doorR2: THREE.Group | null = null;
    let doorL3: THREE.Group | null = null;
    let doorR3: THREE.Group | null = null;

    let knifeGroup: THREE.Group | null = null;
    let boardRing: THREE.Mesh | null = null;
    let ovenState: SceneState | null = null;
    const specimenMeshes: Record<string, { whole: THREE.Group; halves: THREE.Group; diced: THREE.Group }> = {};

    let sashGroup: THREE.Group | null = null;
    let sashGlassMesh: THREE.Mesh | null = null;
    let sashBadgeMeshRef: THREE.Mesh | null = null;
    let fumePanelUpdater: ReturnType<typeof createFumePanelUpdater> | null = null;
    let sashBadgeUpdater: ReturnType<typeof createSashBadgeUpdater> | null = null;
    let lastFumeSig = "";
    let fumeLedMesh: THREE.Mesh | null = null;
    let fumeAirflowTex: THREE.CanvasTexture | null = null;
    const fumeAirflowMeshes: THREE.Mesh[] = [];
    let weighDoorPivot: THREE.Group | null = null;
    let wasteLidPivot: THREE.Group | null = null;
    let frontGlassMesh: THREE.Mesh | null = null;
    let samplePile: THREE.Mesh | null = null;
    let balanceLcd: ReturnType<typeof createBalanceLcdUpdater> | null = null;
    let lastLcdKey = "";
    let mechBeamPivot: THREE.Group | null = null;
    let mechPanL: THREE.Group | null = null;
    let mechPanR: THREE.Group | null = null;
    let mechSampleMesh: THREE.Mesh | null = null;
    let rackWashBottleGroup: THREE.Group | null = null;
    let rackWashBottleWorld: THREE.Vector3 | null = null;

    // =========================================================================
    // MODE 1: SLIDE 1 — 3 DOUBLE-DOOR GLASS CABINETS + SIDE METAL LOCKER (42 TOOLS)
    // =========================================================================
    if (mode === "slide1_racks") {
      addLabShell(46, 14, 40, -2.7, -3.2, 0.05);

      // Left brushed-steel storage locker (positioned safely clear of Cabinet 1)
      const locker = new THREE.Group();
      const lockerBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 5.2, 1.25), steelMat);
      lockerBody.position.set(-5.9, -0.1, -2.35);
      const lockerDoorSeam = new THREE.Mesh(new THREE.BoxGeometry(1.12, 5.0, 0.04), steelMat);
      lockerDoorSeam.position.set(-5.9, -0.1, -1.72);
      const lockerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.08), slateFrameMat);
      lockerHandle.position.set(-5.45, 0.1, -1.68);
      const lockerBadge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.03), whiteCabMat);
      lockerBadge.position.set(-5.9, 1.85, -1.69);
      locker.add(lockerBody, lockerDoorSeam, lockerHandle, lockerBadge);
      root.add(locker);

      // Build Double-Door Glass Tool Cabinet helper
      const buildCabinet = (
        centerX: number,
        title: string,
        accentHex: string,
        keys: string[],
        cabIdx: 1 | 2 | 3
      ) => {
        const cabW = 3.2;
        const cabH = 5.45;
        const cabD = 1.25;
        const baseY = -2.65;
        const cabZ = -2.35;
        const cabGroup = new THREE.Group();
        cabGroup.position.set(centerX, baseY + cabH / 2, cabZ);
        root.add(cabGroup);

        // Overhead aluminum exhaust duct above cabinet
        const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 20), steelMat);
        duct.position.set(0, cabH / 2 + 1.05, -0.1);
        const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 20), slateFrameMat);
        flange.position.set(0, cabH / 2 + 0.06, -0.1);
        cabGroup.add(duct, flange);

        // Cabinet outer box shell (open front) + clickable zone for closed cabinet taps
        const back = new THREE.Mesh(new THREE.BoxGeometry(cabW, cabH, 0.12), whiteCabMat);
        back.position.z = -cabD / 2;
        back.userData.zone = `cab${cabIdx}`;
        hitMeshes.push(back);
        const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, cabH, cabD), slateFrameMat);
        sideL.position.x = -cabW / 2 + 0.07;
        const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.14, cabH, cabD), slateFrameMat);
        sideR.position.x = cabW / 2 - 0.07;
        const topP = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.16, cabD), slateFrameMat);
        topP.position.y = cabH / 2 - 0.08;
        const botP = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.18, cabD), slateFrameMat);
        botP.position.y = -cabH / 2 + 0.09;
        cabGroup.add(back, sideL, sideR, topP, botP);

        // 4 interior stainless/white feet
        [
          [-cabW / 2 + 0.2, -cabD / 2 + 0.2],
          [cabW / 2 - 0.2, -cabD / 2 + 0.2],
          [-cabW / 2 + 0.2, cabD / 2 - 0.2],
          [cabW / 2 - 0.2, cabD / 2 - 0.2],
        ].forEach(([fx, fz]) => {
          const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12), slateFrameMat);
          foot.position.set(fx, -cabH / 2 - 0.05, fz);
          cabGroup.add(foot);
        });

        // Header name plaque above top frame
        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(1.68, 0.42),
          new THREE.MeshBasicMaterial({ map: getCabinetLabelPlateTexture(title, accentHex) })
        );
        plate.position.set(0, cabH / 2 + 0.28, cabD / 2 + 0.02);
        plate.userData.zone = `cab${cabIdx}`;
        hitMeshes.push(plate);
        cabGroup.add(plate);

        // 5 interior horizontal shelves (rows 0..4 from top to bottom)
        const shelfLevels = [1.74, 0.78, -0.18, -1.14, -2.1];
        shelfLevels.forEach((sy) => {
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.28, 0.07, cabD - 0.18), whiteCabMat);
          shelf.position.set(0, sy, 0.02);
          cabGroup.add(shelf);
        });

        // Balanced shelf rows (up to 14 tools per cabinet: 3 + 3 + 3 + 3 + 2)
        const rowPlans: string[][] = [
          keys.slice(0, 3),
          keys.slice(3, 6),
          keys.slice(6, 9),
          keys.slice(9, 12),
          keys.slice(12, 15),
        ];

        rowPlans.forEach((rowKeys, row) => {
          const shelfTopY = shelfLevels[row] + 0.035;
          const countInRow = rowKeys.length;
          if (countInRow === 0) return;

          const spanX = countInRow === 1 ? 0 : countInRow === 2 ? 1.15 : 1.92;
          rowKeys.forEach((k, colIdx) => {
            const slotX = countInRow <= 1 ? 0 : -spanX / 2 + (colIdx * spanX) / (countInRow - 1);

            if (colIdx === 0) {
              const tray = new THREE.Mesh(
                new THREE.BoxGeometry(Math.max(1.55, spanX + 0.72), 0.05, 0.82),
                new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 })
              );
              tray.position.set(0, shelfTopY + 0.025, 0.06);
              cabGroup.add(tray);
            }

            const built = buildNormalizedProp(k, 0.65, camera, scene);
            if (!built) return;
            built.group.position.set(slotX, shelfTopY + 0.05, 0.08);
            cabGroup.add(built.group);
            itemGroups[k] = built.group;
            if (built.tk) itemTks.push(built.tk);

            const ring = new THREE.Mesh(
              new THREE.RingGeometry(0.24, 0.33, 22),
              new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(slotX, shelfTopY + 0.06, 0.08);
            ring.visible = false;
            cabGroup.add(ring);
            itemRings[k] = ring;

            const hm = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.78, 0.78), hitMat);
            hm.position.set(slotX, shelfTopY + 0.39, 0.12);
            hm.userData.itemKey = k;
            hm.userData.cabIdx = cabIdx;
            cabGroup.add(hm);
            hitMeshes.push(hm);

            anchors.push({
              k,
              worldPos: new THREE.Vector3(centerX + slotX, baseY + cabH / 2 + shelfTopY - 0.02, cabZ + 0.48),
              groupTag: `cab${cabIdx}`,
            });
          });
        });

        // Double hinged glass doors (Left & Right)
        const makeDoorHalf = (isLeft: boolean) => {
          const halfW = (cabW - 0.24) / 2;
          const doorH = cabH - 0.28;
          const pivot = new THREE.Group();
          const hingeX = isLeft ? -cabW / 2 + 0.12 : cabW / 2 - 0.12;
          pivot.position.set(hingeX, 0, cabD / 2);

          const dir = isLeft ? 1 : -1;
          const frameBorder = 0.11;

          const outerStile = new THREE.Mesh(new THREE.BoxGeometry(frameBorder, doorH, 0.07), slateFrameMat);
          outerStile.position.set(dir * (frameBorder / 2), 0, 0);
          const innerStile = new THREE.Mesh(new THREE.BoxGeometry(frameBorder, doorH, 0.07), slateFrameMat);
          innerStile.position.set(dir * (halfW - frameBorder / 2), 0, 0);
          const topRail = new THREE.Mesh(new THREE.BoxGeometry(halfW, frameBorder, 0.07), slateFrameMat);
          topRail.position.set(dir * (halfW / 2), doorH / 2 - frameBorder / 2, 0);
          const botRail = new THREE.Mesh(new THREE.BoxGeometry(halfW, frameBorder, 0.07), slateFrameMat);
          botRail.position.set(dir * (halfW / 2), -doorH / 2 + frameBorder / 2, 0);

          const pane = new THREE.Mesh(new THREE.PlaneGeometry(halfW - frameBorder * 2, doorH - frameBorder * 2), glassMat);
          pane.position.set(dir * (halfW / 2), 0, 0);
          pane.userData.zone = `cab${cabIdx}`;
          hitMeshes.push(pane);

          const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 12), steelMat);
          handle.position.set(dir * (halfW - frameBorder * 0.65), 0, 0.07);

          [-1.8, 0, 1.8].forEach((hy) => {
            const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.09), whiteCabMat);
            hinge.position.set(0, hy, 0.02);
            pivot.add(hinge);
          });

          pivot.add(outerStile, innerStile, topRail, botRail, pane, handle);
          cabGroup.add(pivot);
          return pivot;
        };

        const dL = makeDoorHalf(true);
        const dR = makeDoorHalf(false);
        return { dL, dR };
      };

      const c1 = buildCabinet(-3.45, "RAK 1 · WADAH & DASAR", "#0284c7", TOOL_RACK_1, 1);
      const c2 = buildCabinet(0.05, "RAK 2 · PENYANGGA & UKUR", "#0d9488", TOOL_RACK_2, 2);
      const c3 = buildCabinet(3.55, "RAK 3 · PEMANAS & OPTIK", "#7c3aed", TOOL_RACK_3, 3);
      doorL1 = c1.dL;
      doorR1 = c1.dR;
      doorL2 = c2.dL;
      doorR2 = c2.dR;
      doorL3 = c3.dL;
      doorR3 = c3.dR;
    }

    // =========================================================================
    // MODE 2: SLIDE 2 — MODERN 3D LAB BENCH ROOM (Ref Photo 19.40.13)
    // =========================================================================
    if (mode === "slide2_bench") {
      addLabShell(36, 12, 32, -2.9, -2.5, 0);

      // Soft front fill light so cabinets & floor behind bottom assistant bar stay bright and clean
      const frontFill = new THREE.PointLight(0xf0f9ff, 0.9, 18);
      frontFill.position.set(0, -0.5, 5.4);
      root.add(frontFill);

      // Extra-wide speckled black epoxy tabletop so users have plenty of room for all tools & vessels
      const benchTop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 4.45), epoxyMat);
      benchTop.position.set(0, -0.78, -0.1);
      benchTop.receiveShadow = true;
      root.add(benchTop);

      [-4.42, 4.42].forEach((ex) => {
        const edgeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 4.48), slateFrameMat);
        edgeTrim.position.set(ex, -0.78, -0.1);
        root.add(edgeTrim);
      });

      // Backsplash strip
      const backsplash = new THREE.Mesh(new THREE.BoxGeometry(8.84, 0.36, 0.12), epoxyMat);
      backsplash.position.set(0, -0.5, -2.28);
      root.add(backsplash);

      // White under-bench modular drawer cabinets with recessed black toe-kicks & casters
      for (let i = -2; i <= 2; i++) {
        const cx = i * 1.72;
        const mod = new THREE.Group();
        mod.position.set(cx, -1.78, -0.02);
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.75, 2.9), whiteCabMat);
        // 3 drawer faces
        [-0.5, 0.05, 0.58].forEach((dy) => {
          const face = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.45, 0.05), whiteCabMat);
          face.position.set(0, dy, 1.45);
          const pull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.06), slateFrameMat);
          pull.position.set(0, dy + 0.06, 1.49);
          mod.add(face, pull);
        });
        // Caster wheel accents at bottom
        [-0.62, 0.62].forEach((wx) => {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 12), slateFrameMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, -0.96, 1.22);
          mod.add(wheel);
        });
        mod.add(body);
        root.add(mod);
      }

      // Compact Lab Sink + Chrome Gooseneck Faucet tucked cleanly on far back-left corner of bench
      const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.68), slateFrameMat);
      sinkBasin.position.set(-2.52, -0.68, -1.82);
      const faucetPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.58, 12), steelMat);
      faucetPipe.position.set(-2.78, -0.38, -2.08);
      const faucetArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.03, 12, 24, Math.PI),
        steelMat
      );
      faucetArc.position.set(-2.63, -0.09, -2.08);
      root.add(sinkBasin, faucetPipe, faucetArc);

      // Upper Modular White Reagent Risers & Glass Cabinets centered cleanly above bench
      const upperPos = new THREE.Vector3(0.05, 0.84, -1.68);
      const upperFrame = new THREE.Group();
      upperFrame.position.copy(upperPos);
      const shelf1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.1, 0.85), whiteCabMat);
      shelf1.position.y = -0.35;
      const shelf2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.1, 0.85), whiteCabMat);
      shelf2.position.y = 0.5;
      [-2.75, 0, 2.75].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.85), whiteCabMat);
        post.position.set(px, 0.25, 0);
        upperFrame.add(post);
      });
      // Top glass-door cabinet row
      const topGlassCab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 0.84), glassMat);
      topGlassCab.position.y = 1.0;
      upperFrame.add(shelf1, shelf2, topGlassCab);

      // Glowing sky-blue Erlenmeyer & reagent bottles on upper open riser shelves (leaving x=0.72 clear for Botol Semprot)
      [-2.1, -1.4, -0.7, 1.5, 2.15].forEach((bx, idx) => {
        const bottle = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 0.42, 16),
          new THREE.MeshStandardMaterial({
            color: idx % 2 === 0 ? 0x38bdf8 : 0x60a5fa,
            transparent: true,
            opacity: 0.78,
            roughness: 0.15,
          })
        );
        bottle.position.set(bx, -0.1, 0.05);
        upperFrame.add(bottle);
      });

      // Dedicated coaster disc + Interactive 3D Botol Semprot Akuades on right bay of shelf1
      const washTray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.27, 0.025, 24),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 })
      );
      washTray.position.set(0.72, -0.29, 0.14);
      upperFrame.add(washTray);

      const builtWash = buildNormalizedProp("botol_semprot", 0.74, camera, scene);
      if (builtWash) {
        builtWash.group.position.set(0.72, -0.275, 0.14);
        builtWash.group.visible = !stateRef.current.washBottleOnBench;
        upperFrame.add(builtWash.group);
        rackWashBottleGroup = builtWash.group;
        if (builtWash.tk) itemTks.push(builtWash.tk);
      }
      rackWashBottleWorld = new THREE.Vector3(upperPos.x + 0.72, upperPos.y + 0.05, upperPos.z + 0.14);

      root.add(upperFrame);
    }

    // =========================================================================
    // MODE 3: SLIDE 3 — TALL SOLUTION RACK + UPPER SHELF + WOODEN CUTTING BENCH
    // =========================================================================
    if (mode === "slide3_materials") {
      addLabShell(38, 13, 34, -2.7, -3.2, 0);

      // LEFT: Tall 4-Shelf Reagent Cabinet
      const leftCab = new THREE.Group();
      leftCab.position.set(-2.2, -0.15, -1.9);
      root.add(leftCab);

      const lcW = 3.25;
      const lcH = 5.0;
      const lcD = 1.15;
      const lcBack = new THREE.Mesh(new THREE.BoxGeometry(lcW, lcH, 0.12), whiteCabMat);
      lcBack.position.z = -lcD / 2;
      lcBack.userData.zone = "left";
      hitMeshes.push(lcBack);
      const lcL = new THREE.Mesh(new THREE.BoxGeometry(0.14, lcH, lcD), slateFrameMat);
      lcL.position.x = -lcW / 2;
      const lcR = new THREE.Mesh(new THREE.BoxGeometry(0.14, lcH, lcD), slateFrameMat);
      lcR.position.x = lcW / 2;
      const lcTop = new THREE.Mesh(new THREE.BoxGeometry(lcW + 0.14, 0.16, lcD), slateFrameMat);
      lcTop.position.y = lcH / 2;
      const lcBot = new THREE.Mesh(new THREE.BoxGeometry(lcW + 0.14, 0.16, lcD), slateFrameMat);
      lcBot.position.y = -lcH / 2;
      leftCab.add(lcBack, lcL, lcR, lcTop, lcBot);

      const solLevels = [1.45, 0.35, -0.75, -1.85];
      solLevels.forEach((sy) => {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(lcW - 0.18, 0.08, lcD - 0.1), whiteCabMat);
        sh.position.set(0, sy, 0.02);
        leftCab.add(sh);
      });

      SLIDE3_SOLUTIONS.forEach((k, idx) => {
        const row = Math.min(3, Math.floor(idx / 4));
        const col = idx % 4;
        const slotX = -1.1 + col * 0.73;
        const shelfY = solLevels[row] + 0.04;
        const built = buildNormalizedProp(k, 0.72, camera, scene);
        if (!built) return;
        built.group.position.set(slotX, shelfY, 0.05);
        leftCab.add(built.group);
        itemGroups[k] = built.group;
        if (built.tk) itemTks.push(built.tk);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.22, 0.3, 20),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(slotX, shelfY + 0.01, 0.05);
        ring.visible = false;
        leftCab.add(ring);
        itemRings[k] = ring;

        const hm = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.9, 0.7), hitMat);
        hm.position.set(slotX, shelfY + 0.42, 0.08);
        hm.userData.itemKey = k;
        hm.userData.rackTag = "left";
        leftCab.add(hm);
        hitMeshes.push(hm);

        anchors.push({
          k,
          worldPos: new THREE.Vector3(-2.2 + slotX, -0.15 + shelfY - 0.04, -1.55),
          groupTag: "left",
        });
      });

      // UPPER RIGHT: Floating Wall Reagent & Fresh Produce Shelf
      const topShelfGroup = new THREE.Group();
      topShelfGroup.position.set(2.0, 1.35, -2.05);
      root.add(topShelfGroup);

      const topHitZone = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 0.16), hitMat);
      topHitZone.position.set(0, -0.45, -0.46);
      topHitZone.userData.zone = "top";
      hitMeshes.push(topHitZone);
      topShelfGroup.add(topHitZone);

      const wallPlank = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.05), whiteCabMat);
      topShelfGroup.add(wallPlank);
      [-1.4, 1.4].forEach((bx) => {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.65), slateFrameMat);
        bracket.position.set(bx, -0.28, -0.15);
        topShelfGroup.add(bracket);
      });

      SLIDE3_FRESH_AND_CUT.forEach((k, idx) => {
        const row = idx < 3 ? 0 : 1;
        const col = idx % 3;
        const slotX = -1.15 + col * 1.15;
        const shelfY = row === 0 ? 0.06 : -1.05;
        if (row === 1 && col === 0) {
          const lowerPlank = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.05), whiteCabMat);
          lowerPlank.position.set(0, -1.11, 0);
          topShelfGroup.add(lowerPlank);
        }

        const built = buildNormalizedProp(k, 0.76, camera, scene);
        if (!built) return;
        built.group.position.set(slotX, shelfY, 0.06);
        topShelfGroup.add(built.group);
        itemGroups[k] = built.group;
        if (built.tk) itemTks.push(built.tk);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.24, 0.34, 20),
          new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(slotX, shelfY + 0.01, 0.06);
        ring.visible = false;
        topShelfGroup.add(ring);
        itemRings[k] = ring;

        const hm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.9, 0.78), hitMat);
        hm.position.set(slotX, shelfY + 0.4, 0.12);
        hm.userData.itemKey = k;
        hm.userData.rackTag = "top";
        topShelfGroup.add(hm);
        hitMeshes.push(hm);

        anchors.push({
          k,
          worldPos: new THREE.Vector3(2.0 + slotX, 1.35 + shelfY - 0.05, -1.65),
          groupTag: "top",
        });
      });

      // LOWER RIGHT: Wooden Cutting Prep Table + Butcher Block + Active Specimen + Chef Knife + NANBEI Vacuum Drying Oven
      const cutBench = new THREE.Group();
      cutBench.position.set(2.0, -1.55, -1.25);
      root.add(cutBench);

      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.18, 2.15), woodDarkMat);
      tableTop.position.y = 0.2;
      tableTop.userData.zone = "cut";
      hitMeshes.push(tableTop);
      cutBench.add(tableTop);
      [-2.0, 2.0].forEach((lx) => {
        [-0.82, 0.82].forEach((lz) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), slateFrameMat);
          leg.position.set(lx, -0.52, lz);
          cutBench.add(leg);
        });
      });

      // Butcher Block Cutting Board (shifted left so Vacuum Oven sits comfortably on the right half)
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.09, 1.12),
        new THREE.MeshStandardMaterial({ map: getChoppingBoardWoodTexture(), roughness: 0.48 })
      );
      board.position.set(-0.85, 0.33, 0.15);
      board.userData.zone = "chop";
      hitMeshes.push(board);
      cutBench.add(board);

      boardRing = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.56, 28),
        new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      boardRing.rotation.x = -Math.PI / 2;
      boardRing.position.set(-0.98, 0.385, 0.15);
      boardRing.visible = false;
      cutBench.add(boardRing);

      // 3 Chopping Specimen Variations (kubis, kunyit, jeruk_nipis)
      (["kubis", "kunyit", "jeruk_nipis"] as const).forEach((sk) => {
        const specG = new THREE.Group();
        specG.position.set(-0.98, 0.38, 0.15);
        cutBench.add(specG);

        const whole = new THREE.Group();
        const halves = new THREE.Group();
        const diced = new THREE.Group();
        specG.add(whole, halves, diced);

        const color = sk === "kubis" ? 0x7c3aed : sk === "kunyit" ? 0xf59e0b : 0x84cc16;
        const innerColor = sk === "kubis" ? 0xc4b5fd : sk === "kunyit" ? 0xfbbf24 : 0xd9f99d;
        const matOut = new THREE.MeshStandardMaterial({ color, roughness: 0.42 });
        const matIn = new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.35 });

        if (sk === "kunyit") {
          const rootWhole = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.45, 8, 16), matOut);
          rootWhole.rotation.z = Math.PI / 2;
          rootWhole.position.y = 0.16;
          whole.add(rootWhole);
          [-0.18, 0.18].forEach((ox) => {
            const half = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 14), matIn);
            half.rotation.z = Math.PI / 2;
            half.position.set(ox, 0.15, 0);
            halves.add(half);
          });
          for (let i = 0; i < 6; i++) {
            const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14), matIn);
            sl.position.set(-0.32 + i * 0.13, 0.04, (i % 2) * 0.12 - 0.06);
            diced.add(sl);
          }
        } else {
          const r = sk === "kubis" ? 0.32 : 0.22;
          const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), matOut);
          sp.position.y = r;
          whole.add(sp);

          [-1, 1].forEach((side) => {
            const h = new THREE.Mesh(
              new THREE.SphereGeometry(r, 18, 14, 0, Math.PI),
              matIn
            );
            h.rotation.y = side > 0 ? 0 : Math.PI;
            h.position.set(side * 0.22, r * 0.85, 0);
            halves.add(h);
          });

          for (let i = 0; i < 8; i++) {
            const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.14), matIn);
            chunk.position.set(-0.35 + (i % 4) * 0.22, 0.06, i < 4 ? -0.1 : 0.12);
            chunk.rotation.y = i * 0.5;
            diced.add(chunk);
          }
        }

        const chopHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1.0), hitMat);
        chopHit.position.set(0, 0.3, 0);
        chopHit.userData.zone = "chop";
        specG.add(chopHit);
        hitMeshes.push(chopHit);

        specimenMeshes[sk] = { whole, halves, diced };
      });

      // Chef Knife right beside specimen
      knifeGroup = new THREE.Group();
      knifeGroup.position.set(-0.5, 0.65, 0.15);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.025), steelMat);
      blade.position.x = -0.34;
      const kHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.35, 12), woodLightMat);
      kHandle.rotation.z = Math.PI / 2;
      kHandle.position.x = 0.18;
      knifeGroup.add(blade, kHandle);
      knifeGroup.rotation.z = 0.32;
      cutBench.add(knifeGroup);

      // NANBEI Vacuum Drying Oven on the right side of the cutting bench (matches Reference Image 1)
      const ovenMount = new THREE.Group();
      ovenMount.position.set(1.16, 0.29, -0.05);
      ovenMount.rotation.y = -0.14;
      cutBench.add(ovenMount);

      const ovenRaw = new THREE.Group();
      ovenState = {
        rx: 0,
        ry: 0,
        z: 1,
        drag: false,
        pr: {
          c: "#7c3aed",
          f: "",
          q: "50 L",
          n: IG.oven?.n || "Oven Pengering Vakum",
          k: "oven",
          on: false,
          vacuumOn: false,
          doorOpen: false,
          tempC: 65,
          sampleKey: null,
        },
      };
      const ovenTk = MD.oven(ovenRaw, ovenState, camera as THREE.PerspectiveCamera, scene);
      if (ovenTk) itemTks.push(ovenTk);
      ovenRaw.updateMatrixWorld(true);
      const ovenBox = new THREE.Box3().setFromObject(ovenRaw);
      const ovenSize = new THREE.Vector3();
      ovenBox.getSize(ovenSize);
      const ovenScale = 1.48 / Math.max(ovenSize.y, 1);
      ovenRaw.scale.setScalar(ovenScale);
      ovenRaw.updateMatrixWorld(true);
      const ovenScaledBox = new THREE.Box3().setFromObject(ovenRaw);
      const ovenCenter = new THREE.Vector3();
      ovenScaledBox.getCenter(ovenCenter);
      ovenRaw.position.set(-ovenCenter.x, -ovenScaledBox.min.y, -ovenCenter.z);
      ovenMount.add(ovenRaw);

      const ovenHit = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.56, 1.42), hitMat);
      ovenHit.position.set(0, 0.78, 0);
      ovenHit.userData.itemKey = "oven";
      ovenHit.userData.zone = "oven";
      ovenHit.userData.rackTag = "cut";
      ovenMount.add(ovenHit);
      hitMeshes.push(ovenHit);

      anchors.push({
        k: "oven",
        worldPos: new THREE.Vector3(2.0 + 1.16, -1.55 + 0.29 + 1.56, -1.25 + 0.35),
        groupTag: "cut",
      });
    }

    // =========================================================================
    // MODE 4: SLIDE 4 — BILIK ASAM + DOOR -> RUANG PENIMBANGAN ANALITIK
    // =========================================================================
    if (mode === "slide4_fume_and_weigh") {
      addLabShell(50, 13, 34, -2.7, -3.2, 4.0);

      // Partition column dividing Bilik Asam room & Ruang Penimbangan doorway cleanly
      const dividerCol = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 1.8), whiteCabMat);
      dividerCol.position.set(4.5, 1.1, -2.25);
      root.add(dividerCol);

      // ---- ZONE A: BILIK ASAM (FUME HOOD) at x = -1.35 ----
      const hood = new THREE.Group();
      hood.position.set(-1.35, -2.7, -1.75);
      root.add(hood);

      const fW = 3.25;
      const fBaseH = 2.15;
      const fChamH = 2.45;
      const fD = 1.65;
      const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.15 });

      // Lower Base Cabinet (sky-blue & white like Ref Photo 19.40.13__1)
      const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(fW, fBaseH, fD), whiteCabMat);
      hoodBase.position.y = fBaseH / 2;
      const baseDoorL = new THREE.Mesh(new THREE.BoxGeometry(fW / 2 - 0.12, fBaseH - 0.25, 0.06), blueTrimMat);
      baseDoorL.position.set(-fW / 4, fBaseH / 2, fD / 2 + 0.02);
      const baseDoorR = new THREE.Mesh(new THREE.BoxGeometry(fW / 2 - 0.12, fBaseH - 0.25, 0.06), blueTrimMat);
      baseDoorR.position.set(fW / 4, fBaseH / 2, fD / 2 + 0.02);
      hood.add(hoodBase, baseDoorL, baseDoorR);

      // Black Epoxy Worksurface inside Fume Hood
      const hoodDeck = new THREE.Mesh(new THREE.BoxGeometry(fW + 0.12, 0.14, fD + 0.16), epoxyMat);
      hoodDeck.position.set(0, fBaseH + 0.07, 0.04);
      hood.add(hoodDeck);

      // Upper Chamber Side Walls & Back & Canopy Header
      const chamBot = fBaseH + 0.14;
      const chamBack = new THREE.Mesh(
        new THREE.BoxGeometry(fW - 0.16, fChamH, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 })
      );
      chamBack.position.set(0, chamBot + fChamH / 2, -fD / 2 + 0.07);
      const chamSideL = new THREE.Mesh(new THREE.BoxGeometry(0.18, fChamH, fD), whiteCabMat);
      chamSideL.position.set(-fW / 2 + 0.09, chamBot + fChamH / 2, 0);
      const chamSideR = new THREE.Mesh(new THREE.BoxGeometry(0.18, fChamH, fD), whiteCabMat);
      chamSideR.position.set(fW / 2 - 0.09, chamBot + fChamH / 2, 0);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(fW + 0.1, 0.72, fD + 0.08), blueTrimMat);
      canopy.position.set(0, chamBot + fChamH + 0.36, 0);
      const exhaustDuct = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.4, 20), steelMat);
      exhaustDuct.position.set(0, chamBot + fChamH + 1.5, -0.15);

      // Interactive Digital Exhaust Panel Texture on Canopy Front
      fumePanelUpdater = createFumePanelUpdater();
      fumePanelUpdater.update(stateRef.current.fumeExhaustOn, stateRef.current.fumeSashCm);
      const digitalPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(1.95, 0.48),
        new THREE.MeshBasicMaterial({ map: fumePanelUpdater.texture })
      );
      digitalPanel.position.set(0, chamBot + fChamH + 0.36, fD / 2 + 0.06);
      digitalPanel.userData.zone = "fume_exhaust";
      hitMeshes.push(digitalPanel);

      const canopyHit = new THREE.Mesh(new THREE.BoxGeometry(fW + 0.1, 0.72, 0.4), hitMat);
      canopyHit.position.set(0, chamBot + fChamH + 0.36, fD / 2 - 0.1);
      canopyHit.userData.zone = "fume_exhaust";
      hitMeshes.push(canopyHit);

      // 3D Status LED bulb on canopy front
      fumeLedMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 14, 14),
        new THREE.MeshStandardMaterial({
          color: stateRef.current.fumeExhaustOn ? 0x22c55e : 0xef4444,
          emissive: stateRef.current.fumeExhaustOn ? 0x10b981 : 0xdc2626,
          emissiveIntensity: 1.4,
          roughness: 0.2,
        })
      );
      fumeLedMesh.position.set(-1.18, chamBot + fChamH + 0.36, fD / 2 + 0.06);

      // Animated Upward Airflow Arrows (inside chamber + on chimney duct)
      fumeAirflowTex = getFumeAirflowChevronTexture();
      const airflowMat = new THREE.MeshBasicMaterial({
        map: fumeAirflowTex,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      [-0.78, 0, 0.78].forEach((ax) => {
        const flow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.18), airflowMat);
        flow.position.set(ax, chamBot + 1.52, 0.05);
        flow.visible = stateRef.current.fumeExhaustOn;
        hood.add(flow);
        fumeAirflowMeshes.push(flow);
      });
      const ductFlow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.75), airflowMat);
      ductFlow.position.set(0, chamBot + fChamH + 1.55, 0.21);
      ductFlow.visible = stateRef.current.fumeExhaustOn;
      hood.add(ductFlow);
      fumeAirflowMeshes.push(ductFlow);

      // Safe Sash Height Line Marker (exact 30 cm max safe limit matching sashBar at fumeSashCm = 30)
      const maxSafeSashBarY = 2.98 + (30 / 50) * 2.4 - 0.68; // 3.74 (= chamBot + 1.45)
      const safeMarkMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.75,
      });
      const safeMark = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.052, 0.14), safeMarkMat);
      safeMark.position.set(fW / 2 - 0.16, maxSafeSashBarY, fD / 2 - 0.02);
      const safeMarkL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.052, 0.14), safeMarkMat);
      safeMarkL.position.set(-fW / 2 + 0.16, maxSafeSashBarY, fD / 2 - 0.02);
      const safeLine = new THREE.Mesh(
        new THREE.BoxGeometry(fW - 0.36, 0.018, 0.014),
        new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.72 })
      );
      safeLine.position.set(0, maxSafeSashBarY, fD / 2 - 0.065);

      hood.add(chamBack, chamSideL, chamSideR, canopy, exhaustDuct, digitalPanel, canopyHit, fumeLedMesh, safeMark, safeMarkL, safeLine);

      // Warm amber interior point light inside Bilik Asam (matches glowing warm chamber in ref photo!)
      const hoodLight = new THREE.PointLight(0xfef08a, 1.35, 5.5);
      hoodLight.position.set(0, chamBot + fChamH - 0.25, 0.1);
      hood.add(hoodLight);

      // Sliding Transparent Glass Sash + Lower Blue Sash Grip Handle + Live Sash Height Badge
      sashGroup = new THREE.Group();
      sashGroup.position.set(0, chamBot + 0.75, fD / 2 - 0.05);
      sashGlassMesh = new THREE.Mesh(new THREE.PlaneGeometry(fW - 0.42, 1), glassMat);
      sashGlassMesh.scale.y = 2.44;
      sashGlassMesh.position.y = -0.68 + 1.22;
      const sashBar = new THREE.Mesh(new THREE.BoxGeometry(fW - 0.36, 0.09, 0.09), blueTrimMat);
      sashBar.position.y = -0.68;
      const sashHandle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.11), steelMat);
      sashHandle.position.set(0, -0.68, 0.07);

      sashBadgeUpdater = createSashBadgeUpdater();
      sashBadgeUpdater.update(stateRef.current.fumeExhaustOn, stateRef.current.fumeSashCm);
      sashBadgeMeshRef = new THREE.Mesh(
        new THREE.PlaneGeometry(2.38, 0.31),
        new THREE.MeshBasicMaterial({ map: sashBadgeUpdater.texture, transparent: true })
      );
      sashBadgeMeshRef.position.set(0, -0.34, 0.035);
      sashBadgeMeshRef.userData.zone = "sash_drag";
      hitMeshes.push(sashBadgeMeshRef);

      const sashGrabHit = new THREE.Mesh(new THREE.BoxGeometry(fW - 0.24, 0.3, 0.28), hitMat);
      sashGrabHit.position.set(0, -0.68, 0.08);
      sashGrabHit.userData.zone = "sash_drag";
      hitMeshes.push(sashGrabHit);

      sashGlassMesh.userData.zone = "hood";
      hitMeshes.push(sashGlassMesh);
      sashGroup.add(sashGlassMesh, sashBadgeMeshRef, sashBar, sashHandle, sashGrabHit);
      hood.add(sashGroup);

      // Tiered stand inside Bilik Asam holding 9 SLIDE4_FUME_HOOD acid/reagent bottles (staggered rows)
      const riser = new THREE.Mesh(new THREE.BoxGeometry(fW - 0.48, 0.28, 0.55), whiteCabMat);
      riser.position.set(0, chamBot + 0.14, -0.35);
      hood.add(riser);

      SLIDE4_FUME_HOOD.forEach((k, idx) => {
        const backRow = idx >= 5;
        const col = backRow ? idx - 5 : idx;
        const slotX = backRow ? -0.7875 + col * 0.525 : -1.05 + col * 0.525;
        const slotY = chamBot + (backRow ? 0.28 : 0.02);
        const slotZ = backRow ? -0.35 : 0.22;

        const built = buildNormalizedProp(k, 0.64, camera, scene);
        if (!built) return;
        built.group.position.set(slotX, slotY, slotZ);
        hood.add(built.group);
        itemGroups[k] = built.group;
        if (built.tk) itemTks.push(built.tk);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.18, 0.25, 18),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(slotX, slotY + 0.01, slotZ);
        ring.visible = false;
        hood.add(ring);
        itemRings[k] = ring;

        const hm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.82, 0.4), hitMat);
        hm.position.set(slotX, slotY + 0.41, slotZ);
        hm.userData.itemKey = k;
        hood.add(hm);
        hitMeshes.push(hm);

        anchors.push({
          k,
          worldPos: new THREE.Vector3(
            -1.35 + slotX,
            -2.7 + slotY + (backRow ? 0.76 : 0.68),
            -1.75 + slotZ
          ),
          groupTag: "hood",
        });
      });

      // Rolling lab stool in front-left of fume hood (like ref photo!)
      const stool = new THREE.Group();
      stool.position.set(-3.1, -2.7, -0.65);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 20), slateFrameMat);
      seat.position.y = 0.85;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 12), steelMat);
      stem.position.y = 0.45;
      const baseStar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.08, 12), slateFrameMat);
      baseStar.position.y = 0.08;
      stool.add(seat, stem, baseStar);
      root.add(stool);

      // ---- DOOR TO WEIGHING ROOM (RIGHT of Bilik Asam at x = 2.05) ----
      const doorFrame = new THREE.Group();
      doorFrame.position.set(2.05, -2.7, -2.45);
      root.add(doorFrame);

      const dW = 1.95;
      const dH = 4.65;
      const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.16, dH, 0.24), woodDarkMat);
      jambL.position.set(-dW / 2 - 0.08, dH / 2, 0);
      const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.16, dH, 0.24), woodDarkMat);
      jambR.position.set(dW / 2 + 0.08, dH / 2, 0);
      const jambTop = new THREE.Mesh(new THREE.BoxGeometry(dW + 0.32, 0.18, 0.26), woodDarkMat);
      jambTop.position.set(0, dH + 0.08, 0);
      doorFrame.add(jambL, jambR, jambTop);

      // Hinged Swinging Door Leaf
      weighDoorPivot = new THREE.Group();
      weighDoorPivot.position.set(-dW / 2, 0, 0);
      doorFrame.add(weighDoorPivot);

      const doorLeaf = new THREE.Mesh(
        new THREE.BoxGeometry(dW, dH, 0.1),
        new THREE.MeshStandardMaterial({
          map: getWoodGrainTexture("light"),
          color: 0xe6c396,
          roughness: 0.46,
        })
      );
      doorLeaf.position.set(dW / 2, dH / 2, 0);
      doorLeaf.userData.zone = "weigh_door";
      hitMeshes.push(doorLeaf);

      const doorSign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.45, 0.46),
        new THREE.MeshBasicMaterial({ map: getDoorSignTexture("RUANG PENIMBANGAN", "Padatan & Neraca") })
      );
      doorSign.position.set(dW / 2, dH - 0.85, 0.06);
      doorSign.userData.zone = "weigh_door";
      hitMeshes.push(doorSign);

      // Small observation glass window on door
      const doorWin = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.92), glassMat);
      doorWin.position.set(dW / 2, dH * 0.62, 0.06);

      // Brass/Gold Lever Knob
      const knobBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.22 }));
      knobBase.rotation.x = Math.PI / 2;
      knobBase.position.set(dW - 0.22, dH * 0.45, 0.07);
      const knobLever = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.07), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 }));
      knobLever.position.set(dW - 0.3, dH * 0.45, 0.11);

      weighDoorPivot.add(doorLeaf, doorSign, doorWin, knobBase, knobLever);

      // ---- ZONE B: RUANG PENIMBANGAN & PADATAN KRISTAL (placed cleanly at x = 11.5) ----
      const wrOriginX = 11.5;
      const weighRoom = new THREE.Group();
      weighRoom.position.set(wrOriginX, -2.7, -1.55);
      root.add(weighRoom);

      // Weighing Room Back Wall & Counter Bench (Sketch #2 layout!)
      const wrCounter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 2.2), epoxyMat);
      wrCounter.position.set(0, 2.32, 0);
      wrCounter.receiveShadow = true;
      weighRoom.add(wrCounter);

      // Under-bench Rack holding 16 WEIGHING_CRYSTALS (2 rows x 8 columns)
      const underBack = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 0.1), whiteCabMat);
      underBack.position.set(0, 1.15, -0.85);
      const midShelf = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.09, 1.65), whiteCabMat);
      midShelf.position.set(0, 1.24, 0.08);
      const botShelf = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.1, 1.65), slateFrameMat);
      botShelf.position.set(0, 0.16, 0.08);
      weighRoom.add(underBack, midShelf, botShelf);

      WEIGHING_CRYSTALS.forEach((k, idx) => {
        const row = idx < 8 ? 0 : 1;
        const col = idx % 8;
        const slotX = -2.85 + col * 0.81;
        const shelfY = row === 0 ? 1.29 : 0.21;

        const built = buildNormalizedProp(k, 0.68, camera, scene);
        if (!built) return;
        built.group.position.set(slotX, shelfY, 0.24);
        weighRoom.add(built.group);
        itemGroups[k] = built.group;
        if (built.tk) itemTks.push(built.tk);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.18, 0.25, 18),
          new THREE.MeshBasicMaterial({ color: 0x6366f1, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(slotX, shelfY + 0.01, 0.24);
        ring.visible = false;
        weighRoom.add(ring);
        itemRings[k] = ring;

        const hm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.9, 0.82), hitMat);
        hm.position.set(slotX, shelfY + 0.42, 0.28);
        hm.userData.itemKey = k;
        weighRoom.add(hm);
        hitMeshes.push(hm);

        anchors.push({
          k,
          worldPos: new THREE.Vector3(wrOriginX + slotX, -2.7 + shelfY - 0.05, -1.55 + 0.5),
          groupTag: "weigh",
        });
      });

      // ON BENCH #1 (Center-Left): 3D DIGITAL ANALYTICAL BALANCE
      const balance = new THREE.Group();
      balance.position.set(-1.15, 2.41, 0.05);
      weighRoom.add(balance);

      const balBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.24, 1.55), whiteCabMat);
      balBase.position.y = 0.12;
      // Front slanted digital display console
      const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 0.44), whiteCabMat);
      consoleBox.position.set(0, 0.2, 0.65);
      consoleBox.rotation.x = 0.34;
      balanceLcd = createBalanceLcdUpdater();
      const lcdScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.22),
        new THREE.MeshBasicMaterial({ map: balanceLcd.texture })
      );
      lcdScreen.position.set(-0.18, 0.32, 0.72);
      lcdScreen.rotation.x = -Math.PI / 2 + 0.34;
      // Glass draft shield enclosure (4 corner posts + glass walls + lid)
      const shieldH = 1.05;
      const shieldW = 1.24;
      const shieldD = 1.12;
      [
        [-shieldW / 2, -shieldD / 2],
        [shieldW / 2, -shieldD / 2],
        [-shieldW / 2, shieldD / 2],
        [shieldW / 2, shieldD / 2],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, shieldH, 0.05), slateFrameMat);
        post.position.set(px, 0.24 + shieldH / 2, pz - 0.08);
        balance.add(post);
      });
      frontGlassMesh = new THREE.Mesh(new THREE.PlaneGeometry(shieldW, shieldH), glassMat);
      frontGlassMesh.position.set(0, 0.24 + shieldH / 2, shieldD / 2 - 0.08);
      const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(shieldW, shieldH), glassMat);
      backGlass.position.set(0, 0.24 + shieldH / 2, -shieldD / 2 - 0.08);
      const topGlass = new THREE.Mesh(new THREE.PlaneGeometry(shieldW, shieldD), glassMat);
      topGlass.rotation.x = Math.PI / 2;
      topGlass.position.set(0, 0.24 + shieldH, -0.08);

      // Stainless circular weighing pan inside shield
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 28), steelMat);
      pan.position.set(0, 0.32, -0.08);

      // Dynamic crystal sample mound on pan
      samplePile = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.22, 18),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
      );
      samplePile.position.set(0, 0.44, -0.08);
      samplePile.visible = false;

      const balHit = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 1.65), hitMat);
      balHit.position.set(0, 0.72, 0);
      balHit.userData.zone = "balance";
      hitMeshes.push(balHit);

      balance.add(balBase, consoleBox, lcdScreen, frontGlassMesh, backGlass, topGlass, pan, samplePile, balHit);

      // ON BENCH #2 (Center-Right): TEMPAT PEMBUANGAN LIMBAH PADATAN
      const wasteBin = new THREE.Group();
      wasteBin.position.set(0.95, 2.41, 0.1);
      weighRoom.add(wasteBin);

      const binBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.32, 0.85, 20),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 })
      );
      binBody.position.y = 0.425;
      const hazardBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.37, 0.36, 0.18, 20),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 })
      );
      hazardBand.position.y = 0.62;
      wasteLidPivot = new THREE.Group();
      wasteLidPivot.position.set(0, 0.86, -0.32);
      const binLid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.41, 0.41, 0.1, 20),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38 })
      );
      binLid.position.set(0, 0.04, 0.32);
      wasteLidPivot.add(binLid);

      const wasteHit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.25, 1.05), hitMat);
      wasteHit.position.set(0, 0.55, 0);
      wasteHit.userData.zone = "waste";
      hitMeshes.push(wasteHit);
      wasteBin.add(binBody, hazardBand, wasteLidPivot, wasteHit);

      // ON BENCH #3 (Far Right): NERACA LENGAN MEKANIK INTERAKTIF (Two-Pan Analytical Comparator)
      const displayBal = new THREE.Group();
      displayBal.position.set(2.35, 2.41, 0.05);
      weighRoom.add(displayBal);
      const dbBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.6), woodDarkMat);
      dbBase.position.y = 0.06;
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.25 });
      const dbPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.95, 12), brassMat);
      dbPillar.position.y = 0.54;

      mechBeamPivot = new THREE.Group();
      mechBeamPivot.position.set(0, 0.96, 0);
      const dbBeam = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.055, 0.06), brassMat);
      const dbFulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 12), brassMat);
      dbFulcrum.rotation.z = Math.PI;
      dbFulcrum.position.y = -0.06;
      mechBeamPivot.add(dbBeam, dbFulcrum);

      mechPanL = new THREE.Group();
      mechPanL.position.set(-0.44, 0, 0);
      const wireL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), steelMat);
      wireL.position.y = -0.21;
      const panPlateL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 18), steelMat);
      panPlateL.position.y = -0.42;
      const stdWeight = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 14), brassMat);
      stdWeight.position.y = -0.34;
      mechPanL.add(wireL, panPlateL, stdWeight);

      mechPanR = new THREE.Group();
      mechPanR.position.set(0.44, 0, 0);
      const wireR = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), steelMat);
      wireR.position.y = -0.21;
      const panPlateR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 18), steelMat);
      panPlateR.position.y = -0.42;
      mechSampleMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.12, 14),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
      );
      mechSampleMesh.position.y = -0.35;
      mechSampleMesh.visible = false;
      mechPanR.add(wireR, panPlateR, mechSampleMesh);

      mechBeamPivot.add(mechPanL, mechPanR);

      const mechHit = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.32, 1.05), hitMat);
      mechHit.position.set(0, 0.62, 0);
      mechHit.userData.zone = "mech_balance";
      hitMeshes.push(mechHit);

      displayBal.add(dbBase, dbPillar, mechBeamPivot, mechHit);
    }

    if (useShadows) {
      enableShadows(root, true, true);
      hitMeshes.forEach((hm) => {
        hm.castShadow = false;
        hm.receiveShadow = false;
      });
    }

    // Smooth camera state
    const curCamPos = new THREE.Vector3(0, 0.2, 6.8);
    const curLookAt = new THREE.Vector3(0, -0.3, -1.6);
    const tgtCamPos = new THREE.Vector3();
    const tgtLookAt = new THREE.Vector3();
    let baseFov = getAdaptiveFov(w0, h0);
    let tgtFov = baseFov;

    const computeCameraTarget = () => {
      const s = stateRef.current;
      tgtFov = baseFov;
      if (mode === "slide1_racks") {
        if (s.zoomed && s.openCab === 1) {
          tgtCamPos.set(-3.45, 0.1, 5.35);
          tgtLookAt.set(-3.45, -0.3, -2.25);
        } else if (s.zoomed && s.openCab === 2) {
          tgtCamPos.set(0.05, 0.1, 5.35);
          tgtLookAt.set(0.05, -0.3, -2.25);
        } else if (s.zoomed && s.openCab === 3) {
          tgtCamPos.set(3.55, 0.1, 5.35);
          tgtLookAt.set(3.55, -0.3, -2.25);
        } else {
          tgtCamPos.set(0.05, 0.42, 19.4);
          tgtLookAt.set(0.05, -0.38, -2.25);
        }
      } else if (mode === "slide2_bench") {
        // Comfortable seated-in-front slightly angled POV over wide epoxy bench (no Zoom-In needed)
        tgtCamPos.set(0, 2.15, 7.7);
        tgtLookAt.set(0, -0.78, -0.1);
        tgtFov = baseFov;
      } else if (mode === "slide3_materials") {
        if (s.zoomFocus === "left") {
          tgtCamPos.set(-2.2, 0.15, 5.55);
          tgtLookAt.set(-2.2, -0.35, -1.9);
        } else if (s.zoomFocus === "top") {
          tgtCamPos.set(2.0, 0.95, 5.1);
          tgtLookAt.set(2.0, 0.65, -2.0);
        } else if (s.zoomFocus === "cut") {
          tgtCamPos.set(2.05, 0.4, 4.95);
          tgtLookAt.set(2.05, -1.05, -1.15);
        } else {
          tgtCamPos.set(0, 0.35, 13.0);
          tgtLookAt.set(0, -0.48, -1.7);
        }
      } else {
        // slide4_fume_and_weigh (assistant bar only appears on overview; zoomed views are 100% full-height clear)
        if (s.inWeighRoom) {
          if (s.scaleZoomed) {
            tgtCamPos.set(10.35, 0.58, 2.55);
            tgtLookAt.set(10.35, 0.16, -1.35);
          } else {
            tgtCamPos.set(11.5, 0.5, 12.2);
            tgtLookAt.set(11.5, -0.18, -1.5);
          }
        } else if (s.hoodZoomed) {
          tgtCamPos.set(-1.35, 0.35, 5.25);
          tgtLookAt.set(-1.35, -0.02, -1.65);
        } else {
          tgtCamPos.set(0.2, 0.48, 12.4);
          tgtLookAt.set(0.2, 0.15, -1.9);
        }
      }
    };

    computeCameraTarget();
    curCamPos.copy(tgtCamPos);
    curLookAt.copy(tgtLookAt);
    camera.fov = tgtFov;
    camera.position.copy(curCamPos);
    camera.lookAt(curLookAt);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    // Project floating HTML labels for active clickable items & target Slide 2 tabletop bounds (emitted once per target change)
    let lastAnchorSig = "";
    let lastBenchSig = "";
    let lastRackSig = "";
    const targetProjCam = camera.clone();
    const projectLabels = () => {
      if (mode === "slide2_bench") {
        targetProjCam.fov = tgtFov;
        targetProjCam.aspect = camera.aspect;
        targetProjCam.position.copy(tgtCamPos);
        targetProjCam.lookAt(tgtLookAt);
        targetProjCam.updateProjectionMatrix();
        targetProjCam.updateMatrixWorld(true);

        if (stateRef.current.onBenchBounds) {
          _v3.set(0, -0.67, -2.08).project(targetProjCam);
          const rawTop = (-_v3.y * 0.5 + 0.5) * 100;
          _v3.set(0, -0.67, 1.92).project(targetProjCam);
          const rawBot = (-_v3.y * 0.5 + 0.5) * 100;
          const topPct = Math.round(THREE.MathUtils.clamp(rawTop, 18, 55) * 10) / 10;
          const bottomPct = Math.round(THREE.MathUtils.clamp(rawBot, topPct + 10, 82) * 10) / 10;
          _v3.set(-2.18, -0.67, -0.1).project(targetProjCam);
          const leftPct = Math.round(THREE.MathUtils.clamp((_v3.x * 0.5 + 0.5) * 100, 3, 40) * 10) / 10;
          _v3.set(2.18, -0.67, -0.1).project(targetProjCam);
          const rightPct = Math.round(THREE.MathUtils.clamp((_v3.x * 0.5 + 0.5) * 100, 60, 97) * 10) / 10;
          const bSig = `${topPct},${bottomPct},${leftPct},${rightPct}`;
          if (bSig !== lastBenchSig) {
            lastBenchSig = bSig;
            stateRef.current.onBenchBounds({ topPct, bottomPct, leftPct, rightPct });
          }
        }
        if (rackWashBottleWorld && stateRef.current.onRackBottleAnchor) {
          _v3.copy(rackWashBottleWorld).project(targetProjCam);
          const xPct = Math.round((_v3.x * 0.5 + 0.5) * 1000) / 10;
          const yPct = Math.round((-_v3.y * 0.5 + 0.5) * 1000) / 10;
          const valid = _v3.z >= -1 && _v3.z <= 1 && xPct >= 8 && xPct <= 92 && yPct >= 10 && yPct <= 55;
          const rSig = valid ? `${xPct},${yPct}` : "none";
          if (rSig !== lastRackSig) {
            lastRackSig = rSig;
            stateRef.current.onRackBottleAnchor(valid ? { xPct, yPct } : null);
          }
        }
      }
      if (!anchors.length) return;
      const s = stateRef.current;
      let activeTag = "";
      if (mode === "slide1_racks") {
        activeTag = s.openCab === 1 ? "cab1" : s.openCab === 2 ? "cab2" : s.openCab === 3 ? "cab3" : "";
      } else if (mode === "slide3_materials") {
        activeTag = s.zoomFocus === "left" ? "left" : s.zoomFocus === "top" ? "top" : s.zoomFocus === "cut" ? "cut" : "";
      } else if (mode === "slide4_fume_and_weigh") {
        activeTag = s.inWeighRoom ? "weigh" : s.hoodZoomed ? "hood" : "";
      }

      if (!activeTag) {
        if (lastAnchorSig !== "none") {
          lastAnchorSig = "none";
          setLabels([]);
        }
        return;
      }

      const next: ProjectedRoomItem[] = [];
      const lockedSet = new Set(stateRef.current.lockedKeys || []);
      anchors.forEach((a) => {
        if (a.groupTag !== activeTag) return;
        if (lockedSet.has(a.k)) return;
        _v3.copy(a.worldPos).project(camera);
        if (_v3.z < -1 || _v3.z > 1) return;
        const xPct = (_v3.x * 0.5 + 0.5) * 100;
        const yPct = (-_v3.y * 0.5 + 0.5) * 100;
        if (xPct < 2 || xPct > 98 || yPct < 5 || yPct > 95) return;
        next.push({ k: a.k, xPct, yPct });
      });

      const sig = next.map((n) => `${n.k}:${n.xPct.toFixed(1)},${n.yPct.toFixed(1)}`).join("|");
      if (sig !== lastAnchorSig) {
        lastAnchorSig = sig;
        setLabels(next);
      }
    };

    // Raycast Pointer + Drag-and-Drop + Long-Press + Double-Tap handling
    let singleTapTimer: number | null = null;
    let longPressTimer: number | null = null;
    let longPressed = false;
    let lastTapKey: string | null = null;
    let lastTapTime = 0;
    let pointerDown = false;
    let dragStarted = false;
    let downX = 0;
    let downY = 0;
    let downHit: { itemKey?: string; zone?: string } | null = null;

    const raycastAt = (clientX: number, clientY: number): { itemKey?: string; zone?: string } | null => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      const s = stateRef.current;
      const lockedSet = new Set(s.lockedKeys || []);
      for (const h of hits) {
        const ud = h.object.userData;
        if (ud?.zone === "fume_exhaust") {
          return { zone: "fume_exhaust" };
        }
        if (
          ud?.zone === "sash_drag" &&
          mode === "slide4_fume_and_weigh" &&
          !s.inWeighRoom &&
          (s.hoodZoomed || (s.fumeSashCm ?? 0) > 0)
        ) {
          if ((s.fumeSashCm ?? 0) >= 10) {
            const bottleBehind = hits.find(
              (bh) => bh.object.userData?.itemKey && !lockedSet.has(bh.object.userData.itemKey)
            );
            if (bottleBehind) {
              continue;
            }
          }
          return { zone: "sash_drag" };
        }
        if (ud?.itemKey) {
          // On Slide 1: when cabinet is closed, tapping anywhere on that cabinet opens & zooms it!
          if (mode === "slide1_racks" && ud.cabIdx && s.openCab !== ud.cabIdx) {
            return { zone: `cab${ud.cabIdx}` };
          }
          // On Slide 3: when overview ("all"), tapping a rack zooms into that rack first!
          if (mode === "slide3_materials" && ud.rackTag && s.zoomFocus === "all") {
            return { zone: ud.rackTag };
          }
          // On Slide 4: when Bilik Asam isn't zoomed yet, allow direct bottle hits if unlocked, otherwise zoom into Bilik Asam
          if (mode === "slide4_fume_and_weigh" && !s.inWeighRoom && !s.hoodZoomed) {
            if (lockedSet.has(ud.itemKey)) {
              continue;
            }
            return { itemKey: ud.itemKey };
          }
          // Locked decoy items (Sarah "Tanpa Pengecoh") cannot be picked or dragged
          if (lockedSet.has(ud.itemKey)) {
            continue;
          }
          return { itemKey: ud.itemKey };
        }
        if (ud?.zone) {
          // Skip redundant zoom-zone hit when already zoomed into that rack so items inside never get blocked
          if (mode === "slide3_materials" && s.zoomFocus !== "all" && ud.zone === s.zoomFocus) {
            continue;
          }
          // On Slide 4: skip sashGlass "hood" hit when already zoomed, or when a bottle lies directly behind it on overview
          if (mode === "slide4_fume_and_weigh" && ud.zone === "hood") {
            if (s.hoodZoomed) {
              continue;
            }
            const bottleBehind = hits.find(
              (bh) => bh.object.userData?.itemKey && !lockedSet.has(bh.object.userData.itemKey)
            );
            if (bottleBehind) {
              continue;
            }
          }
          return { zone: ud.zone };
        }
      }
      return null;
    };

    const raycastZoneAt = (clientX: number, clientY: number): string | undefined => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return undefined;
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      for (const h of hits) {
        const z = h.object.userData?.zone;
        if (typeof z === "string") {
          if (mode === "slide3_materials" && (z === "chop" || z === "cut" || z === "oven")) {
            return z;
          }
          if (mode !== "slide3_materials" || z !== stateRef.current.zoomFocus) {
            return z;
          }
        }
      }
      return undefined;
    };

    const clearSingleTapTimer = () => {
      if (singleTapTimer !== null) {
        window.clearTimeout(singleTapTimer);
        singleTapTimer = null;
      }
    };

    const clearLongPressTimer = () => {
      if (longPressTimer !== null) {
        window.clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    };

    let sashDragStartCm = 0;
    let sashBlockedFired = false;
    let downOnSashBar = false;

    const raycastHasSashDrag = (clientX: number, clientY: number): boolean => {
      if (mode !== "slide4_fume_and_weigh" || stateRef.current.inWeighRoom) return false;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      return hits.some((h) => h.object.userData?.zone === "sash_drag");
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      pointerDown = true;
      dragStarted = false;
      longPressed = false;
      sashBlockedFired = false;
      downOnSashBar = false;
      clearLongPressTimer();
      downX = e.clientX;
      downY = e.clientY;
      downHit = raycastAt(e.clientX, e.clientY);
      downOnSashBar = downHit?.zone === "sash_drag" || raycastHasSashDrag(e.clientX, e.clientY);
      if (downOnSashBar) {
        sashDragStartCm = stateRef.current.fumeSashCm ?? 0;
        if (downHit?.zone === "sash_drag") {
          try {
            canvas.setPointerCapture?.(e.pointerId);
          } catch {}
        }
      }
      if (downHit?.itemKey) {
        const inspectKey = downHit.itemKey;
        longPressTimer = window.setTimeout(() => {
          longPressTimer = null;
          if (!pointerDown || dragStarted) return;
          longPressed = true;
          pointerDown = false;
          clearSingleTapTimer();
          const fn = stateRef.current.onLongPressItem || stateRef.current.onDoubleTapItem;
          fn?.(inspectKey);
        }, 440);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive || !pointerDown) return;
      const dy = downY - e.clientY;
      const dx = e.clientX - downX;
      if (
        downHit?.zone === "sash_drag" ||
        (!dragStarted && downOnSashBar && Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx))
      ) {
        downHit = { zone: "sash_drag" };
        if (Math.abs(dy) > 4) {
          dragStarted = true;
          clearLongPressTimer();
          clearSingleTapTimer();
          if (!stateRef.current.fumeExhaustOn) {
            if (dy > 6 && !sashBlockedFired) {
              sashBlockedFired = true;
              stateRef.current.onBlockedFumeSashOpen?.();
            }
          } else {
            const rect = canvas.getBoundingClientRect();
            const deltaCm = (dy / Math.max(160, rect.height * 0.42)) * 50;
            const nextCm = Math.round(THREE.MathUtils.clamp(sashDragStartCm + deltaCm, 0, 50));
            stateRef.current.onChangeFumeSashCm?.(nextCm);
          }
        }
        return;
      }
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        clearLongPressTimer();
      }
      if (!dragStarted && downHit?.itemKey && dist > 8) {
        dragStarted = true;
        clearSingleTapTimer();
        canvas.setPointerCapture?.(e.pointerId);
        stateRef.current.onDragStartItem?.(downHit.itemKey, e.clientX, e.clientY);
      } else if (dragStarted) {
        stateRef.current.onDragMoveItem?.(e.clientX, e.clientY);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      clearLongPressTimer();
      if (longPressed) {
        longPressed = false;
        return;
      }
      if (!interactive || !pointerDown) return;
      pointerDown = false;
      if (downHit?.zone === "sash_drag") {
        if (dragStarted) {
          dragStarted = false;
          return;
        }
        if (!stateRef.current.fumeExhaustOn) {
          stateRef.current.onBlockedFumeSashOpen?.();
        } else {
          const curCm = stateRef.current.fumeSashCm ?? 0;
          stateRef.current.onChangeFumeSashCm?.(curCm < 10 ? 25 : 0);
        }
        return;
      }
      if (dragStarted && downHit?.itemKey) {
        dragStarted = false;
        const dropZone = raycastZoneAt(e.clientX, e.clientY);
        stateRef.current.onDragEndItem?.(downHit.itemKey, e.clientX, e.clientY, dropZone);
        return;
      }
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 14) return;
      const hit = raycastAt(e.clientX, e.clientY) || downHit;
      if (!hit) return;

      if (hit.itemKey) {
        const key = hit.itemKey;
        if (!stateRef.current.onDoubleTapItem) {
          stateRef.current.onTapItem?.(key);
          return;
        }
        const now = performance.now();
        if (lastTapKey === key && now - lastTapTime < 250) {
          clearSingleTapTimer();
          lastTapKey = null;
          lastTapTime = 0;
          stateRef.current.onDoubleTapItem(key);
        } else {
          lastTapKey = key;
          lastTapTime = now;
          clearSingleTapTimer();
          singleTapTimer = window.setTimeout(() => {
            singleTapTimer = null;
            stateRef.current.onTapItem?.(key);
          }, 145);
        }
      } else if (hit.zone) {
        stateRef.current.onTapZone?.(hit.zone);
      }
    };

    const onPointerCancel = () => {
      clearLongPressTimer();
      pointerDown = false;
      dragStarted = false;
      longPressed = false;
    };

    if (interactive) {
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerCancel);
    }

    // Animation Variables
    let doorAngle1 = 0;
    let doorAngle2 = 0;
    let doorAngle3 = 0;
    let sashY = 2.95;
    let weighDoorAngle = 0;
    let wasteLidAngle = 0;
    let dead = false;
    let rafId = 0;
    let lastTime = performance.now();

    let lastDraw = 0;
    let frameCounter = 0;
    let initialRendered = false;

    const ro = new ResizeObserver(() => {
      const nw = Math.max(200, container.clientWidth || 320);
      const nh = Math.max(160, container.clientHeight || 420);
      renderer.setSize(nw, nh);
      camera.aspect = nw / nh;
      baseFov = getAdaptiveFov(nw, nh);
      computeCameraTarget();
      camera.fov = tgtFov;
      camera.updateProjectionMatrix();
      if (initialRendered && !dead) {
        renderer.render(scene, camera);
        projectLabels();
      }
    });
    ro.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      dead = true;
      cancelAnimationFrame(rafId);
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
      setContextEpoch((n) => n + 1);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    let lastLockedArr: string[] | undefined;
    let lastPlacedArr: string[] | undefined;
    let cachedLockedSet = new Set<string>();
    let cachedPlacedSet = new Set<string>();
    const itemGroupEntries = Object.entries(itemGroups);
    const itemRingEntries = Object.entries(itemRings);

    const renderFrame = (dt: number, now: number, forceShadow = false) => {
      frameCounter++;
      const t = now * 0.001;
      const s = stateRef.current;

      computeCameraTarget();
      const dampLambda = mode === "slide2_bench" ? 7.0 : 8.5;
      curCamPos.x = THREE.MathUtils.damp(curCamPos.x, tgtCamPos.x, dampLambda, dt);
      curCamPos.y = THREE.MathUtils.damp(curCamPos.y, tgtCamPos.y, dampLambda, dt);
      curCamPos.z = THREE.MathUtils.damp(curCamPos.z, tgtCamPos.z, dampLambda, dt);
      curLookAt.x = THREE.MathUtils.damp(curLookAt.x, tgtLookAt.x, dampLambda, dt);
      curLookAt.y = THREE.MathUtils.damp(curLookAt.y, tgtLookAt.y, dampLambda, dt);
      curLookAt.z = THREE.MathUtils.damp(curLookAt.z, tgtLookAt.z, dampLambda, dt);
      if (Math.abs(camera.fov - tgtFov) > 0.01) {
        camera.fov = THREE.MathUtils.damp(camera.fov, tgtFov, dampLambda, dt);
        camera.updateProjectionMatrix();
      } else if (camera.fov !== tgtFov) {
        camera.fov = tgtFov;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(curCamPos);
      camera.lookAt(curLookAt);
      camera.updateMatrixWorld(true);

      // Update visibility of locked items (Sarah "Tanpa Pengecoh") & placed/weighed rings (cached Sets)
      if (lastLockedArr !== s.lockedKeys) {
        lastLockedArr = s.lockedKeys;
        cachedLockedSet = new Set(s.lockedKeys || []);
      }
      if (lastPlacedArr !== s.placedKeys) {
        lastPlacedArr = s.placedKeys;
        cachedPlacedSet = new Set(s.placedKeys);
      }
      for (let i = 0; i < itemGroupEntries.length; i++) {
        const [k, grp] = itemGroupEntries[i];
        grp.visible = !cachedLockedSet.has(k);
      }
      for (let i = 0; i < itemRingEntries.length; i++) {
        const [k, ring] = itemRingEntries[i];
        if (cachedLockedSet.has(k)) {
          ring.visible = false;
          continue;
        }
        const isPlaced = cachedPlacedSet.has(k);
        const isSelected = s.weighedKey === k;
        ring.visible = isPlaced || isSelected;
        if (ring.visible) {
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.color.setHex(isSelected ? 0x6366f1 : 0x10b981);
          ring.scale.setScalar(1 + 0.07 * Math.sin(t * 4.5));
        }
      }

      // Slide 1 door animations
      if (mode === "slide1_racks" && doorL1 && doorR1 && doorL2 && doorR2 && doorL3 && doorR3) {
        doorAngle1 = THREE.MathUtils.damp(doorAngle1, s.openCab === 1 ? 1.38 : 0, 8, dt);
        doorAngle2 = THREE.MathUtils.damp(doorAngle2, s.openCab === 2 ? 1.38 : 0, 8, dt);
        doorAngle3 = THREE.MathUtils.damp(doorAngle3, s.openCab === 3 ? 1.38 : 0, 8, dt);
        doorL1.rotation.y = -doorAngle1;
        doorR1.rotation.y = doorAngle1;
        doorL2.rotation.y = -doorAngle2;
        doorR2.rotation.y = doorAngle2;
        doorL3.rotation.y = -doorAngle3;
        doorR3.rotation.y = doorAngle3;
      }

      if (mode === "slide2_bench" && rackWashBottleGroup) {
        rackWashBottleGroup.visible = !s.washBottleOnBench;
      }

      // Slide 3 cutting & NANBEI Vacuum Oven live updates
      if (mode === "slide3_materials") {
        Object.entries(specimenMeshes).forEach(([k, obj]) => {
          const match = !!s.cuttingKey && k === s.cuttingKey;
          obj.whole.visible = match && s.cutStage === 0;
          obj.halves.visible = match && s.cutStage === 1;
          obj.diced.visible = match && s.cutStage >= 2;
        });
        if (boardRing) {
          const needBoardHighlight = !!s.heldCutKey || (!s.cuttingKey && s.zoomFocus === "cut");
          boardRing.visible = needBoardHighlight;
          if (needBoardHighlight) {
            boardRing.scale.setScalar(1 + 0.08 * Math.sin(t * 5));
          }
        }
        if (knifeGroup) {
          if (s.chopPulse > 0) {
            s.chopPulse = Math.max(0, s.chopPulse - dt * 4.2);
            const swing = Math.sin(s.chopPulse * Math.PI);
            knifeGroup.rotation.z = 0.32 - swing * 0.72;
            knifeGroup.position.y = 0.65 - swing * 0.16;
          } else {
            knifeGroup.rotation.z = THREE.MathUtils.damp(knifeGroup.rotation.z, 0.32, 10, dt);
            knifeGroup.position.y = THREE.MathUtils.damp(knifeGroup.position.y, 0.65, 10, dt);
          }
        }
        if (ovenState) {
          ovenState.pr.on = s.ovenPower;
          ovenState.pr.vacuumOn = s.ovenVacuum;
          ovenState.pr.doorOpen = s.ovenDoorOpen;
          ovenState.pr.tempC = s.ovenPower ? s.ovenTempC : 25;
          ovenState.pr.sampleKey = s.ovenSampleKey;
          ovenState.pr.sampleColor = s.ovenSampleKey ? IG[s.ovenSampleKey]?.c || "#7c3aed" : undefined;
        }
      }

      // Slide 4 Fume Hood sash, exhaust panel, airflow animation, Door swing, Analytical Balance LCD, Mechanical Balance & Waste Lid
      if (mode === "slide4_fume_and_weigh") {
        if (sashGroup) {
          const clampedCm = THREE.MathUtils.clamp(s.fumeSashCm ?? 0, 0, 50);
          const tgtSashY = 2.98 + Math.min(2.32, (clampedCm / 50) * 2.4);
          sashY = THREE.MathUtils.damp(sashY, tgtSashY, 8, dt);
          sashGroup.position.y = sashY;
          if (sashGlassMesh) {
            const barY = sashY - 0.68;
            const glassH = Math.max(0.08, 4.74 - barY);
            sashGlassMesh.scale.y = glassH;
            sashGlassMesh.position.y = -0.68 + glassH / 2;
            if (sashBadgeMeshRef) {
              sashBadgeMeshRef.visible = glassH >= 0.42;
            }
          }
        }
        if (fumePanelUpdater || sashBadgeUpdater) {
          const fSig = `${s.fumeExhaustOn ? 1 : 0}:${s.fumeSashCm ?? 0}`;
          if (fSig !== lastFumeSig) {
            lastFumeSig = fSig;
            fumePanelUpdater?.update(!!s.fumeExhaustOn, s.fumeSashCm ?? 0);
            sashBadgeUpdater?.update(!!s.fumeExhaustOn, s.fumeSashCm ?? 0);
          }
        }
        if (fumeLedMesh) {
          const ledMat = fumeLedMesh.material as THREE.MeshStandardMaterial;
          if (s.fumeExhaustOn) {
            ledMat.color.setHex(0x22c55e);
            ledMat.emissive.setHex(0x10b981);
            ledMat.emissiveIntensity = 1.2 + 0.35 * Math.sin(t * 5);
          } else {
            ledMat.color.setHex(0xef4444);
            ledMat.emissive.setHex(0xdc2626);
            ledMat.emissiveIntensity = 0.9 + 0.4 * Math.sin(t * 3.5);
          }
        }
        if (fumeAirflowTex && fumeAirflowMeshes.length > 0) {
          const showFlow = !!s.fumeExhaustOn && !s.inWeighRoom;
          fumeAirflowMeshes.forEach((m) => {
            m.visible = showFlow;
          });
          if (showFlow) {
            fumeAirflowTex.offset.y = (fumeAirflowTex.offset.y - dt * 1.15) % 1;
          }
        }
        if (weighDoorPivot) {
          weighDoorAngle = THREE.MathUtils.damp(weighDoorAngle, s.inWeighRoom ? -1.42 : 0, 8, dt);
          weighDoorPivot.rotation.y = weighDoorAngle;
        }
        if (wasteLidPivot) {
          if (s.wastePulse > 0) {
            s.wastePulse = Math.max(0, s.wastePulse - dt * 2.1);
            wasteLidAngle = Math.sin(s.wastePulse * Math.PI) * 1.1;
          } else {
            wasteLidAngle = THREE.MathUtils.damp(wasteLidAngle, 0, 8, dt);
          }
          wasteLidPivot.rotation.x = -wasteLidAngle;
        }
        if (frontGlassMesh) {
          const tgtGlassY = s.scaleZoomed || s.weighedKey ? 1.18 : 0.765;
          frontGlassMesh.position.y = THREE.MathUtils.damp(frontGlassMesh.position.y, tgtGlassY, 8, dt);
        }
        if (samplePile) {
          if (s.weighedKey && s.displayMass > 0.01) {
            samplePile.visible = true;
            const colHex = IG[s.weighedKey]?.c || "#f8fafc";
            (samplePile.material as THREE.MeshStandardMaterial).color.set(colHex);
            const massScale = Math.min(1.55, Math.max(0.42, 0.42 + s.displayMass * 0.08));
            samplePile.scale.set(massScale, massScale, massScale);
          } else {
            samplePile.visible = false;
          }
        }
        if (balanceLcd) {
          const lcdSig = `${s.weighedKey || "none"}:${s.displayMass.toFixed(4)}`;
          if (lcdSig !== lastLcdKey) {
            lastLcdKey = lcdSig;
            balanceLcd.update(
              `${s.displayMass.toFixed(4)} g`,
              s.weighedKey ? IG[s.weighedKey]?.n || s.weighedKey : "KETUK BAHAN DI RAK"
            );
          }
        }
        if (mechBeamPivot && mechPanL && mechPanR && mechSampleMesh) {
          const hasMechSample = !!s.mechSampleKey;
          mechSampleMesh.visible = hasMechSample;
          if (hasMechSample && s.mechSampleKey) {
            (mechSampleMesh.material as THREE.MeshStandardMaterial).color.set(
              IG[s.mechSampleKey]?.c || "#f8fafc"
            );
          }
          // Positive angle tilts right pan down if sample > counterweight, tilts left down if sample < counterweight
          const diff = hasMechSample ? s.mechSampleMass - s.mechTargetGrams : -s.mechTargetGrams * 0.45;
          const targetTilt = THREE.MathUtils.clamp(-diff * 0.08, -0.24, 0.24);
          mechBeamPivot.rotation.z = THREE.MathUtils.damp(mechBeamPivot.rotation.z, targetTilt, 7, dt);
          mechPanL.rotation.z = -mechBeamPivot.rotation.z;
          mechPanR.rotation.z = -mechBeamPivot.rotation.z;
        }
      }

      const cameraMoving =
        curCamPos.distanceToSquared(tgtCamPos) > 0.002 || curLookAt.distanceToSquared(tgtLookAt) > 0.002;
      itemTks.forEach((fn) => fn(t));
      if (useShadows && (forceShadow || frameCounter <= 2 || (cameraMoving && frameCounter % 4 === 0))) {
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(scene, camera);
      if (forceShadow || cameraMoving || !isCoarseMobile || frameCounter % 2 === 0) {
        projectLabels();
      }
    };

    // Render initial static frame immediately so buffer is ready
    renderFrame(0.016, performance.now(), true);
    initialRendered = true;
    canvas.style.opacity = "1";
    setCanvasReady(true);

    wakeRenderRef.current = () => {
      if (dead) return;
      lastDraw = 0;
      lastTime = performance.now();
      computeCameraTarget();
      if (mode === "slide2_bench") {
        if (rackWashBottleGroup) {
          rackWashBottleGroup.visible = !stateRef.current.washBottleOnBench;
        }
        projectLabels();
        const needsCamGlide =
          curCamPos.distanceToSquared(tgtCamPos) > 0.00005 ||
          curLookAt.distanceToSquared(tgtLookAt) > 0.00005 ||
          Math.abs(camera.fov - tgtFov) > 0.02;
        if (needsCamGlide && stateRef.current.active && !document.hidden) {
          if (!rafId) {
            rafId = requestAnimationFrame(tick);
          }
          return;
        }
        renderFrame(0.016, lastTime, false);
        return;
      }
      renderFrame(0.016, lastTime, true);
      if (stateRef.current.active && !document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      if (dead) return;
      if (!stateRef.current.active || document.hidden) {
        rafId = 0;
        return;
      }
      if (
        mode === "slide2_bench" &&
        frameCounter >= 4 &&
        curCamPos.distanceToSquared(tgtCamPos) < 0.00005 &&
        curLookAt.distanceToSquared(tgtLookAt) < 0.00005 &&
        Math.abs(camera.fov - tgtFov) < 0.02
      ) {
        curCamPos.copy(tgtCamPos);
        curLookAt.copy(tgtLookAt);
        camera.fov = tgtFov;
        camera.updateProjectionMatrix();
        camera.position.copy(curCamPos);
        camera.lookAt(curLookAt);
        renderer.render(scene, camera);
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
      const cameraMovingNow =
        curCamPos.distanceToSquared(tgtCamPos) > 0.0004 ||
        curLookAt.distanceToSquared(tgtLookAt) > 0.0004 ||
        Math.abs(camera.fov - tgtFov) > 0.05;
      const minGap = cameraMovingNow ? 0 : isSoftwareGl ? 50 : isCoarseMobile ? 42 : 0;
      if (minGap && now - lastDraw < minGap) return;
      lastDraw = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt, now, false);
    };

    const onVisChange = () => {
      if (!document.hidden && stateRef.current.active) {
        wakeRenderRef.current?.();
      }
    };
    document.addEventListener("visibilitychange", onVisChange);

    if (mode !== "slide2_bench" && stateRef.current.active && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      dead = true;
      wakeRenderRef.current = null;
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisChange);
      clearSingleTapTimer();
      clearLongPressTimer();
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      if (interactive) {
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointercancel", onPointerCancel);
      }
      disposeObject3D(root);
      disposeEnv();
      try {
        renderer.forceContextLoss();
      } catch {}
      renderer.dispose();
      canvas.remove();
    };
  }, [mountWebGl, mode, interactive, contextEpoch]);

  const fallbackCabKeys = openCab === 1 ? TOOL_RACK_1 : openCab === 2 ? TOOL_RACK_2 : openCab === 3 ? TOOL_RACK_3 : [];

  const fallbackItemHandlers = (k: string, isLocked: boolean) => ({
    onPointerDown: () => {
      if (isLocked) return;
      fbLpTriggeredRef.current = false;
      clearFbLp();
      fbLpTimerRef.current = window.setTimeout(() => {
        fbLpTimerRef.current = null;
        fbLpTriggeredRef.current = true;
        const fn = stateRef.current.onLongPressItem || stateRef.current.onDoubleTapItem;
        fn?.(k);
      }, 440);
    },
    onPointerUp: () => clearFbLp(),
    onPointerLeave: () => clearFbLp(),
    onPointerCancel: () => clearFbLp(),
    onContextMenu: (e: React.MouseEvent) => {
      if (isLocked) return;
      e.preventDefault();
      clearFbLp();
      const fn = stateRef.current.onLongPressItem || stateRef.current.onDoubleTapItem;
      fn?.(k);
    },
    onClick: () => {
      if (fbLpTriggeredRef.current) {
        fbLpTriggeredRef.current = false;
        return;
      }
      if (!isLocked) onTapItem?.(k);
    },
  });

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${
        mode === "slide4_fume_and_weigh"
          ? "bg-gradient-to-b from-[#b4cce0] via-[#c0d6e8] to-[#adc3d6]"
          : "bg-gradient-to-b from-[#b8d0e3] via-[#c5daea] to-[#b1c8db]"
      } ${className}`}
    >
      <div ref={mountRef} className="w-full h-full" />

      {/* Smooth non-white lab backdrop while WebGL prepares on ultra-early slide visits */}
      {!canvasReady && !webglLost && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-b from-sky-100/80 via-[#dce9f3]/75 to-slate-200/85 transition-opacity duration-200">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/90 border border-sky-200 shadow-sm text-[11px] font-black text-slate-700">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
            <span>Menyiapkan ruang 3D...</span>
          </div>
        </div>
      )}

      {/* Interactive HTML Fallback when Mobile GPU Drops WebGL Context */}
      {webglLost && (
        <div className="absolute inset-0 z-10 flex flex-col justify-between p-3 pt-16 pb-24 bg-gradient-to-b from-sky-100 via-slate-100 to-slate-200 overflow-y-auto">
          <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
            <span className="text-[11px] font-black text-slate-800 bg-white/95 border border-slate-200 rounded-lg px-2.5 py-1 shadow-sm">
              Mode Ringan (2D Lab) · Tahan item utk info
            </span>
            <button
              onClick={() => {
                setWebglLost(false);
                setContextEpoch((n) => n + 1);
              }}
              className="text-[10px] font-black bg-teal-600 text-white px-2.5 py-1 rounded-lg shadow active:scale-95"
            >
              Muat Ulang 3D
            </button>
          </div>

          {mode === "slide1_racks" && (
            openCab ? (
              <div className="grid grid-cols-3 gap-1.5 my-auto">
                {fallbackCabKeys.map((k) => {
                  const isLocked = lockedKeys.includes(k);
                  const isPlaced = placedKeys.includes(k);
                  return (
                    <button
                      key={k}
                      disabled={isLocked}
                      {...fallbackItemHandlers(k, isLocked)}
                      className={`rounded-xl px-2 py-2.5 text-[10px] font-black border-2 shadow-sm transition ${
                        isLocked
                          ? "bg-slate-200 text-slate-400 border-slate-300 opacity-45 cursor-not-allowed"
                          : isPlaced
                          ? "bg-emerald-600 text-white border-emerald-200 active:scale-95"
                          : "bg-white text-slate-800 border-slate-300 active:scale-95"
                      }`}
                    >
                      {isLocked ? `🔒 ${TN[k] || IG[k]?.n || k}` : TN[k] || IG[k]?.n || k}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 my-auto">
                {[
                  { id: "cab1", label: "Rak 1 · Wadah & Dasar" },
                  { id: "cab2", label: "Rak 2 · Penyangga & Ukur" },
                  { id: "cab3", label: "Rak 3 · Pemanas & Optik" },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onTapZone?.(c.id)}
                    className="rounded-2xl bg-white border-2 border-sky-300 py-3 px-4 text-xs font-black text-sky-900 shadow active:scale-95"
                  >
                    Buka {c.label}
                  </button>
                ))}
              </div>
            )
          )}

          {mode === "slide3_materials" && (
            <div className="space-y-2 my-auto">
              <div className="grid grid-cols-4 gap-1.5">
                {SLIDE3_SOLUTIONS.map((k) => {
                  const isLocked = lockedKeys.includes(k);
                  return (
                    <button
                      key={k}
                      disabled={isLocked}
                      {...fallbackItemHandlers(k, isLocked)}
                      className={`rounded-xl px-1.5 py-2 text-[9.5px] font-black border shadow-sm ${
                        isLocked
                          ? "bg-slate-200 text-slate-400 border-slate-300 opacity-45 cursor-not-allowed"
                          : "bg-white text-slate-800 border-slate-300 active:scale-95"
                      }`}
                    >
                      {isLocked ? `🔒 ${IG[k]?.n || k}` : IG[k]?.n || k}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SLIDE3_FRESH_AND_CUT.map((k) => {
                  const isLocked = lockedKeys.includes(k);
                  return (
                    <button
                      key={k}
                      disabled={isLocked}
                      {...fallbackItemHandlers(k, isLocked)}
                      className={`rounded-xl px-1.5 py-2 text-[9.5px] font-black border shadow-sm ${
                        isLocked
                          ? "bg-slate-200 text-slate-400 border-slate-300 opacity-45 cursor-not-allowed"
                          : "bg-white text-slate-800 border-emerald-300 active:scale-95"
                      }`}
                    >
                      {isLocked ? `🔒 ${IG[k]?.n || k}` : IG[k]?.n || k}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === "slide4_fume_and_weigh" && (
            inWeighRoom ? (
              <div className="space-y-2 my-auto">
                <div className="grid grid-cols-4 gap-1.5">
                  {WEIGHING_CRYSTALS.map((k) => {
                    const isLocked = lockedKeys.includes(k);
                    return (
                      <button
                        key={k}
                        disabled={isLocked}
                        {...fallbackItemHandlers(k, isLocked)}
                        className={`rounded-xl px-1.5 py-2 text-[9px] font-black border shadow-sm ${
                          isLocked
                            ? "bg-slate-200 text-slate-400 border-slate-300 opacity-45 cursor-not-allowed"
                            : "bg-white text-slate-800 border-indigo-200 active:scale-95"
                        }`}
                      >
                        {isLocked ? `🔒 ${IG[k]?.n || k}` : IG[k]?.n || k}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onTapZone?.("balance")}
                    className="rounded-xl bg-indigo-600 text-white py-2 text-[10.5px] font-black shadow active:scale-95"
                  >
                    Neraca Analitik
                  </button>
                  <button
                    onClick={() => onTapZone?.("waste")}
                    className="rounded-xl bg-rose-600 text-white py-2 text-[10.5px] font-black shadow active:scale-95"
                  >
                    Buang Limbah
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 my-auto">
                <div className="grid grid-cols-3 gap-1.5">
                  {SLIDE4_FUME_HOOD.map((k) => {
                    const isLocked = lockedKeys.includes(k);
                    return (
                      <button
                        key={k}
                        disabled={isLocked}
                        {...fallbackItemHandlers(k, isLocked)}
                        className={`rounded-xl px-1.5 py-2.5 text-[10px] font-black border shadow-sm ${
                          isLocked
                            ? "bg-slate-200 text-slate-400 border-slate-300 opacity-45 cursor-not-allowed"
                            : "bg-white text-slate-800 border-rose-200 active:scale-95"
                        }`}
                      >
                        {isLocked ? `🔒 ${IG[k]?.n || k}` : IG[k]?.n || k}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => onTapZone?.("weigh_door")}
                  className="w-full rounded-xl bg-amber-500 text-white py-2.5 text-xs font-black shadow active:scale-95"
                >
                  Masuk Ruang Penimbangan & Padatan
                </button>
              </div>
            )
          )}

          {mode === "slide2_bench" && (
            <div className="flex-1 rounded-2xl border-2 border-slate-300 bg-gradient-to-b from-slate-100 to-slate-200" />
          )}
        </div>
      )}

      {/* Subtle Floating Projected Item Tags (when cabinet / shelf zoomed) */}
      {!webglLost && labels.length > 0 && (
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          {labels.map((lb) => {
            const weighShortNames: Record<string, string> = {
              NaHCO3: "NaHCO₃",
              Na2CO3: "Na₂CO₃",
              NaCl: "NaCl",
              NaAc: "CH₃COONa",
              CaCl2: "CaCl₂",
              KMnO4: "KMnO₄",
              K2Cr2O7: "K₂Cr₂O₇",
              MnO2: "MnO₂",
              gula: "Gula",
              tepung: "Tepung",
              Glukosa: "Glukosa",
              Tawas: "Tawas",
              Zn: "Seng Zn",
              Fe: "Besi Fe",
              Cu: "Kawat Cu",
              Mg: "Pita Mg",
            };
            const hoodShortNames: Record<string, string> = {
              HCl: "HCl",
              H2SO4: "H₂SO₄",
              NaOH: "NaOH",
              NH4OH: "NH₄OH",
              H2O2: "H₂O₂",
              AgNO3: "AgNO₃",
              PbNO3: "Pb(NO₃)₂",
              iodin: "Iodin",
              Etanol: "Etanol",
            };
            const isHoodLabel = mode === "slide4_fume_and_weigh" && !inWeighRoom;
            const name =
              mode === "slide4_fume_and_weigh" && inWeighRoom && weighShortNames[lb.k]
                ? weighShortNames[lb.k]
                : isHoodLabel && hoodShortNames[lb.k]
                ? hoodShortNames[lb.k]
                : TN[lb.k] || IG[lb.k]?.n || lb.k;
            const isPlaced = placedKeys.includes(lb.k);
            const isWeighCompact = mode === "slide4_fume_and_weigh" && inWeighRoom;
            return (
              <div
                key={lb.k}
                style={{ left: `${lb.xPct}%`, top: `${lb.yPct}%` }}
                className={`-translate-x-1/2 -translate-y-1/2 absolute font-black whitespace-nowrap ${
                  isWeighCompact
                    ? "rounded-md shadow border px-1 py-0.5 text-[7px] leading-none"
                    : isHoodLabel
                    ? "rounded px-1 py-[1px] text-[8px] leading-none tracking-tight shadow-sm"
                    : "rounded-md shadow border px-1.5 py-0.5 text-[8.5px]"
                } ${
                  isPlaced
                    ? "bg-emerald-600 text-white border-emerald-200"
                    : isHoodLabel
                    ? "bg-slate-900/60 text-white/95"
                    : "bg-slate-900/80 text-white border-white/30"
                }`}
              >
                {name}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
