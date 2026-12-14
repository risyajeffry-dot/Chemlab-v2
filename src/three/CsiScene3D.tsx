import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Fingerprint, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { CsiCase, CsiFingerprintClue } from "../data/minigames";
import {
  disposeObject3D,
  getOptimalDpr,
  isCoarseMobile,
  isSoftwareGl,
} from "./studioEnv";

export interface CsiScene3DProps {
  caseData: CsiCase;
  testedIds: string[];
  inspectedIds?: string[];
  focusedEvidenceId?: string | null;
  focusedFpId?: string | null;
  uvMode?: boolean;
  liftedFpIds?: string[];
  onSelectEvidence?: (evidenceId: string) => void;
  onSelectFingerprint?: (fpId: string) => void;
  onSelectBackground?: () => void;
  fullScreen?: boolean;
  controlsOffsetTopClass?: string;
  active?: boolean;
}

interface PinProjection {
  id: string;
  kind: "ev" | "fp";
  label: string;
  x: number;
  y: number;
  visible: boolean;
  done: boolean;
  inspected: boolean;
}

function makeFingerprintDecalTex(
  pattern: CsiFingerprintClue["pattern"],
  ridgeCount: number
): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    const glow = ctx.createRadialGradient(128, 128, 10, 128, 128, 118);
    glow.addColorStop(0, "rgba(34, 211, 238, 0.48)");
    glow.addColorStop(0.65, "rgba(34, 211, 238, 0.16)");
    glow.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "#cffafe";
    ctx.lineCap = "round";
    ctx.lineWidth = 4.5;
    const rings = Math.max(6, Math.min(10, Math.round(ridgeCount * 0.6)));

    if (pattern === "whorl") {
      for (let i = 0; i < rings; i++) {
        const rx = 15 + i * 9;
        const ry = 21 + i * 11;
        ctx.beginPath();
        ctx.ellipse(128, 128, rx, ry, 0.15, 0.25, Math.PI * 1.9);
        ctx.stroke();
      }
    } else if (pattern === "loop") {
      for (let i = 0; i < rings; i++) {
        const w = 17 + i * 9.5;
        const h = 28 + i * 11;
        ctx.beginPath();
        ctx.moveTo(128 - w, 200);
        ctx.bezierCurveTo(
          128 - w,
          128 - h,
          128 + w,
          128 - h,
          128 + w * 0.85,
          202
        );
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < rings; i++) {
        const y = 70 + i * 15;
        ctx.beginPath();
        ctx.moveTo(42, y + 36);
        ctx.quadraticCurveTo(128, y - 34, 214, y + 36);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeParticleTex(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 64;
  const ctx = cv.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    grad.addColorStop(0.45, "rgba(255, 255, 255, 0.45)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CachedReliefMaps {
  heights: Float32Array;
  size: number;
  normalBytes: Uint8Array;
  roughBytes: Uint8Array;
}

const csiDecodedImageCache = new Map<string, HTMLImageElement>();
const csiImagePromiseCache = new Map<string, Promise<HTMLImageElement | null>>();
const csiReliefDataCache = new Map<string, CachedReliefMaps>();

function loadDecodedCsiImage(url: string): Promise<HTMLImageElement | null> {
  const cached = csiDecodedImageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const pending = csiImagePromiseCache.get(url);
  if (pending) return pending;

  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = async () => {
      try {
        if (typeof img.decode === "function") {
          await img.decode();
        }
      } catch {
        // Ignore decode rejection if already loaded
      }
      csiDecodedImageCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => {
      csiImagePromiseCache.delete(url);
      resolve(null);
    };
    img.src = url;
  });
  csiImagePromiseCache.set(url, p);
  return p;
}

export function preloadCsiImages(urls: string[]): void {
  urls.forEach((u) => {
    if (!u) return;
    loadDecodedCsiImage(u).then((img) => {
      if (img && !csiReliefDataCache.has(u)) {
        computeReliefDataFromImage(u, img);
      }
    });
  });
}

function computeReliefDataFromImage(cacheKey: string, img: HTMLImageElement): CachedReliefMaps {
  const cached = csiReliefDataCache.get(cacheKey);
  if (cached) return cached;

  const size = 128;
  const cv = document.createElement("canvas");
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext("2d");
  const raw = new Float32Array(size * size);

  if (ctx) {
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    for (let y = 0; y < size; y++) {
      // Foreground lower y subtly leans closer (+Z) in 3D space
      const fgBoost = Math.pow(y / (size - 1), 1.35) * 0.42;
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const r = data[idx] / 255;
        const g = data[idx + 1] / 255;
        const b = data[idx + 2] / 255;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        raw[y * size + x] = lum * 0.58 + fgBoost;
      }
    }
  }

  // 3 smooth box-blur passes to eliminate noisy pixel bumps
  let cur = raw;
  let tmp = new Float32Array(size * size);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= size) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= size) continue;
            sum += cur[ny * size + nx];
            cnt++;
          }
        }
        tmp[y * size + x] = sum / cnt;
      }
    }
    const swap = cur;
    cur = tmp;
    tmp = swap;
  }

  const normalBytes = new Uint8Array(size * size * 4);
  const roughBytes = new Uint8Array(size * size * 4);
  const strength = 3.2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(size - 1, x + 1);
      const ym = Math.max(0, y - 1);
      const yp = Math.min(size - 1, y + 1);

      const hL = cur[y * size + xm];
      const hR = cur[y * size + xp];
      const hU = cur[ym * size + x];
      const hD = cur[yp * size + x];

      const nx = (hL - hR) * strength;
      const ny = (hD - hU) * strength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const o = (y * size + x) * 4;
      normalBytes[o] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      normalBytes[o + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      normalBytes[o + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      normalBytes[o + 3] = 255;

      // Smoother lower/midground highlights, softer sky roughness
      const hVal = cur[y * size + x];
      const rough = Math.round(THREE.MathUtils.clamp(215 - hVal * 95, 95, 225));
      roughBytes[o] = rough;
      roughBytes[o + 1] = rough;
      roughBytes[o + 2] = rough;
      roughBytes[o + 3] = 255;
    }
  }

  const result: CachedReliefMaps = { heights: cur, size, normalBytes, roughBytes };
  csiReliefDataCache.set(cacheKey, result);
  return result;
}

/**
 * Builds Three.js normal & roughness textures from cached relief data (or computes once).
 */
function buildReliefMapsFromImage(cacheKey: string, img: HTMLImageElement): {
  heights: Float32Array;
  size: number;
  normalTex: THREE.DataTexture;
  roughTex: THREE.DataTexture;
} {
  const cached = computeReliefDataFromImage(cacheKey, img);

  const normalTex = new THREE.DataTexture(new Uint8Array(cached.normalBytes), cached.size, cached.size, THREE.RGBAFormat);
  normalTex.needsUpdate = true;
  normalTex.magFilter = THREE.LinearFilter;
  normalTex.minFilter = THREE.LinearMipmapLinearFilter;
  normalTex.generateMipmaps = true;

  const roughTex = new THREE.DataTexture(new Uint8Array(cached.roughBytes), cached.size, cached.size, THREE.RGBAFormat);
  roughTex.needsUpdate = true;
  roughTex.magFilter = THREE.LinearFilter;
  roughTex.minFilter = THREE.LinearMipmapLinearFilter;
  roughTex.generateMipmaps = true;

  return { heights: cached.heights, size: cached.size, normalTex, roughTex };
}

function sampleHeightBilinear(
  heights: Float32Array,
  size: number,
  u: number,
  vTopDown: number
): number {
  const fx = THREE.MathUtils.clamp(u, 0, 1) * (size - 1);
  const fy = THREE.MathUtils.clamp(vTopDown, 0, 1) * (size - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(size - 1, x0 + 1);
  const y1 = Math.min(size - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const a = heights[y0 * size + x0];
  const b = heights[y0 * size + x1];
  const c = heights[y1 * size + x0];
  const d = heights[y1 * size + x1];
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}

export const CsiScene3D: React.FC<CsiScene3DProps> = ({
  caseData,
  testedIds,
  inspectedIds = [],
  focusedEvidenceId = null,
  focusedFpId = null,
  uvMode = false,
  liftedFpIds = [],
  onSelectEvidence,
  onSelectFingerprint,
  onSelectBackground,
  fullScreen = false,
  controlsOffsetTopClass,
  active = true,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const testedRef = useRef<string[]>(testedIds);
  const inspectedRef = useRef<string[]>(inspectedIds);
  const focusedRef = useRef<string | null>(focusedEvidenceId);
  const focusedFpRef = useRef<string | null>(focusedFpId);
  const uvModeRef = useRef<boolean>(uvMode);
  const liftedFpRef = useRef<string[]>(liftedFpIds);
  const selectRef = useRef(onSelectEvidence);
  const selectFpRef = useRef(onSelectFingerprint);
  const bgTapRef = useRef(onSelectBackground);

  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const resetViewRef = useRef<(() => void) | null>(null);
  const [pins, setPins] = useState<PinProjection[]>([]);
  const [sceneTexReady, setSceneTexReady] = useState(false);

  useEffect(() => {
    testedRef.current = testedIds;
  }, [testedIds]);

  useEffect(() => {
    inspectedRef.current = inspectedIds;
  }, [inspectedIds]);

  useEffect(() => {
    focusedRef.current = focusedEvidenceId;
  }, [focusedEvidenceId]);

  useEffect(() => {
    focusedFpRef.current = focusedFpId;
  }, [focusedFpId]);

  useEffect(() => {
    uvModeRef.current = uvMode;
  }, [uvMode]);

  useEffect(() => {
    liftedFpRef.current = liftedFpIds;
  }, [liftedFpIds]);

  useEffect(() => {
    selectRef.current = onSelectEvidence;
  }, [onSelectEvidence]);

  useEffect(() => {
    selectFpRef.current = onSelectFingerprint;
  }, [onSelectFingerprint]);

  useEffect(() => {
    bgTapRef.current = onSelectBackground;
  }, [onSelectBackground]);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const evidenceDoneMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    caseData.evidence.forEach((ev) => {
      map[ev.id] = ev.tests.length > 0 && ev.tests.every((t) => testedIds.includes(t.id));
    });
    return map;
  }, [caseData, testedIds]);

  const doneMapRef = useRef(evidenceDoneMap);
  useEffect(() => {
    doneMapRef.current = evidenceDoneMap;
  }, [evidenceDoneMap]);

  useEffect(() => {
    if (!active) return;
    const container = mountRef.current;
    if (!container) return;

    const w = Math.max(container.clientWidth, 280);
    const h = Math.max(container.clientHeight, 220);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isCoarseMobile,
        alpha: false,
        powerPreference: isCoarseMobile ? "default" : "high-performance",
        preserveDrawingBuffer: false,
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(getOptimalDpr("high", isCoarseMobile));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const isRiver = caseData.id === "csi_sungai_biru";
    const isConan = caseData.id.startsWith("csi_conan_");
    const normalBg = new THREE.Color(isConan ? 0x090f1e : isRiver ? 0x0f2744 : 0x1e293b);
    const uvBg = new THREE.Color(0x060922);
    scene.background = normalBg.clone();

    // Crisp faithful illustration lighting in normal mode -> dramatic UV blacklight in UV mode
    const ambient = new THREE.AmbientLight(0xffffff, 0.94);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 0.08);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 0.14);
    keyLight.position.set(2.8, 3.4, 4.8);
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.06);
    rimLight.position.set(-3.2, -1.5, 3.6);
    const uvSpot = new THREE.SpotLight(0x38bdf8, 0, 22, Math.PI / 2.8, 0.6, 1.0);
    uvSpot.position.set(0.4, 1.6, 5.2);
    scene.add(ambient, hemi, keyLight, rimLight, uvSpot);

    const fov = 26;
    const camDist = 7.6;
    const camera = new THREE.PerspectiveCamera(fov, w / h, 0.1, 40);
    camera.position.set(0, 0, camDist);

    const root = new THREE.Group();
    scene.add(root);

    const extraTex: THREE.Texture[] = [];
    const RELIEF_DEPTH = 0.28;
    const SEGS_X = isCoarseMobile || isSoftwareGl ? 48 : 96;
    const SEGS_Y = isCoarseMobile || isSoftwareGl ? 60 : 120;

    // Relief mesh built dynamically once case illustration loads
    let imgAspect = 0.75;
    let planeW = 4.0;
    let planeH = 4.0 / imgAspect;
    let heightField: Float32Array | null = null;
    let heightSize = 128;

    const reliefGeo = new THREE.PlaneGeometry(planeW, planeH, SEGS_X, SEGS_Y);
    const reliefMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0,
      normalScale: new THREE.Vector2(0.14, 0.14),
    });
    const reliefMesh = new THREE.Mesh(reliefGeo, reliefMat);
    root.add(reliefMesh);

    // 3D Hotspot Hologram Rings & Fingerprint Decals anchored directly on relief surface
    interface HotspotNode {
      id: string;
      kind: "ev" | "fp";
      label: string;
      xPct: number;
      yPct: number;
      ring: THREE.Mesh;
      anchor: THREE.Object3D;
      fpMat?: THREE.MeshStandardMaterial;
    }
    const nodes: HotspotNode[] = [];

    const particleTex = makeParticleTex();
    extraTex.push(particleTex);

    // Subtle 3D floating foreground dust/water motes for depth
    const P_COUNT = 36;
    const pPos = new Float32Array(P_COUNT * 3);
    const pPhase = new Float32Array(P_COUNT);
    for (let i = 0; i < P_COUNT; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 4.4;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
      pPos[i * 3 + 2] = 0.32 + Math.random() * 0.65;
      pPhase[i] = Math.random() * Math.PI * 2;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      map: particleTex,
      color: isRiver ? 0xbae6fd : isConan ? 0xfef08a : 0xfffbeb,
      size: isRiver ? 0.09 : 0.065,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(pGeo, pMat);
    root.add(particles);

    const updateNodePositions = () => {
      for (const nd of nodes) {
        const u = nd.xPct / 100;
        const vTop = nd.yPct / 100;
        const wx = (u - 0.5) * planeW;
        const wy = (0.5 - vTop) * planeH;
        const hVal = heightField
          ? sampleHeightBilinear(heightField, heightSize, u, vTop)
          : 0.35;
        const wz = (hVal - 0.35) * RELIEF_DEPTH + 0.06;
        nd.ring.position.set(wx, wy, wz);
        nd.anchor.position.set(wx, wy + 0.14, wz + 0.08);
      }
    };

    const rebuildPlaneLayout = () => {
      const cw = Math.max(container.clientWidth, 280);
      const ch = Math.max(container.clientHeight, 220);
      const viewAspect = cw / ch;
      const visH = 2 * camDist * Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const visW = visH * viewAspect;

      if (viewAspect > imgAspect) {
        planeW = visW;
        planeH = planeW / imgAspect;
      } else {
        planeH = visH;
        planeW = planeH * imgAspect;
      }

      const posAttr = reliefGeo.attributes.position;
      const uvAttr = reliefGeo.attributes.uv;
      for (let i = 0; i < posAttr.count; i++) {
        const u = uvAttr.getX(i);
        const v = uvAttr.getY(i);
        const px = (u - 0.5) * planeW;
        const py = (v - 0.5) * planeH;
        const pz = heightField
          ? (sampleHeightBilinear(heightField, heightSize, u, 1 - v) - 0.35) *
            RELIEF_DEPTH
          : 0;
        posAttr.setXYZ(i, px, py, pz);
      }
      posAttr.needsUpdate = true;
      reliefGeo.computeVertexNormals();
      reliefGeo.computeBoundingBox();
      reliefGeo.computeBoundingSphere();
      updateNodePositions();
    };

    // Create evidence nodes (subtle 3D halo ring only visible after discovery/focus)
    caseData.evidence.forEach((ev) => {
      if (!ev.hotspot) return;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.11, 0.145, 36),
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const anchor = new THREE.Object3D();
      root.add(ring, anchor);
      nodes.push({
        id: ev.id,
        kind: "ev",
        label: ev.benchVisual?.label || ev.name.replace(/^Bukti \d+:\s*|^Sampel [A-Z0-9]+:\s*/i, ""),
        xPct: ev.hotspot.x,
        yPct: ev.hotspot.y,
        ring,
        anchor,
      });
    });

    // Create 3D glowing UV Fingerprint decals at exact fp.hotspot coordinates
    caseData.fingerprints?.forEach((fp) => {
      const tex = makeFingerprintDecalTex(fp.pattern, fp.ridgeCount);
      extraTex.push(tex);
      const fpMat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        emissive: new THREE.Color(0x22d3ee),
        emissiveMap: tex,
        emissiveIntensity: 1.6,
        roughness: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), fpMat);
      const anchor = new THREE.Object3D();
      root.add(mesh, anchor);
      nodes.push({
        id: fp.id,
        kind: "fp",
        label: "Sidik Jari",
        xPct: fp.hotspot.x,
        yPct: fp.hotspot.y,
        ring: mesh,
        anchor,
        fpMat,
      });
    });

    rebuildPlaneLayout();

    // Load the case's exact illustration from preloaded cache + build 3D relief/normals
    let disposed = false;
    setSceneTexReady(false);
    if (caseData.sceneImageUrl) {
      const imgUrl = caseData.sceneImageUrl;
      const applyImageToRelief = (img: HTMLImageElement) => {
        if (disposed) return;
        imgAspect = img.naturalWidth && img.naturalHeight
          ? img.naturalWidth / img.naturalHeight
          : 0.75;

        const artTex = new THREE.Texture(img);
        artTex.colorSpace = THREE.SRGBColorSpace;
        artTex.minFilter = THREE.LinearMipmapLinearFilter;
        artTex.magFilter = THREE.LinearFilter;
        artTex.generateMipmaps = true;
        artTex.anisotropy = isCoarseMobile || isSoftwareGl
          ? 2
          : Math.min(8, renderer.capabilities.getMaxAnisotropy() || 8);
        artTex.needsUpdate = true;

        const maps = buildReliefMapsFromImage(imgUrl, img);
        heightField = maps.heights;
        heightSize = maps.size;

        extraTex.push(artTex, maps.normalTex, maps.roughTex);
        reliefMat.map = artTex;
        reliefMat.normalMap = maps.normalTex;
        reliefMat.needsUpdate = true;

        rebuildPlaneLayout();
        renderer.render(scene, camera);
        setSceneTexReady(true);
      };

      const cachedImg = csiDecodedImageCache.get(imgUrl);
      if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
        applyImageToRelief(cachedImg);
      } else {
        loadDecodedCsiImage(imgUrl).then((img) => {
          if (img) applyImageToRelief(img);
        });
      }
    }

    // Locked Front-Angle Pan + Zoom Controls (NO 360 rotation!)
    let panX = 0;
    let panY = 0;
    let targetPanX = 0;
    let targetPanY = 0;
    let pointerNormX = 0;
    let pointerNormY = 0;
    let dragActive = false;
    let dragged = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;

    resetViewRef.current = () => {
      targetPanX = 0;
      targetPanY = 0;
      setZoom(1);
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const projVec = new THREE.Vector3();

    const handleSceneTapAt = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const hits = raycaster.intersectObject(reliefMesh, false);
      let clickX = ((clientX - rect.left) / rect.width) * 100;
      let clickY = ((clientY - rect.top) / rect.height) * 100;
      if (hits.length > 0 && hits[0].uv) {
        clickX = hits[0].uv.x * 100;
        clickY = (1 - hits[0].uv.y) * 100;
      }

      const fps = caseData.fingerprints || [];
      if (uvModeRef.current && fps.length > 0) {
        let bestFp: CsiFingerprintClue | null = null;
        let bestDist = Infinity;
        for (const fp of fps) {
          const dist = Math.hypot(clickX - fp.hotspot.x, clickY - fp.hotspot.y);
          const rad = (fp.hotspot.r ?? 8) + 2.5;
          if (dist <= rad && dist < bestDist) {
            bestDist = dist;
            bestFp = fp;
          }
        }
        if (bestFp) {
          selectFpRef.current?.(bestFp.id);
          return;
        }
      }

      let bestEvId: string | null = null;
      let bestEvDist = Infinity;
      for (const ev of caseData.evidence) {
        if (!ev.hotspot) continue;
        const dist = Math.hypot(clickX - ev.hotspot.x, clickY - ev.hotspot.y);
        const rad = ev.hotspot.r ?? 10;
        if (dist <= rad && dist < bestEvDist) {
          bestEvDist = dist;
          bestEvId = ev.id;
        }
      }
      if (bestEvId) {
        selectRef.current?.(bestEvId);
        return;
      }

      if (fps.length > 0) {
        for (const fp of fps) {
          const dist = Math.hypot(clickX - fp.hotspot.x, clickY - fp.hotspot.y);
          if (dist <= (fp.hotspot.r ?? 8) + 1) {
            selectFpRef.current?.(fp.id);
            return;
          }
        }
      }

      bgTapRef.current?.();
    };

    const onPointerDown = (e: PointerEvent) => {
      dragActive = true;
      dragged = false;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNormX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNormY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;

      if (!dragActive || zoomRef.current <= 1.05) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
        dragged = true;
      }
      if (dragged) {
        const maxPan = 1.45 * (zoomRef.current - 1);
        targetPanX = THREE.MathUtils.clamp(targetPanX - dx * 0.0045, -maxPan, maxPan);
        targetPanY = THREE.MathUtils.clamp(targetPanY + dy * 0.0045, -maxPan, maxPan);
      }
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragActive) return;
      dragActive = false;
      if (!dragged) {
        handleSceneTapAt(e.clientX, e.clientY);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    const onResize = () => {
      if (!container || disposed) return;
      const nw = Math.max(container.clientWidth, 280);
      const nh = Math.max(container.clientHeight, 220);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      rebuildPlaneLayout();
      renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let raf = 0;
    let lastTime = performance.now();
    let lastDraw = 0;
    let elapsed = 0;
    let frameCount = 0;
    let lastPinSig = "";
    let uvBlend = 0;
    let smoothZoom = 1;
    let tiltX = 0;
    let tiltY = 0;
    const curBg = normalBg.clone();
    const fpCyan = new THREE.Color(0x22d3ee);
    const fpEmerald = new THREE.Color(0x34d399);
    let lastInspRefVal: string[] | null = null;
    let lastLiftedRefVal: string[] | null = null;
    let inspSet = new Set<string>();
    let liftedSet = new Set<string>();

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      if (document.hidden) {
        lastTime = now;
        return;
      }
      const minGap = isSoftwareGl ? 50 : isCoarseMobile ? 33 : 0;
      if (minGap && now - lastDraw < minGap) return;
      lastDraw = now;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      frameCount++;

      smoothZoom = THREE.MathUtils.damp(smoothZoom, zoomRef.current, 9, dt);
      if (zoomRef.current <= 1.05) {
        targetPanX = 0;
        targetPanY = 0;
      }
      panX = THREE.MathUtils.damp(panX, targetPanX, 9, dt);
      panY = THREE.MathUtils.damp(panY, targetPanY, 9, dt);

      // Subtle living 2.5D micro-parallax (~1.2 deg max, stays locked front-facing)
      const idleSwayX = Math.sin(elapsed * 0.85) * 0.012;
      const idleSwayY = Math.cos(elapsed * 0.7) * 0.01;
      tiltX = THREE.MathUtils.damp(tiltX, pointerNormY * 0.018 + idleSwayY, 4, dt);
      tiltY = THREE.MathUtils.damp(tiltY, -pointerNormX * 0.022 + idleSwayX, 4, dt);
      root.rotation.set(tiltX, tiltY, 0);

      // UV Blacklight smooth transition
      const isUv = uvModeRef.current;
      uvBlend = THREE.MathUtils.damp(uvBlend, isUv ? 1 : 0, 8, dt);
      curBg.copy(normalBg).lerp(uvBg, uvBlend);
      (scene.background as THREE.Color).copy(curBg);
      ambient.intensity = THREE.MathUtils.lerp(0.94, 0.24, uvBlend);
      hemi.intensity = THREE.MathUtils.lerp(0.08, 0.12, uvBlend);
      keyLight.intensity = THREE.MathUtils.lerp(0.14, 0.08, uvBlend);
      rimLight.intensity = THREE.MathUtils.lerp(0.06, 0.26, uvBlend);
      uvSpot.intensity = uvBlend * 4.6;
      uvSpot.position.x = Math.sin(elapsed * 0.9) * 1.1;

      camera.position.set(panX, panY, camDist / smoothZoom);
      camera.lookAt(panX, panY, 0);

      // Animate subtle foreground depth motes
      const attr = pGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < P_COUNT; i++) {
        const ph = pPhase[i];
        let x = attr.getX(i);
        let y = attr.getY(i);
        if (isRiver) {
          x += dt * 0.16;
          if (x > 2.2) x = -2.2;
          y += Math.sin(elapsed * 2 + ph) * dt * 0.04;
        } else {
          y += dt * 0.07;
          if (y > 2.6) y = -2.6;
          x += Math.cos(elapsed * 1.4 + ph) * dt * 0.025;
        }
        attr.setXY(i, x, y);
      }
      attr.needsUpdate = true;
      pMat.color.setHex(
        isUv ? 0x38bdf8 : isRiver ? 0xbae6fd : isConan ? 0xfef08a : 0xfffbeb
      );

      // Update hologram rings & 3D UV fingerprint glow
      if (lastInspRefVal !== inspectedRef.current) {
        lastInspRefVal = inspectedRef.current;
        inspSet = new Set(inspectedRef.current);
      }
      if (lastLiftedRefVal !== liftedFpRef.current) {
        lastLiftedRefVal = liftedFpRef.current;
        liftedSet = new Set(liftedFpRef.current);
      }
      nodes.forEach((nd) => {
        if (nd.kind === "fp" && nd.fpMat) {
          const lifted = liftedSet.has(nd.id);
          const focused = focusedFpRef.current === nd.id;
          nd.fpMat.emissive.copy(lifted ? fpEmerald : fpCyan);
          nd.fpMat.opacity = isUv ? 0.94 : lifted ? 0.45 : 0;
          nd.fpMat.emissiveIntensity = isUv
            ? focused
              ? 2.2
              : 1.55 + 0.25 * Math.sin(elapsed * 4)
            : 0.7;
          nd.ring.scale.setScalar(focused ? 1.15 : 1);
        } else {
          const isFocus = focusedRef.current === nd.id;
          const isDone = !!doneMapRef.current[nd.id];
          const isInsp = inspSet.has(nd.id);
          const mat = nd.ring.material as THREE.MeshBasicMaterial;
          mat.color.setHex(isDone ? 0x10b981 : isFocus ? 0xf59e0b : 0x38bdf8);
          mat.opacity = isFocus ? 0.95 : isInsp ? 0.72 : 0.0;
          nd.ring.scale.setScalar(isFocus ? 1.18 : 1);
        }
      });

      renderer.render(scene, camera);

      if (frameCount % 3 === 0) {
        const cw = container.clientWidth || w;
        const ch = container.clientHeight || h;
        const nextPins: PinProjection[] = nodes
          .filter((nd) => (nd.kind === "fp" ? isUv : inspSet.has(nd.id)))
          .map((nd) => {
            nd.anchor.getWorldPosition(projVec);
            projVec.project(camera);
            const isFp = nd.kind === "fp";
            return {
              id: nd.id,
              kind: nd.kind,
              label: nd.label,
              x: (projVec.x * 0.5 + 0.5) * cw,
              y: (-projVec.y * 0.5 + 0.5) * ch,
              visible: projVec.z >= -1 && projVec.z <= 1,
              done: isFp ? liftedSet.has(nd.id) : !!doneMapRef.current[nd.id],
              inspected: isFp ? liftedSet.has(nd.id) : inspSet.has(nd.id),
            };
          });
        const sig = nextPins
          .map(
            (p) =>
              `${p.kind}:${p.id}:${p.x.toFixed(0)},${p.y.toFixed(0)},${
                p.visible ? 1 : 0
              },${p.done ? 1 : 0}`
          )
          .join("|");
        if (sig !== lastPinSig) {
          lastPinSig = sig;
          setPins(nextPins);
        }
      }
    };

    raf = requestAnimationFrame(animate);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      cancelAnimationFrame(raf);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      extraTex.forEach((tex) => tex.dispose());
      disposeObject3D(root);
      try {
        renderer.forceContextLoss();
      } catch {}
      renderer.dispose();
    };
  }, [caseData, active]);

  const topCtrlCls = controlsOffsetTopClass || "top-2";

  return (
    <div
      className={
        fullScreen
          ? "relative w-full h-full overflow-hidden bg-slate-950 select-none"
          : "relative w-full h-[215px] rounded-2xl overflow-hidden border-2 border-amber-400 shadow-lg bg-slate-900 select-none"
      }
    >
      {/* Instant crisp backdrop so frame-0 never renders a dark/blank canvas */}
      {caseData.sceneImageUrl && (
        <img
          src={caseData.sceneImageUrl}
          alt={caseData.title}
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-200 ${
            sceneTexReady ? "opacity-0" : "opacity-100"
          }`}
        />
      )}
      <div
        ref={mountRef}
        className={`relative w-full h-full touch-none transition-opacity duration-150 ${
          sceneTexReady || !caseData.sceneImageUrl ? "opacity-100" : "opacity-0"
        } ${zoom > 1.05 ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"}`}
      />

      {/* Projected Markers ONLY for discovered evidence or active UV fingerprints (no spoilers!) */}
      {pins.map((p) => {
        if (!p.visible) return null;
        const isFp = p.kind === "fp";
        const isFocused = isFp ? focusedFpId === p.id : focusedEvidenceId === p.id;
        const maxW = Math.max(200, (mountRef.current?.clientWidth || 360) - 38);
        const maxH = Math.max(150, (mountRef.current?.clientHeight || 215) - 34);
        const minY = fullScreen ? 52 : 24;
        return (
          <button
            key={`${p.kind}-${p.id}`}
            type="button"
            onClick={() =>
              isFp ? onSelectFingerprint?.(p.id) : onSelectEvidence?.(p.id)
            }
            style={{
              left: `${Math.max(38, Math.min(p.x, maxW))}px`,
              top: `${Math.max(minY, Math.min(p.y, maxH))}px`,
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full text-[9.5px] font-black border shadow-md transition active:scale-95 flex items-center gap-1 ${
              isFp
                ? p.done
                  ? "bg-emerald-600 text-white border-emerald-200"
                  : isFocused
                  ? "bg-cyan-300 text-slate-950 border-white scale-110"
                  : "bg-indigo-950/95 text-cyan-200 border-cyan-400"
                : p.done
                ? "bg-emerald-600 text-white border-emerald-200"
                : isFocused
                ? "bg-amber-400 text-amber-950 border-white scale-110"
                : "bg-slate-900/95 text-sky-100 border-sky-300"
            }`}
          >
            {isFp ? (
              <>
                <Fingerprint className="w-3 h-3 shrink-0" />
                <span>{p.done ? "Terangkat" : "Sidik Jari"}</span>
              </>
            ) : p.done ? (
              `✓ ${p.label}`
            ) : (
              `🔍 ${p.label}`
            )}
          </button>
        );
      })}

      {/* Zoom / Reset Controls (locked front camera, solid background) */}
      <div className={`absolute ${topCtrlCls} right-2 flex items-center gap-1 z-20`}>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, +(z - 0.32).toFixed(2)))}
          className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-600 text-white flex items-center justify-center shadow active:scale-95"
          title="Perkecil"
          aria-label="Perkecil Tampilan"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.65, +(z + 0.32).toFixed(2)))}
          className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-600 text-white flex items-center justify-center shadow active:scale-95"
          title="Perbesar"
          aria-label="Perbesar Tampilan"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        {zoom > 1.05 && (
          <button
            type="button"
            onClick={() => resetViewRef.current?.()}
            className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-600 text-amber-300 flex items-center justify-center shadow active:scale-95"
            title="Reset Zoom"
            aria-label="Reset Zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
