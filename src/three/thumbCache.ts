import * as THREE from "three";
import { IG } from "../data/chemistry";
import { MD, mdl, prepMdl } from "./models";
import { disposeObject3D, isCoarseMobile, isSoftwareGl } from "./studioEnv";
import { setTextureRenderer } from "./textures";
import { SceneBuilder, SceneState } from "./Viewport3D";

const THUMB_SIZE = isCoarseMobile ? 96 : 192;
const MAX_CACHE_ENTRIES = isCoarseMobile ? 160 : 220;
const FRAME_BUDGET_MS = isCoarseMobile ? 6 : 11;

const thumbCache = new Map<string, string>();
const thumbListeners = new Map<string, Set<(url: string) => void>>();
const renderQueue: Array<{ key: string; renderFn: () => string | null }> = [];
const queuedKeys = new Set<string>();
let queueRafId = 0;

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCam: THREE.PerspectiveCamera | null = null;
let webglBroken = false;

function encodeCanvasThumb(canvas: HTMLCanvasElement): string {
  if (isCoarseMobile) {
    const webp = canvas.toDataURL("image/webp", 0.85);
    if (webp.startsWith("data:image/webp")) return webp;
  }
  return canvas.toDataURL("image/png");
}

function setCachedThumb(key: string, url: string) {
  if (thumbCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = thumbCache.keys().next().value;
    if (firstKey !== undefined) thumbCache.delete(firstKey);
  }
  thumbCache.set(key, url);
}

function ensureOffscreen(): {
  rd: THREE.WebGLRenderer;
  sc: THREE.Scene;
  ca: THREE.PerspectiveCamera;
} | null {
  if (webglBroken) return null;
  if (sharedRenderer && sharedScene && sharedCam) {
    return { rd: sharedRenderer, sc: sharedScene, ca: sharedCam };
  }
  try {
    const rd = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !isCoarseMobile,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: isCoarseMobile ? "default" : "high-performance",
    });
    rd.setPixelRatio(1);
    rd.setSize(THUMB_SIZE, THUMB_SIZE, false);
    rd.outputColorSpace = THREE.SRGBColorSpace;
    rd.toneMapping = THREE.ACESFilmicToneMapping;
    rd.toneMappingExposure = 1.1;
    rd.setClearColor(0x000000, 0);
    setTextureRenderer(rd, isCoarseMobile || isSoftwareGl ? 2 : 8);

    rd.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      sharedRenderer = null;
      sharedScene = null;
      sharedCam = null;
    });

    // Bright studio 3-point + hemisphere lighting (zero PMREM compile stall)
    const sc = new THREE.Scene();
    const amb = new THREE.AmbientLight(0xffffff, 0.78);
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0xe2e8f0, 0.72);
    const dir = new THREE.DirectionalLight(0xfff8ee, 1.18);
    dir.position.set(4, 6, 5);
    const fill = new THREE.DirectionalLight(0xdbeafe, 0.45);
    fill.position.set(-4.5, 2.5, 4.0);
    const rim = new THREE.DirectionalLight(0xbae6fd, 0.52);
    rim.position.set(-3.5, 3, -4);
    sc.add(amb, hemi, dir, fill, rim);

    const ca = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    sharedRenderer = rd;
    sharedScene = sc;
    sharedCam = ca;
    return { rd, sc, ca };
  } catch {
    webglBroken = true;
    return null;
  }
}

function renderItemThumbNow(k: string, mode: "shelf" | "prep", ml?: number): string | null {
  const ctx = ensureOffscreen();
  if (!ctx) return null;

  const { rd, sc, ca } = ctx;
  const it = IG[k];
  const builderKey = mode === "prep" ? prepMdl(k, it?.kind) : mdl(k);
  const builder = MD[builderKey];
  if (!builder) return null;

  if (ca.aspect !== 1 || ca.fov !== 38) {
    ca.fov = 38;
    ca.aspect = 1;
    ca.updateProjectionMatrix();
  }
  rd.setSize(THUMB_SIZE, THUMB_SIZE, false);

  const pivot = new THREE.Group();
  const g = new THREE.Group();
  pivot.add(g);

  const isDish = mode === "prep" && (it?.kind === "fresh" || it?.kind === "metal");
  const st: SceneState = {
    rx: 0,
    ry: 0,
    z: 1,
    drag: false,
    pr: {
      c: it?.c ?? "#bfe3ff",
      f: it?.f ?? "",
      q: ml !== undefined ? `${ml.toFixed(1)} mL` : it?.q ?? "",
      n: it?.n ?? k,
      k,
      kind: it?.kind,
      op: it?.op,
      dish: isDish,
    },
  };

  const tk = builder(g, st, ca, sc);
  if (tk) tk(0.25);

  if (builderKey.startsWith("mol_")) {
    pivot.rotation.set(0.24, -0.45, 0.08);
  } else if (builderKey === "watchGlass" || isDish) {
    pivot.rotation.set(0.42, -0.35, 0);
  } else if (builderKey === "bottle" || builderKey === "powder") {
    pivot.rotation.set(0.14, -0.18, 0);
  } else if (builderKey === "senter") {
    pivot.rotation.set(0.2, -0.55, 0.12);
  } else if (builderKey === "termo") {
    pivot.rotation.set(0.1, -0.2, -0.32);
  } else {
    pivot.rotation.set(0.18, -0.32, 0);
  }

  pivot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(pivot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  g.position.sub(center);
  const maxDim = Math.max(size.x, size.y, size.z, 0.5);
  const dist = (maxDim * 1.48) / Math.tan((ca.fov * Math.PI) / 360);
  ca.position.set(0, 0.08 * maxDim, dist * 0.62);
  ca.lookAt(0, 0, 0);

  sc.add(pivot);
  let dataUrl: string | null = null;
  try {
    if (!rd.getContext().isContextLost()) {
      rd.render(sc, ca);
      dataUrl = encodeCanvasThumb(rd.domElement);
    } else {
      sharedRenderer = null;
      sharedScene = null;
      sharedCam = null;
    }
  } catch {
    dataUrl = null;
  }
  sc.remove(pivot);
  disposeObject3D(pivot);
  return dataUrl;
}

export interface CustomSceneThumbOpts {
  build: SceneBuilder;
  cam?: [number, number, number];
  lookAt?: [number, number, number];
  fov?: number;
  initRx?: number;
  initRy?: number;
  aspect?: number;
  pr?: Record<string, any>;
}

function renderCustomThumbNow(opts: CustomSceneThumbOpts): string | null {
  const ctx = ensureOffscreen();
  if (!ctx) return null;

  const { rd, sc, ca } = ctx;
  const aspect = Math.max(0.5, Math.min(2.4, opts.aspect ?? 1.1));
  const w = Math.round(THUMB_SIZE * Math.min(1.4, Math.max(0.85, aspect)));
  const h = THUMB_SIZE;
  rd.setSize(w, h, false);

  ca.fov = opts.fov ?? 40;
  ca.aspect = w / h;
  ca.updateProjectionMatrix();

  const cam = opts.cam ?? [0, 1.15, 5.0];
  const lookAt = opts.lookAt ?? [0, 0, 0];
  ca.position.set(...cam);
  ca.lookAt(...lookAt);

  const g = new THREE.Group();
  g.rotation.set(opts.initRx ?? 0.28, opts.initRy ?? 0, 0);

  const st: SceneState = {
    rx: opts.initRx ?? 0.28,
    ry: opts.initRy ?? 0,
    z: 1,
    drag: false,
    pr: opts.pr || {},
  };

  const tk = opts.build(g, st, ca, sc);
  if (typeof tk === "function") tk(0.25);

  sc.add(g);
  let dataUrl: string | null = null;
  try {
    if (!rd.getContext().isContextLost()) {
      rd.render(sc, ca);
      dataUrl = encodeCanvasThumb(rd.domElement);
    } else {
      sharedRenderer = null;
      sharedScene = null;
      sharedCam = null;
    }
  } catch {
    dataUrl = null;
  }
  sc.remove(g);
  disposeObject3D(g);
  return dataUrl;
}

function drainQueue() {
  queueRafId = 0;
  const start = performance.now();
  while (renderQueue.length > 0) {
    const job = renderQueue.shift()!;
    queuedKeys.delete(job.key);
    let url = thumbCache.get(job.key) ?? null;
    if (!url) {
      url = job.renderFn();
      if (url) {
        setCachedThumb(job.key, url);
      }
    }
    if (url) {
      const listeners = thumbListeners.get(job.key);
      if (listeners) {
        listeners.forEach((cb) => cb(url!));
        thumbListeners.delete(job.key);
      }
    } else {
      thumbListeners.delete(job.key);
    }
    if (performance.now() - start >= FRAME_BUDGET_MS) {
      break;
    }
  }
  if (renderQueue.length > 0) {
    queueRafId = requestAnimationFrame(drainQueue);
  } else if (sharedRenderer) {
    sharedRenderer.renderLists.dispose();
  }
}

function enqueueThumbJob(
  cacheKey: string,
  renderFn: () => string | null,
  onReady: (url: string) => void
): () => void {
  let set = thumbListeners.get(cacheKey);
  if (!set) {
    set = new Set();
    thumbListeners.set(cacheKey, set);
  }
  set.add(onReady);

  if (!queuedKeys.has(cacheKey)) {
    queuedKeys.add(cacheKey);
    renderQueue.push({ key: cacheKey, renderFn });
    if (!queueRafId) {
      queueRafId = requestAnimationFrame(drainQueue);
    }
  }

  return () => {
    const cur = thumbListeners.get(cacheKey);
    if (cur) {
      cur.delete(onReady);
      if (cur.size === 0) {
        thumbListeners.delete(cacheKey);
      }
    }
  };
}

export function peek3DThumb(k: string, mode: "shelf" | "prep" = "shelf", ml?: number): string | null {
  const mlTag = ml !== undefined ? `:${ml.toFixed(1)}` : "";
  return thumbCache.get(`${mode}:${k}${mlTag}`) ?? null;
}

export function request3DThumb(
  k: string,
  mode: "shelf" | "prep" = "shelf",
  ml: number | undefined,
  onReady: (url: string) => void
): () => void {
  const mlTag = ml !== undefined ? `:${ml.toFixed(1)}` : "";
  const cacheKey = `${mode}:${k}${mlTag}`;
  const existing = thumbCache.get(cacheKey);
  if (existing) {
    onReady(existing);
    return () => {};
  }
  return enqueueThumbJob(cacheKey, () => renderItemThumbNow(k, mode, ml), onReady);
}

export function peekCustom3DThumb(cacheKey: string): string | null {
  return thumbCache.get(cacheKey) ?? null;
}

export function requestCustom3DThumb(
  cacheKey: string,
  opts: CustomSceneThumbOpts,
  onReady: (url: string) => void
): () => void {
  const existing = thumbCache.get(cacheKey);
  if (existing) {
    onReady(existing);
    return () => {};
  }
  return enqueueThumbJob(cacheKey, () => renderCustomThumbNow(opts), onReady);
}

export function get3DThumb(k: string, mode: "shelf" | "prep" = "shelf", ml?: number): string | null {
  const mlTag = ml !== undefined ? `:${ml.toFixed(1)}` : "";
  const cacheKey = `${mode}:${k}${mlTag}`;
  const existing = thumbCache.get(cacheKey);
  if (existing) return existing;
  const dataUrl = renderItemThumbNow(k, mode, ml);
  if (dataUrl) {
    setCachedThumb(cacheKey, dataUrl);
  }
  return dataUrl;
}
