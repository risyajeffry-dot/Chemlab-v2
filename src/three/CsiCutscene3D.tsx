import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { asstBuilder } from "./models";
import { SceneState } from "./Viewport3D";
import {
  applyStudioEnvironment,
  disposeObject3D,
  enableShadows,
  getOptimalDpr,
  getShadowMapType,
  isCoarseMobile,
  isSoftwareGl,
} from "./studioEnv";
import { SPECIAL_ASSISTANTS } from "../utils/specialAssistants";
import { CharacterLook, DEFAULT_ASSISTANT_LOOK } from "../utils/gameStore";

export interface CsiCutscene3DProps {
  caseId: string;
  phase: 0 | 1 | 2;
}

const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();

function makeLabelTexture(
  text: string,
  bg = "#7f1d1d",
  fg = "#fef3c7",
  border = "#fbbf24",
  subtext?: string
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (subtext) {
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(text, 256, 46);
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(subtext, 256, 92);
  } else {
    ctx.font = "bold 44px sans-serif";
    ctx.fillText(text, 256, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeTileTexture(
  baseHex: string,
  groutHex: string,
  cols = 8,
  rows = 8,
  hazardStripe = false
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 3;
  const cw = 512 / cols;
  const rh = 512 / rows;
  for (let i = 0; i <= cols; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cw, 0);
    ctx.lineTo(i * cw, 512);
    ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    ctx.beginPath();
    ctx.moveTo(0, j * rh);
    ctx.lineTo(512, j * rh);
    ctx.stroke();
  }
  if (hazardStripe) {
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 466, 512, 46);
    ctx.fillStyle = "#0f172a";
    for (let x = -40; x < 560; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 466);
      ctx.lineTo(x + 24, 466);
      ctx.lineTo(x + 4, 512);
      ctx.lineTo(x - 20, 512);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function makeBookshelfTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#3f1d0b";
  ctx.fillRect(0, 0, 512, 512);

  const spineColors = ["#991b1b", "#1e3a8a", "#065f46", "#92400e", "#4c1d95", "#b45309", "#334155"];
  const shelfRows = 4;
  const rowH = 512 / shelfRows;
  for (let r = 0; r < shelfRows; r++) {
    const topY = r * rowH;
    // Inner dark niche
    ctx.fillStyle = "#1c0d04";
    ctx.fillRect(18, topY + 12, 476, rowH - 28);
    // Books
    let bx = 26;
    let bi = r * 7;
    while (bx < 462) {
      const bw = 20 + ((bi * 13) % 16);
      const bh = rowH - 36 - ((bi * 11) % 24);
      ctx.fillStyle = spineColors[bi % spineColors.length];
      ctx.fillRect(bx, topY + rowH - 16 - bh, bw - 2, bh);
      ctx.fillStyle = "rgba(253, 224, 71, 0.55)";
      ctx.fillRect(bx + 3, topY + rowH - 16 - bh + 12, bw - 8, 5);
      bx += bw;
      bi++;
    }
    // Shelf plank
    ctx.fillStyle = "#78350f";
    ctx.fillRect(0, topY + rowH - 16, 512, 16);
  }
  ctx.strokeStyle = "#291102";
  ctx.lineWidth = 18;
  ctx.strokeRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeWindowTexture(night: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  if (night) {
    grad.addColorStop(0, "#020617");
    grad.addColorStop(1, "#1e3a8a");
  } else {
    grad.addColorStop(0, "#38bdf8");
    grad.addColorStop(0.7, "#bae6fd");
    grad.addColorStop(1, "#86efac");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  if (night) {
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(178, 86, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b1942";
    ctx.beginPath();
    ctx.arc(190, 80, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    [
      [44, 52],
      [96, 38],
      [62, 130],
      [212, 152],
      [130, 108],
      [50, 210],
    ].forEach(([sx, sy]) => {
      ctx.fillRect(sx, sy, 4, 4);
    });
  } else {
    // Soft clouds + green distant trees
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(72, 82, 26, 0, Math.PI * 2);
    ctx.arc(98, 76, 32, 0, Math.PI * 2);
    ctx.arc(128, 84, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(54, 340, 48, 0, Math.PI * 2);
    ctx.arc(135, 346, 56, 0, Math.PI * 2);
    ctx.arc(212, 338, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mullion window frame
  ctx.strokeStyle = night ? "#451a03" : "#cbd5e1";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 370);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 384);
  ctx.moveTo(0, 192);
  ctx.lineTo(256, 192);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makePeriodicTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#0284c7";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 248);
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TABEL PERIODIK UNSUR", 256, 32);

  const cellColors = ["#fca5a5", "#fdba74", "#fde047", "#86efac", "#7dd3fc", "#c4b5fd"];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 14; col++) {
      if (row === 0 && col > 0 && col < 13) continue;
      if (row === 1 && col > 1 && col < 9) continue;
      ctx.fillStyle = cellColors[(col + row) % cellColors.length];
      ctx.fillRect(28 + col * 33, 52 + row * 34, 29, 29);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1;
      ctx.strokeRect(28 + col * 33, 52 + row * 34, 29, 29);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeChecklistTargetMarker(): THREE.Group {
  const grp = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.3,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 28), ringMat);
  ring.rotation.x = Math.PI / 2;

  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.24, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    })
  );
  arrow.rotation.x = Math.PI;
  arrow.position.y = 0.58;
  arrow.name = "bobArrow";

  grp.add(ring, arrow);
  grp.visible = false;
  return grp;
}

function makeMouthFoamCluster(): { group: THREE.Group; puffs: THREE.Mesh[] } {
  const group = new THREE.Group();
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.02,
    transparent: true,
    opacity: 0.96,
  });
  const puffs: THREE.Mesh[] = [];
  const offsets = [
    [0, 0, 0, 0.085],
    [-0.07, -0.02, 0.02, 0.068],
    [0.075, -0.015, 0.02, 0.066],
    [-0.03, -0.07, 0.04, 0.072],
    [0.04, -0.065, 0.035, 0.064],
    [0.0, -0.11, 0.05, 0.055],
    [-0.08, -0.09, 0.01, 0.048],
    [0.09, -0.08, 0.01, 0.046],
    [0.02, 0.035, 0.03, 0.05],
  ];
  offsets.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), foamMat);
    m.position.set(x, y, z);
    m.userData = { basePos: new THREE.Vector3(x, y, z), speed: 1.5 + Math.random() * 2.2 };
    group.add(m);
    puffs.push(m);
  });
  group.visible = false;
  return { group, puffs };
}

interface BuildActorOpts {
  detective?: boolean;
  mood?: string;
  silhouette?: boolean;
  coatColor?: number | string;
  shirtColor?: number | string;
  tieColor?: number | string;
  vestColor?: number | string;
  gloveColor?: number | string;
  hatType?: "detective" | "fedora" | "cap" | "none";
  hatColor?: number | string;
  facialHair?: "mustache" | "none";
  noMask?: boolean;
  mouthExpr?: "smile" | "cough" | "shock" | "neutral";
}

function buildActor(
  camera: THREE.PerspectiveCamera,
  scene: THREE.Scene,
  look: Partial<CharacterLook>,
  opts: BuildActorOpts = {}
): {
  pivot: THREE.Group;
  charRoot: THREE.Group;
  tickChar: (t: number) => void;
} {
  const pivot = new THREE.Group();
  const charRoot = new THREE.Group();
  const fullLook: CharacterLook = { ...DEFAULT_ASSISTANT_LOOK, ...look };
  const isShadow = !!opts.silhouette;

  const fakeState = {
    pr: {
      m: opts.mood || "happy",
      detective: opts.detective ?? false,
      look: isShadow
        ? {
            ...fullLook,
            skinTone: "#334155",
            hairColor: "#0f172a",
          }
        : fullLook,
      coatColor: opts.coatColor ?? (isShadow ? 0x0f172a : undefined),
      shirtColor: opts.shirtColor ?? (isShadow ? 0x1e293b : undefined),
      tieColor: opts.tieColor,
      vestColor: opts.vestColor,
      gloveColor: opts.gloveColor,
      hatType: opts.hatType,
      hatColor: opts.hatColor,
      facialHair: opts.facialHair,
      noMask: opts.noMask,
      mouthExpr: opts.mouthExpr,
    },
  } as unknown as SceneState;

  const builderFn = asstBuilder(charRoot, fakeState, camera, scene);
  const tickChar = typeof builderFn === "function" ? builderFn : () => {};

  // Shift so feet / coat base sit flush on y = 0 inside pivot
  charRoot.position.y = 1.32;
  pivot.add(charRoot);

  return { pivot, charRoot, tickChar };
}

export const CsiCutscene3D: React.FC<CsiCutscene3DProps> = ({ caseId, phase }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<0 | 1 | 2>(phase);
  const phaseStartRef = useRef<number>(0);

  useEffect(() => {
    phaseRef.current = phase;
    phaseStartRef.current = performance.now();
  }, [phase, caseId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const isNightMurder = caseId === "csi_conan_murder";
    const bgHex =
      caseId === "csi_kantin_beracun"
        ? 0xfef3c7
        : caseId === "csi_sungai_biru"
        ? 0xbae6fd
        : isNightMurder
        ? 0x0b1224
        : caseId === "csi_conan_trophy_sabotage"
        ? 0x2a0a18
        : caseId === "csi_conan_poison_coffee"
        ? 0xe2e8f0
        : caseId === "csi_conan_chlorine_room"
        ? 0xdbeafe
        : 0xe2e8f0;
    scene.background = new THREE.Color(bgHex);
    // Intentionally NO exponential fog — keeps every 3D room, face, and clue razor-sharp!

    const w = container.clientWidth || 360;
    const h = container.clientHeight || 420;

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);
    camera.position.set(0, 2.2, 5.4);
    _camLookCurrent.set(0, 1.0, 0);
    camera.lookAt(_camLookCurrent);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isCoarseMobile,
        powerPreference: isCoarseMobile ? "default" : "high-performance",
        preserveDrawingBuffer: false,
      });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isNightMurder ? 1.12 : 1.1;
    renderer.setPixelRatio(getOptimalDpr("high", isCoarseMobile));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isSoftwareGl && !isCoarseMobile;
    renderer.shadowMap.type = getShadowMapType();
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const cleanupEnv = applyStudioEnvironment(renderer, scene);
    if ("environmentIntensity" in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.4;
    }

    // Calibrated crisp 3-point lighting (prevents blown-out white lab coats / skin!)
    const hemi = new THREE.HemisphereLight(
      isNightMurder ? 0xcbd5e1 : 0xf8fafc,
      isNightMurder ? 0x1e293b : 0x94a3b8,
      isNightMurder ? (isCoarseMobile ? 0.62 : 0.5) : isCoarseMobile ? 0.78 : 0.64
    );
    const keyLight = new THREE.DirectionalLight(
      isNightMurder ? 0xe0f2fe : 0xfffbeb,
      isNightMurder ? 0.86 : 1.14
    );
    keyLight.position.set(3.2, 6.2, 5.2);
    if (!isSoftwareGl && !isCoarseMobile) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(isCoarseMobile ? 512 : 1024, isCoarseMobile ? 512 : 1024);
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0003;
      keyLight.shadow.normalBias = 0.02;
    }
    const fillLight = new THREE.DirectionalLight(0xe0f2fe, isCoarseMobile ? 0.48 : 0.4);
    fillLight.position.set(-4.0, 2.6, 3.8);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, isNightMurder ? 0.56 : 0.44);
    rimLight.position.set(-2.2, 4.0, -4.5);
    if (isSoftwareGl || isCoarseMobile) {
      scene.add(new THREE.AmbientLight(0xffffff, isNightMurder ? 0.16 : 0.24));
    }
    scene.add(hemi, keyLight, fillLight, rimLight);

    const stage = new THREE.Group();
    scene.add(stage);
    const extraTextures: THREE.Texture[] = [];
    const trackTex = <T extends THREE.Texture>(tex: T): T => {
      extraTextures.push(tex);
      return tex;
    };

    const markers: THREE.Group[] = [];
    const customTicks: ((elapsed: number, phaseT: number, p: 0 | 1 | 2) => void)[] = [];

    // =====================================================================
    // CASE 1 & 2 (MUDAH): LAB PRAKTIKUM 3D WITH WALLS, SHELVES & PERIODIC BOARD
    // =====================================================================
    if (caseId === "csi_iodine_clock" || caseId === "csi_exothermic_acid") {
      const floorTex = trackTex(makeTileTexture("#e2e8f0", "#cbd5e1", 10, 10));
      const wallTex = trackTex(makeTileTexture("#f8fafc", "#cbd5e1", 10, 6));
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(9, 0.2, 7),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.75 })
      );
      floor.position.y = -0.75;
      stage.add(floor);

      const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(9, 5.2, 0.2),
        new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 })
      );
      backWall.position.set(0, 1.85, -2.6);
      const leftWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 5.2, 7),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82 })
      );
      leftWall.position.set(-4.4, 1.85, 0);
      const rightWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 5.2, 7),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82 })
      );
      rightWall.position.set(4.4, 1.85, 0);
      stage.add(backWall, leftWall, rightWall);

      // Periodic Table poster on back wall
      const ptTex = trackTex(makePeriodicTexture());
      const ptBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 1.25, 0.06),
        new THREE.MeshStandardMaterial({ map: ptTex, roughness: 0.45 })
      );
      ptBoard.position.set(-0.2, 2.35, -2.46);
      stage.add(ptBoard);

      // Bright lab window right back wall
      const winTex = trackTex(makeWindowTexture(false));
      const winFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2.0, 0.08),
        new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.35 })
      );
      winFrame.position.set(2.3, 2.25, -2.45);
      stage.add(winFrame);

      // Reagent wall cabinet left back wall
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 1.6, 0.4),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 })
      );
      cab.position.set(-2.6, 1.9, -2.35);
      const labSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.3, 0.05),
        new THREE.MeshStandardMaterial({
          map: trackTex(
            makeLabelTexture(
              caseId === "csi_iodine_clock" ? "LAB KINETIKA" : "LAB TERMOKIMIA",
              "#0f172a",
              "#38bdf8",
              "#0ea5e9"
            )
          ),
        })
      );
      labSign.position.set(-2.6, 2.85, -2.35);
      stage.add(cab, labSign);

      // Lab bench
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.18, 2.4),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
      );
      bench.position.y = -0.09;
      const benchBase = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.65, 2.1),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 })
      );
      benchBase.position.y = -0.5;
      stage.add(bench, benchBase);

      // Main reaction vessel
      const glassMat =
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshPhongMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.38,
              specular: 0xffffff,
              shininess: 110,
            })
          : new THREE.MeshPhysicalMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.38,
              roughness: 0.08,
              clearcoat: 1,
            });
      const mainGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.48, 1.15, 28),
        glassMat
      );
      mainGlass.position.set(-0.25, 0.58, 0.2);

      const liqMat = new THREE.MeshStandardMaterial({
        color: caseId === "csi_iodine_clock" ? 0xe0f2fe : 0xf1f5f9,
        transparent: true,
        opacity: 0.88,
        roughness: 0.18,
      });
      const mainLiq = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.44, 0.72, 24), liqMat);
      mainLiq.position.set(-0.25, 0.38, 0.2);
      stage.add(mainLiq, mainGlass);

      // Pouring flask
      const pourBottle = new THREE.Group();
      pourBottle.position.set(0.85, 1.45, 0.2);
      const bBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.72, 20),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85, roughness: 0.15 })
      );
      const bNeck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.14, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 })
      );
      bNeck.position.y = 0.44;
      pourBottle.add(bBody, bNeck);
      stage.add(pourBottle);

      // Steam / Bubbles puffs
      const puffs: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const pf = new THREE.Mesh(
          new THREE.SphereGeometry(0.11 + (i % 2) * 0.05, 10, 10),
          new THREE.MeshStandardMaterial({
            color: caseId === "csi_iodine_clock" ? 0xc7d2fe : 0xffffff,
            transparent: true,
            opacity: 0.72,
          })
        );
        pf.position.set(-0.25 + (i - 2.5) * 0.09, 1.0, 0.2);
        pf.visible = false;
        stage.add(pf);
        puffs.push(pf);
      }

      // Secondary labeled reagent bottle on right
      const bottle2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.72, 20),
        new THREE.MeshStandardMaterial({
          color: caseId === "csi_iodine_clock" ? 0xfef3c7 : 0xfecaca,
          roughness: 0.25,
        })
      );
      bottle2.position.set(1.1, 0.36, -0.1);
      const b2Label = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.18, 0.02),
        new THREE.MeshStandardMaterial({
          map: trackTex(
            makeLabelTexture(
              caseId === "csi_iodine_clock" ? "BOTOL B" : "ASAM PEKAT",
              "#1e293b",
              "#fef08a",
              "#f59e0b"
            )
          ),
        })
      );
      b2Label.position.set(1.1, 0.4, 0.17);
      stage.add(bottle2, b2Label);

      // Different practitioner character per Easy case
      const practLook: Partial<CharacterLook> =
        caseId === "csi_iodine_clock"
          ? { gender: "male", skinTone: "#d8ae91", hairColor: "#1e293b", headgear: "goggles" }
          : { gender: "female", hijab: true, hijabColor: "#0284c7", skinTone: "#f2c6a8", headgear: "goggles" };
      const pract = buildActor(camera, scene, practLook, { mood: "ask", noMask: true });
      pract.pivot.position.set(-1.65, -0.68, -0.75);
      pract.pivot.scale.setScalar(0.84);
      pract.pivot.rotation.y = 0.45;
      stage.add(pract.pivot);

      [
        [-0.25, 1.25, 0.2],
        [1.1, 0.9, -0.1],
      ].forEach(([mx, my, mz]) => {
        const m = makeChecklistTargetMarker();
        m.position.set(mx, my, mz);
        stage.add(m);
        markers.push(m);
      });

      customTicks.push((elapsed, phaseT, p) => {
        pract.tickChar(elapsed);
        if (p === 0) {
          pourBottle.visible = true;
          pourBottle.position.set(0.38, 1.48, 0.2);
          pourBottle.rotation.z = 0.85 + Math.sin(elapsed * 3) * 0.1;
          liqMat.color.setHex(caseId === "csi_iodine_clock" ? 0xe0f2fe : 0xf1f5f9);
          liqMat.emissive.setHex(0x000000);
          puffs.forEach((pf) => (pf.visible = false));
          _camPosTarget.set(0.1, 1.95, 4.3);
          _camLookTarget.set(0.1, 0.85, -0.1);
        } else if (p === 1) {
          pourBottle.visible = false;
          if (caseId === "csi_iodine_clock") {
            const snap = phaseT > 0.75;
            liqMat.color.setHex(snap ? 0x1e1b4b : 0xe0f2fe);
            liqMat.emissive.setHex(snap ? 0x312e81 : 0x000000);
            liqMat.emissiveIntensity = snap ? 0.5 : 0;
            puffs.forEach((pf, idx) => {
              pf.visible = snap;
              const cyc = (elapsed * 0.8 + idx * 0.2) % 1;
              pf.position.set(-0.25 + Math.sin(idx + elapsed) * 0.18, 1.05 + cyc * 0.6, 0.2);
              pf.scale.setScalar(Math.max(0.2, 1 - cyc * 0.7));
            });
          } else {
            liqMat.color.setHex(0xfef2f2);
            liqMat.emissive.setHex(0xef4444);
            liqMat.emissiveIntensity = 0.4 + Math.sin(elapsed * 10) * 0.18;
            puffs.forEach((pf, idx) => {
              pf.visible = true;
              const cyc = (elapsed * 1.4 + idx * 0.18) % 1;
              pf.position.set(-0.25 + Math.sin(idx * 2 + elapsed * 3) * 0.22, 0.95 + cyc * 0.95, 0.2);
              pf.scale.setScalar(0.5 + cyc * 0.8);
            });
          }
          _camPosTarget.set(-0.1, 1.5, 3.25);
          _camLookTarget.set(-0.22, 0.78, 0.15);
        } else {
          pourBottle.visible = false;
          puffs.forEach((pf) => (pf.visible = false));
          _camPosTarget.set(0.25, 2.1, 4.1);
          _camLookTarget.set(0.25, 0.75, 0.05);
        }
      });

    // =====================================================================
    // CASE 3 (SEDANG): SUNGAI BIRU WITH FACTORY, TREES & HILLS BACKGROUND
    // =====================================================================
    } else if (caseId === "csi_sungai_biru") {
      // Distant green hills + factory building silhouette
      const hillMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.88 });
      const hill1 = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 14), hillMat);
      hill1.scale.set(1.6, 0.55, 0.6);
      hill1.position.set(-2.1, 0.35, -3.5);
      const hill2 = new THREE.Mesh(new THREE.SphereGeometry(2.8, 20, 14), hillMat);
      hill2.scale.set(1.8, 0.6, 0.6);
      hill2.position.set(1.2, 0.4, -3.8);
      stage.add(hill1, hill2);

      // Brick Factory + Smokestacks on Right Bank Background
      const factoryMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.75 });
      const factoryBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 1.5), factoryMat);
      factoryBody.position.set(2.5, 0.9, -2.0);
      const factoryRoof = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.18, 1.65),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
      );
      factoryRoof.position.set(2.5, 1.78, -2.0);
      const stack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 1.6, 14),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
      );
      stack.position.set(2.9, 2.3, -2.2);
      const facSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.36, 0.08),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("PABRIK TEKSTIL", "#1e293b", "#7dd3fc", "#38bdf8")),
        })
      );
      facSign.position.set(2.4, 1.25, -1.2);
      stage.add(factoryBody, factoryRoof, stack, facSign);

      // Trees on Left Bank
      [-2.8, -1.9, -2.5].forEach((tx, idx) => {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.12, 0.9, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
        );
        trunk.position.set(tx, 0.65, -1.8 + idx * 0.95);
        const crown = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
        );
        crown.position.set(tx, 1.25, -1.8 + idx * 0.95);
        stage.add(trunk, crown);
      });

      // Grassy riverbanks
      const bankMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 });
      const bankL = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 9), bankMat);
      bankL.position.set(-3.1, 0.05, 0);
      const bankR = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 9), bankMat);
      bankR.position.set(3.1, 0.05, 0);
      stage.add(bankL, bankR);

      // Animated flowing water plane
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.9,
      });
      const uTime = { value: 0 };
      waterMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = uTime;
        shader.vertexShader =
          `uniform float uTime;\n` +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
             transformed.z += sin(position.x * 3.5 + uTime * 2.8) * 0.035 + cos(position.y * 2.5 - uTime * 2.2) * 0.03;`
          );
      };
      const water = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9, 24, 32), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.06;
      stage.add(water);

      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 2.2, 20),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.45 })
      );
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(1.5, 0.72, -0.4);
      stage.add(pipe);

      const wasteStream = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.28, 0.85, 16),
        new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          emissive: 0x0369a1,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.88,
        })
      );
      wasteStream.position.set(0.42, 0.36, -0.4);
      wasteStream.rotation.z = 0.3;
      stage.add(wasteStream);

      const plume = new THREE.Mesh(
        new THREE.CircleGeometry(0.85, 24),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.55, roughness: 0.3 })
      );
      plume.rotation.x = -Math.PI / 2;
      plume.position.set(0.15, 0.08, -0.2);
      stage.add(plume);

      const fishes: THREE.Group[] = [];
      for (let i = 0; i < 4; i++) {
        const fg = new THREE.Group();
        const fBody = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.35 })
        );
        fBody.scale.set(1.6, 0.7, 0.6);
        const fTail = new THREE.Mesh(
          new THREE.ConeGeometry(0.09, 0.14, 8),
          new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.4 })
        );
        fTail.rotation.z = -Math.PI / 2;
        fTail.position.x = -0.22;
        fg.add(fBody, fTail);
        fg.position.set(-0.5 + (i % 2) * 0.65, 0.08, 0.45 + i * 0.48);
        stage.add(fg);
        fishes.push(fg);
      }

      [
        [-0.75, 0.25, -1.6],
        [0.35, 0.35, -0.35],
        [1.15, 0.4, 1.3],
      ].forEach(([mx, my, mz]) => {
        const m = makeChecklistTargetMarker();
        m.position.set(mx, my, mz);
        stage.add(m);
        markers.push(m);
      });

      customTicks.push((elapsed, phaseT, p) => {
        uTime.value = elapsed;
        wasteStream.scale.set(1 + Math.sin(elapsed * 8) * 0.1, 1, 1 + Math.cos(elapsed * 8) * 0.1);
        plume.scale.setScalar(0.85 + Math.sin(elapsed * 2) * 0.18 + (p >= 1 ? 0.45 : 0));

        if (p === 0) {
          fishes.forEach((f, idx) => {
            f.rotation.x = 0;
            f.position.x = -0.45 + Math.sin(elapsed * 2 + idx) * 0.28;
            f.position.y = 0.04;
          });
          _camPosTarget.set(0.2, 2.4, 4.9);
          _camLookTarget.set(0.2, 0.65, -0.5);
        } else if (p === 1) {
          const flip = THREE.MathUtils.clamp(phaseT / 1.1, 0, 1);
          fishes.forEach((f, idx) => {
            f.rotation.x = flip * Math.PI;
            f.position.y = 0.11 + Math.sin(elapsed * 2.5 + idx) * 0.025;
          });
          _camPosTarget.set(-0.3, 1.9, 4.1);
          _camLookTarget.set(0.0, 0.25, 0.65);
        } else {
          fishes.forEach((f) => {
            f.rotation.x = Math.PI;
            f.position.y = 0.11;
          });
          _camPosTarget.set(0.2, 3.1, 4.7);
          _camLookTarget.set(0.15, 0.35, -0.2);
        }
      });

    // =====================================================================
    // CASE 4 (SEDANG): KANTIN BERACUN WITH TILED WALL, WINDOW & CLARISYHA
    // =====================================================================
    } else if (caseId === "csi_kantin_beracun") {
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(9, 0.16, 7),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeTileTexture("#fef9c3", "#fde047", 10, 10)),
          roughness: 0.72,
        })
      );
      floor.position.y = -0.08;
      stage.add(floor);

      // Tiled canteen back wall + sunny window + KANTIN SEKOLAH sign
      const cWall = new THREE.Mesh(
        new THREE.BoxGeometry(9, 4.8, 0.2),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeTileTexture("#fffbeb", "#fcd34d", 10, 6)),
          roughness: 0.78,
        })
      );
      cWall.position.set(0, 2.3, -2.5);
      const canteenBanner = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.56, 0.08),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("KANTIN SEKOLAH", "#0f766e", "#fef9c3", "#f59e0b")),
        })
      );
      canteenBanner.position.set(0.2, 2.95, -2.35);
      const cWin = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.65, 0.08),
        new THREE.MeshStandardMaterial({ map: trackTex(makeWindowTexture(false)), roughness: 0.4 })
      );
      cWin.position.set(2.3, 2.0, -2.35);
      stage.add(cWall, canteenBanner, cWin);

      // Bakso Food Cart ("GEROBAK BAKSO") on Left
      const cart = new THREE.Group();
      cart.position.set(-1.55, 0, -0.55);
      cart.rotation.y = 0.42;
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
      const cartBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.85), woodMat);
      cartBody.position.y = 0.72;
      const cartTop = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 0.08, 0.92),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
      );
      cartTop.position.y = 1.32;
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
      [-0.55, 0.55].forEach((wx) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 18), wheelMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.22, 0.43);
        cart.add(wheel);
      });
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.14, 1.1),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
      );
      awning.position.set(0, 2.28, 0);
      awning.rotation.x = 0.08;
      [-0.72, 0.72].forEach((px) => {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 1.0, 10),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.3 })
        );
        pole.position.set(px, 1.8, -0.35);
        cart.add(pole);
      });
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.34, 0.06),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("GEROBAK BAKSO", "#991b1b", "#fef08a", "#fbbf24")),
          roughness: 0.45,
        })
      );
      sign.position.set(0, 2.08, 0.5);
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.24, 0.34, 22),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
      );
      pot.position.set(-0.28, 1.52, 0);
      cart.add(cartBody, cartTop, awning, sign, pot);
      stage.add(cart);

      // Canteen Table Center-Right
      const table = new THREE.Group();
      table.position.set(0.35, 0, 0.42);
      const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.09, 1.05),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 })
      );
      tableTop.position.y = 0.92;
      const tableLegMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 });
      [
        [-0.78, -0.4],
        [0.78, -0.4],
        [-0.78, 0.4],
        [0.78, 0.4],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.9, 10), tableLegMat);
        leg.position.set(lx, 0.45, lz);
        table.add(leg);
      });
      table.add(tableTop);
      stage.add(table);

      // 3 Dishes
      const baksoGrp = new THREE.Group();
      baksoGrp.position.set(-0.18, 0.97, 0.48);
      const bowl = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.01, 0),
            new THREE.Vector2(0.14, 0.02),
            new THREE.Vector2(0.24, 0.16),
            new THREE.Vector2(0.22, 0.17),
            new THREE.Vector2(0.12, 0.04),
          ],
          24
        ),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
      );
      const broth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.18, 0.04, 20),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.2, transparent: true, opacity: 0.88 })
      );
      broth.position.y = 0.12;
      const ballMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.45 });
      [
        [-0.06, 0.15, 0.03, 0.06],
        [0.06, 0.15, 0.04, 0.055],
        [0.0, 0.16, -0.05, 0.058],
      ].forEach(([bx, by, bz, r]) => {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), ballMat);
        ball.position.set(bx, by, bz);
        baksoGrp.add(ball);
      });
      baksoGrp.add(bowl, broth);
      stage.add(baksoGrp);

      const esGrp = new THREE.Group();
      esGrp.position.set(0.35, 0.97, 0.35);
      const glassCup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.08, 0.32, 20),
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshPhongMaterial({
              color: 0xf472b6,
              transparent: true,
              opacity: 0.72,
              specular: 0xffffff,
              shininess: 100,
            })
          : new THREE.MeshPhysicalMaterial({
              color: 0xf472b6,
              transparent: true,
              opacity: 0.72,
              roughness: 0.1,
              clearcoat: 1,
            })
      );
      glassCup.position.y = 0.16;
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 })
      );
      straw.position.set(0.03, 0.24, 0);
      straw.rotation.z = -0.22;
      esGrp.add(glassCup, straw);
      stage.add(esGrp);

      const tahuGrp = new THREE.Group();
      tahuGrp.position.set(0.88, 0.97, 0.48);
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.15, 0.03, 22),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 })
      );
      plate.position.y = 0.015;
      const tahuMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
      [-0.06, 0.06].forEach((tx, idx) => {
        const tahu = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.1), tahuMat);
        tahu.position.set(tx, 0.06, idx === 0 ? -0.02 : 0.03);
        tahu.rotation.y = idx * 0.4;
        tahuGrp.add(tahu);
      });
      tahuGrp.add(plate);
      stage.add(tahuGrp);

      // Clarisyha
      const clarisyha = buildActor(camera, scene, SPECIAL_ASSISTANTS.clarisyha.look, { mood: "happy" });
      clarisyha.pivot.position.set(1.38, 0, -0.35);
      clarisyha.pivot.scale.setScalar(0.84);
      clarisyha.pivot.rotation.y = -0.32;
      stage.add(clarisyha.pivot);

      const spoon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.012, 0.42, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
      );
      spoon.position.set(0.92, 1.32, 0.15);
      spoon.rotation.z = 0.65;
      stage.add(spoon);

      const { group: foamCluster, puffs: foamPuffs } = makeMouthFoamCluster();
      foamCluster.position.set(0.0, 1.54, 0.52);
      clarisyha.pivot.add(foamCluster);

      const bubbleMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.9,
      });
      const mouthBubbles: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.038 + (i % 3) * 0.014, 10, 10), bubbleMat);
        b.position.set((i - 2.5) * 0.06, 1.55, 0.52);
        b.visible = false;
        clarisyha.pivot.add(b);
        mouthBubbles.push(b);
      }

      [
        [-0.18, 1.15, 0.48],
        [0.35, 1.25, 0.35],
        [0.88, 1.1, 0.48],
      ].forEach(([mx, my, mz]) => {
        const m = makeChecklistTargetMarker();
        m.position.set(mx, my, mz);
        stage.add(m);
        markers.push(m);
      });

      customTicks.push((elapsed, phaseT, p) => {
        clarisyha.tickChar(elapsed);
        if (p === 0) {
          clarisyha.pivot.position.set(1.38, 0, -0.35);
          clarisyha.pivot.rotation.set(0, -0.32, 0);
          spoon.visible = true;
          const chew = Math.sin(elapsed * 4.5);
          spoon.position.set(0.95 + chew * 0.16, 1.26 + Math.abs(chew) * 0.24, 0.18);
          spoon.rotation.z = 0.5 + chew * 0.35;
          foamCluster.visible = false;
          mouthBubbles.forEach((b) => (b.visible = false));
          _camPosTarget.set(0.15, 2.05, 4.95);
          _camLookTarget.set(0.15, 1.18, 0.0);
        } else if (p === 1) {
          spoon.visible = false;
          const fallProg = THREE.MathUtils.clamp((phaseT - 0.5) / 1.35, 0, 1);
          const easedFall = 1 - Math.pow(1 - fallProg, 3);
          const tremble = fallProg < 0.7 ? Math.sin(elapsed * 26) * 0.06 * (1 - fallProg) : 0;
          clarisyha.pivot.position.set(
            1.38 + easedFall * 0.35 + tremble,
            easedFall * 0.26,
            -0.35 + easedFall * 0.25
          );
          clarisyha.pivot.rotation.set(easedFall * 0.18, -0.32 - easedFall * 0.25, -easedFall * 1.42);
          const foamActive = phaseT > 0.35;
          foamCluster.visible = foamActive;
          const foamScale = THREE.MathUtils.clamp((phaseT - 0.35) / 0.9, 0.2, 1.15);
          foamCluster.scale.setScalar(foamScale + Math.sin(elapsed * 7) * 0.08);
          foamPuffs.forEach((pf, idx) => {
            const base = pf.userData.basePos as THREE.Vector3;
            pf.scale.setScalar(1 + Math.sin(elapsed * 6 + idx * 1.1) * 0.18);
            pf.position.set(base.x, base.y + Math.sin(elapsed * 4 + idx) * 0.012, base.z);
          });
          mouthBubbles.forEach((b, idx) => {
            b.visible = foamActive;
            const cycle = (elapsed * 0.9 + idx * 0.22) % 1;
            b.position.set(Math.sin(idx * 2.1 + elapsed * 3) * 0.11, 1.52 + cycle * 0.42, 0.54);
            b.scale.setScalar(Math.max(0.1, 1 - cycle * 0.7));
          });
          _camPosTarget.set(1.15, 1.65, 3.85);
          _camLookTarget.set(1.25, 0.75, 0.05);
        } else {
          spoon.visible = false;
          clarisyha.pivot.position.set(1.73, 0.26, -0.1);
          clarisyha.pivot.rotation.set(0.18, -0.57, -1.42);
          foamCluster.visible = true;
          foamCluster.scale.setScalar(1.0 + Math.sin(elapsed * 4) * 0.06);
          mouthBubbles.forEach((b) => (b.visible = false));
          _camPosTarget.set(0.28, 2.35, 3.85);
          _camLookTarget.set(0.32, 1.05, 0.35);
        }
      });

    // =====================================================================
    // CASE 5 (SULIT 1): TEH PAHIT PROF. HARTONO — RUANG KERJA MALAM TERKUNCI
    // =====================================================================
    } else if (caseId === "csi_conan_murder") {
      // Warm mahogany floor + Persian burgundy rug
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(9.5, 0.2, 7.5),
        new THREE.MeshStandardMaterial({ color: 0x3b1f0e, roughness: 0.68 })
      );
      floor.position.y = -0.1;
      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.03, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 })
      );
      rug.position.set(0, 0.015, 0.15);
      stage.add(floor, rug);

      // Mahogany study walls
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.82 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.2, 0.2), wallMat);
      backWall.position.set(0, 2.5, -2.5);
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.2, 7.5), wallMat);
      leftWall.position.set(-4.3, 2.5, 0);
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.2, 7.5), wallMat);
      rightWall.position.set(4.3, 2.5, 0);
      stage.add(backWall, leftWall, rightWall);

      // Left-back Locked Study Door with Brass Padlock
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 3.1, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x5c2e0e, roughness: 0.65 })
      );
      door.position.set(-2.65, 1.55, -2.36);
      const padlock = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.24, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.25 })
      );
      padlock.position.set(-2.15, 1.38, -2.26);
      stage.add(door, padlock);

      // Center-back Mahogany Bookshelf
      const shelfTex = trackTex(makeBookshelfTexture());
      const shelfMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 3.1, 0.36),
        new THREE.MeshStandardMaterial({ map: shelfTex, roughness: 0.72 })
      );
      shelfMesh.position.set(-0.25, 1.55, -2.28);
      stage.add(shelfMesh);

      // Right-back Moonlit Window + Velvet Navy Curtains
      const nightWin = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 2.35, 0.08),
        new THREE.MeshStandardMaterial({ map: trackTex(makeWindowTexture(true)), roughness: 0.35 })
      );
      nightWin.position.set(2.15, 1.95, -2.38);
      const curtainMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.82 });
      const curL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.6, 12), curtainMat);
      curL.position.set(1.28, 1.9, -2.28);
      const curR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.6, 12), curtainMat);
      curR.position.set(3.02, 1.9, -2.28);
      stage.add(nightWin, curL, curR);

      // Warm Green Glass Banker's Desk Lamp
      const bankerLamp = new THREE.Group();
      bankerLamp.position.set(-0.82, 0.99, -0.32);
      const lampStand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 0.48, 14),
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 })
      );
      lampStand.position.y = 0.24;
      const lampShade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.42, 14, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({
          color: 0x16a34a,
          emissive: 0x22c55e,
          emissiveIntensity: 0.45,
          roughness: 0.2,
        })
      );
      lampShade.rotation.z = Math.PI / 2;
      lampShade.position.y = 0.48;
      const deskLampLight = new THREE.PointLight(0xfde68a, 1.4, 5.5, 1.6);
      deskLampLight.position.set(0, 0.4, 0.15);
      bankerLamp.add(lampStand, lampShade, deskLampLight);
      stage.add(bankerLamp);

      // Mahogany Executive Desk
      const deskTop = new THREE.Mesh(
        new THREE.BoxGeometry(2.65, 0.12, 1.35),
        new THREE.MeshStandardMaterial({ color: 0x5c2e0e, roughness: 0.48 })
      );
      deskTop.position.set(0, 0.92, 0.05);
      const deskBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.86, 1.15),
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65 })
      );
      deskBody.position.set(0, 0.43, 0.05);
      stage.add(deskTop, deskBody);

      // Porcelain Teacup + Saucer + Hollow Ice Cube
      const saucer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.12, 0.03, 20),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
      );
      saucer.position.set(-0.32, 1.0, 0.34);
      const teaCup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.08, 0.16, 18),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      teaCup.position.set(-0.32, 1.09, 0.34);
      const teaFluid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.02, 16),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.15 })
      );
      teaFluid.position.set(-0.32, 1.16, 0.34);
      const iceCube = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.09, 0.09),
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.68, roughness: 0.1 })
          : new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.68, roughness: 0.1 })
      );
      iceCube.position.set(-0.48, 1.48, 0.34);
      stage.add(saucer, teaCup, teaFluid, iceCube);

      // Open Leather Agenda Book with "19-6-20-6" code
      const agendaTex = trackTex(makeLabelTexture("19-6-20-6", "#fef3c7", "#7f1d1d", "#92400e", "AGENDA PROF."));
      const agendaBook = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.05, 0.4),
        new THREE.MeshStandardMaterial({ map: agendaTex, roughness: 0.55 })
      );
      agendaBook.position.set(0.32, 1.01, 0.32);
      stage.add(agendaBook);

      // Steel Trash Bin on Right + Crumpled Blue Glove sticking out
      const bin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.19, 0.52, 20),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.35 })
      );
      bin.position.set(1.52, 0.26, 0.45);
      const thrownGlove = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 })
      );
      thrownGlove.scale.set(1.2, 0.65, 1.0);
      thrownGlove.position.set(1.52, 0.54, 0.45);
      thrownGlove.visible = false;
      stage.add(bin, thrownGlove);

      // Characters: Pak Darto (Security Cap), Intruder (Fedora + Blue Gloves), Prof. Hartono (Silver Hair + Mustache)
      const pakDarto = buildActor(
        camera,
        scene,
        { gender: "male", hairColor: "#1e293b", skinTone: "#c69270", headgear: "none" },
        { coatColor: 0x1e3a8a, shirtColor: 0x93c5fd, hatType: "cap", hatColor: 0x172554, noMask: true, mood: "happy" }
      );
      pakDarto.pivot.position.set(-1.55, 0, -0.35);
      pakDarto.pivot.scale.setScalar(0.84);
      pakDarto.pivot.rotation.y = 0.65;

      const fedoraIntruder = buildActor(
        camera,
        scene,
        { gender: "male", hairColor: "#0f172a", skinTone: "#334155", headgear: "glasses" },
        { silhouette: true, hatType: "fedora", hatColor: 0x0f172a, gloveColor: 0x38bdf8, mood: "ask" }
      );
      fedoraIntruder.pivot.position.set(-1.05, 0, -1.05);
      fedoraIntruder.pivot.scale.setScalar(0.84);
      fedoraIntruder.pivot.rotation.y = 0.4;

      const profHartono = buildActor(
        camera,
        scene,
        { gender: "male", hairColor: "#e2e8f0", hairStyle: "short", skinTone: "#e5c2a8", headgear: "glasses" },
        { coatColor: 0x78350f, shirtColor: 0xfef3c7, tieColor: 0x991b1b, facialHair: "mustache", noMask: true, mood: "scold" }
      );
      profHartono.pivot.position.set(0.15, 0, -0.82);
      profHartono.pivot.scale.setScalar(0.86);
      stage.add(pakDarto.pivot, fedoraIntruder.pivot, profHartono.pivot);

      const uvSpots: THREE.Mesh[] = [];
      [
        [1.52, 0.54, 0.45],
        [-2.15, 1.38, -2.18],
      ].forEach(([ux, uy, uz], idx) => {
        const g = new THREE.Mesh(
          new THREE.CircleGeometry(0.22, 20),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x06b6d4,
            emissiveIntensity: 1.4,
            transparent: true,
            opacity: 0.9,
          })
        );
        if (idx === 0) g.rotation.x = -Math.PI / 2;
        g.position.set(ux, uy, uz);
        g.visible = false;
        stage.add(g);
        uvSpots.push(g);
      });

      [
        [-0.32, 1.3, 0.34],
        [0.32, 1.15, 0.32],
        [1.52, 0.72, 0.45],
      ].forEach(([mx, my, mz]) => {
        const m = makeChecklistTargetMarker();
        m.position.set(mx, my, mz);
        stage.add(m);
        markers.push(m);
      });

      customTicks.push((elapsed, phaseT, p) => {
        pakDarto.tickChar(elapsed);
        fedoraIntruder.tickChar(elapsed);
        profHartono.tickChar(elapsed);

        if (p === 0) {
          pakDarto.pivot.visible = phaseT < 1.2;
          pakDarto.pivot.position.set(-1.55 - Math.max(0, phaseT - 0.5) * 1.1, 0, -0.35);
          fedoraIntruder.pivot.visible = true;
          const sneak = THREE.MathUtils.clamp((phaseT - 0.4) / 1.2, 0, 1);
          fedoraIntruder.pivot.position.set(-0.95 + sneak * 1.45, 0, -0.95 + sneak * 0.45);
          fedoraIntruder.pivot.rotation.y = 0.45 - sneak * 0.6;
          iceCube.visible = true;
          iceCube.position.set(-0.32, Math.max(1.13, 1.55 - sneak * 0.45), 0.34);
          thrownGlove.visible = sneak > 0.75;
          profHartono.pivot.position.set(0.25, 0, -0.85);
          profHartono.pivot.rotation.set(0, -0.15, 0);
          uvSpots.forEach((u) => (u.visible = false));
          _camPosTarget.set(-0.8, 2.25, 4.75);
          _camLookTarget.set(0.05, 1.1, -0.2);
        } else if (p === 1) {
          pakDarto.pivot.visible = false;
          fedoraIntruder.pivot.visible = false;
          iceCube.visible = true;
          iceCube.position.set(-0.32, 1.13, 0.34);
          thrownGlove.visible = true;
          const collapse = THREE.MathUtils.clamp((phaseT - 0.55) / 1.15, 0, 1);
          const eased = 1 - Math.pow(1 - collapse, 3);
          const shake = collapse < 0.7 ? Math.sin(elapsed * 22) * 0.04 * (1 - collapse) : 0;
          profHartono.pivot.position.set(0.18 + shake, -eased * 0.14, -0.78 + eased * 0.42);
          profHartono.pivot.rotation.set(eased * 1.05, 0, -eased * 0.25);
          uvSpots.forEach((u) => (u.visible = false));
          _camPosTarget.set(0.35, 1.95, 3.65);
          _camLookTarget.set(0.15, 1.05, -0.1);
        } else {
          pakDarto.pivot.visible = false;
          fedoraIntruder.pivot.visible = false;
          thrownGlove.visible = true;
          profHartono.pivot.position.set(0.18, -0.14, -0.36);
          profHartono.pivot.rotation.set(1.05, 0, -0.25);
          uvSpots.forEach((u, idx) => {
            u.visible = true;
            u.scale.setScalar(1 + Math.sin(elapsed * 5 + idx) * 0.16);
          });
          _camPosTarget.set(-0.25, 2.6, 4.25);
          _camLookTarget.set(0.15, 0.95, 0.05);
        }
      });

    // =====================================================================
    // CASE 6 (SULIT 2): KOPI MANIS PAK HENDRA — PANTRY & RUANG RAPAT SIANG
    // =====================================================================
    } else if (caseId === "csi_conan_poison_coffee") {
      // Bright modern tiled office floor & beige/slate walls
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(10, 0.2, 7.5),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeTileTexture("#f1f5f9", "#cbd5e1", 12, 10)),
          roughness: 0.65,
        })
      );
      floor.position.y = -0.1;
      const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(10, 5.2, 0.2),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 })
      );
      backWall.position.set(0, 2.5, -2.5);
      stage.add(floor, backWall);

      // Left Whiteboard ("RAPAT LAB 14:00") + Sunny Office Window Center
      const whiteboard = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.2, 0.07),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("RAPAT LAB 14:00", "#ffffff", "#0f172a", "#475569", "AGENDA PROYEK")),
          roughness: 0.35,
        })
      );
      whiteboard.position.set(-2.1, 2.25, -2.35);
      const officeWin = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 1.85, 0.08),
        new THREE.MeshStandardMaterial({ map: trackTex(makeWindowTexture(false)), roughness: 0.35 })
      );
      officeWin.position.set(0.1, 2.25, -2.36);
      stage.add(whiteboard, officeWin);

      // Left Conference Table + "U.C. CHEM" Coffee Mug + Meeting Notebook
      const confTable = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.1, 1.35),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 })
      );
      confTable.position.set(-1.35, 0.9, 0.25);
      [-2.35, -0.35].forEach((lx) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.85, 12),
          new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 })
        );
        leg.position.set(lx, 0.42, 0.25);
        stage.add(leg);
      });
      const coffeeMug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.1, 0.22, 18),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.25 })
      );
      coffeeMug.position.set(-0.95, 1.06, 0.35);
      const coffeeSurface = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.02, 16),
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.2 })
      );
      coffeeSurface.position.set(-0.95, 1.17, 0.35);
      const notebook = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.04, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 })
      );
      notebook.position.set(-1.6, 0.97, 0.38);
      stage.add(confTable, coffeeMug, coffeeSurface, notebook);

      // Right Pantry Counter + Stainless Ice Cube Machine + Unlabeled Clear Bottle + Dropped Pipette
      const pantryCounter = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.96, 1.15),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 })
      );
      pantryCounter.position.set(1.85, 0.48, -0.55);
      const counterTop = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 0.08, 1.22),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 })
      );
      counterTop.position.set(1.85, 0.98, -0.55);
      const pantrySign = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.36, 0.06),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("PANTRY & ES", "#0f766e", "#fef08a", "#38bdf8")),
        })
      );
      pantrySign.position.set(1.85, 2.75, -2.35);

      const iceMachine = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 1.02, 0.68),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.28 })
      );
      iceMachine.position.set(2.3, 1.52, -0.65);
      const iceLabel = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.22, 0.04),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("MESIN ES", "#0284c7", "#ffffff", "#e0f2fe")),
        })
      );
      iceLabel.position.set(2.3, 1.72, -0.3);

      // Wall shelf with clear unlabeled bottle
      const wallShelf = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 0.06, 0.35),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 })
      );
      wallShelf.position.set(1.35, 1.85, -2.18);
      const unlabeledBottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.12, 0.34, 16),
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78, roughness: 0.1 })
          : new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78, roughness: 0.1 })
      );
      unlabeledBottle.position.set(1.35, 2.05, -2.15);

      // Dropped glass pipette on pantry floor/counter edge
      const pipette = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.012, 0.48, 10),
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85, roughness: 0.1 })
          : new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85, roughness: 0.1 })
      );
      pipette.rotation.z = Math.PI / 2 - 0.18;
      pipette.position.set(1.55, 1.06, -0.15);
      stage.add(pantryCounter, counterTop, pantrySign, iceMachine, iceLabel, wallShelf, unlabeledBottle, pipette);

      // Characters: Suspect with Glasses at Pantry + Victim Pak Hendra at Left Conference Table
      const pantrySuspect = buildActor(
        camera,
        scene,
        { gender: "male", hairColor: "#1e293b", skinTone: "#475569", headgear: "glasses" },
        { silhouette: true, coatColor: 0x1e293b, shirtColor: 0x0f172a, noMask: true, mood: "panic" }
      );
      pantrySuspect.pivot.position.set(1.45, 0, -0.9);
      pantrySuspect.pivot.scale.setScalar(0.84);
      pantrySuspect.pivot.rotation.y = -0.35;

      const pakHendra = buildActor(
        camera,
        scene,
        { gender: "male", hairColor: "#451a03", hairStyle: "short", skinTone: "#d8ae91", headgear: "glasses" },
        { coatColor: 0x334155, shirtColor: 0x0284c7, tieColor: 0xf59e0b, facialHair: "mustache", noMask: true, mood: "scold" }
      );
      pakHendra.pivot.position.set(-1.35, 0, -0.65);
      pakHendra.pivot.scale.setScalar(0.85);
      pakHendra.pivot.rotation.y = 0.25;
      stage.add(pantrySuspect.pivot, pakHendra.pivot);

      const uvSpots: THREE.Mesh[] = [];
      [
        [1.55, 1.04, -0.15],
        [-1.6, 1.01, 0.38],
      ].forEach(([ux, uy, uz]) => {
        const g = new THREE.Mesh(
          new THREE.CircleGeometry(0.22, 20),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x06b6d4,
            emissiveIntensity: 1.4,
            transparent: true,
            opacity: 0.9,
          })
        );
        g.rotation.x = -Math.PI / 2;
        g.position.set(ux, uy, uz);
        g.visible = false;
        stage.add(g);
        uvSpots.push(g);
      });

      [
        [-0.95, 1.32, 0.35],
        [1.35, 2.35, -2.15],
        [1.55, 1.25, -0.15],
      ].forEach(([mx, my, mz]) => {
        const m = makeChecklistTargetMarker();
        m.position.set(mx, my, mz);
        stage.add(m);
        markers.push(m);
      });

      customTicks.push((elapsed, phaseT, p) => {
        pantrySuspect.tickChar(elapsed);
        pakHendra.tickChar(elapsed);

        if (p === 0) {
          // Camera zooms to RIGHT Pantry: hurried figure fumbles & drops pipette!
          pantrySuspect.pivot.visible = true;
          const rush = Math.sin(elapsed * 4.5) * 0.14;
          pantrySuspect.pivot.position.set(1.45 + rush, 0, -0.88);
          const drop = THREE.MathUtils.clamp((phaseT - 0.5) / 0.8, 0, 1);
          pipette.position.set(1.55, 1.48 - drop * 0.42, -0.15);
          pakHendra.pivot.position.set(-1.35, 0, -0.65);
          pakHendra.pivot.rotation.set(0, 0.25, 0);
          uvSpots.forEach((u) => (u.visible = false));
          _camPosTarget.set(1.9, 2.05, 3.35);
          _camLookTarget.set(1.65, 1.15, -0.5);
        } else if (p === 1) {
          // Camera pans LEFT to Conference Room: Pak Hendra drinks coffee & collapses!
          pantrySuspect.pivot.visible = false;
          pipette.position.set(1.55, 1.06, -0.15);
          const collapse = THREE.MathUtils.clamp((phaseT - 0.45) / 1.1, 0, 1);
          const eased = 1 - Math.pow(1 - collapse, 3);
          const dizzy = collapse < 0.65 ? Math.sin(elapsed * 18) * 0.06 * (1 - collapse) : 0;
          pakHendra.pivot.position.set(-1.35 + dizzy, eased * 0.18, -0.65 + eased * 0.35);
          pakHendra.pivot.rotation.set(eased * 0.35, 0.25, -eased * 1.25);
          uvSpots.forEach((u) => (u.visible = false));
          _camPosTarget.set(-1.3, 1.95, 3.6);
          _camLookTarget.set(-1.2, 0.95, 0.15);
        } else {
          // Wide forensic pan showing both Conference Mug & Pantry Pipette + UV spots
          pantrySuspect.pivot.visible = false;
          pakHendra.pivot.position.set(-1.35, 0.18, -0.3);
          pakHendra.pivot.rotation.set(0.35, 0.25, -1.25);
          uvSpots.forEach((u, idx) => {
            u.visible = true;
            u.scale.setScalar(1 + Math.sin(elapsed * 5 + idx) * 0.15);
          });
          _camPosTarget.set(0.25, 2.75, 5.25);
          _camLookTarget.set(0.2, 1.05, -0.35);
        }
      });

    // =====================================================================
    // CASE 7 (SULIT 3): RUANG STERILISASI KLORIN — KERAMIK LAB & PINTU K3
    // =====================================================================
    } else if (caseId === "csi_conan_chlorine_room") {
      // Mint-white tiled floor & walls with yellow-black safety hazard stripe
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(9.5, 0.2, 7.5),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeTileTexture("#ecfeff", "#94a3b8", 12, 10)),
          roughness: 0.62,
        })
      );
      floor.position.y = -0.1;
      const wallTex = trackTex(makeTileTexture("#f8fafc", "#94a3b8", 10, 6, true));
      const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(9.5, 5.2, 0.2),
        new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7 })
      );
      backWall.position.set(0, 2.5, -2.5);
      stage.add(floor, backWall);

      // Stainless Autoclave Machine on Far Left
      const autoclave = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.85, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.72, roughness: 0.3 })
      );
      autoclave.position.set(-2.25, 0.92, -1.65);
      const gauge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
      );
      gauge.rotation.x = Math.PI / 2;
      gauge.position.set(-2.25, 1.5, -1.16);
      stage.add(autoclave, gauge);

      // Wall Schedule Board ("JADWAL STERIL" -> "FUMIGASI!")
      const schedBoardClean = trackTex(makeLabelTexture("JADWAL STERIL", "#ffffff", "#0f766e", "#0284c7", "15.50 WIB"));
      const schedBoardFake = trackTex(makeLabelTexture("FUMIGASI GAS!", "#991b1b", "#fef08a", "#facc15", "DILARANG MASUK"));
      const schedMat = new THREE.MeshStandardMaterial({ map: schedBoardClean, roughness: 0.38 });
      const schedBoard = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 0.06), schedMat);
      schedBoard.position.set(-0.35, 2.15, -2.35);
      stage.add(schedBoard);

      // Heavy Steel Safety Door with Round Glass Porthole + Louver Vent + Black K3 Tape Strips
      const doorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 3.0, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.38 })
      );
      doorFrame.position.set(1.55, 1.5, -1.75);
      const porthole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.19, 22),
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65, roughness: 0.1 })
          : new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65, roughness: 0.1 })
      );
      porthole.rotation.x = Math.PI / 2;
      porthole.position.set(1.55, 1.9, -1.75);
      const doorHandle = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.06, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 })
      );
      doorHandle.position.set(1.02, 1.25, -1.62);

      // Black K3 Duct Tape strips + Roll on floor
      const tapeStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.22, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 })
      );
      tapeStrip.position.set(1.55, 0.52, -1.65);
      tapeStrip.visible = false;
      const tapeRoll = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.06, 12, 24),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 })
      );
      tapeRoll.rotation.x = Math.PI / 2;
      tapeRoll.position.set(1.15, 0.06, -0.95);
      stage.add(doorFrame, porthole, doorHandle, tapeStrip, tapeRoll);

      // Yellow Mop Bucket + Tipped Bleach & Acid Bottles + Swirling Cl2 Gas Cloud
      const bucket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.24, 0.48, 20),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 })
      );
      bucket.position.set(-0.75, 0.24, 0.18);
      const bucketFluid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.29, 0.04, 18),
        new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x84cc16, emissiveIntensity: 0.45 })
      );
      bucketFluid.position.set(-0.75, 0.45, 0.18);
      const bleachBottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.1, 0.32, 14),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
      );
      bleachBottle.position.set(-1.15, 0.72, 0.2);
      bleachBottle.rotation.z = -0.85;
      const acidBottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.1, 0.32, 14),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.3 })
      );
      acidBottle.position.set(-0.35, 0.72, 0.2);
      acidBottle.rotation.z = 0.85;
      stage.add(bucket, bucketFluid, bleachBottle, acidBottle);

      const gasCloud: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) {
        const gm = new THREE.Mesh(
          new THREE.SphereGeometry(0.24 + (i % 3) * 0.06, 12, 12),
          new THREE.MeshStandardMaterial({
            color: 0xbef264,
            emissive: 0x84cc16,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.46,
          })
        );
        gm.position.set(-0.75 + Math.cos(i) * 0.35, 0.75 + i * 0.14, 0.18 + Math.sin(i) * 0.2);
        stage.add(gm);
        gasCloud.push(gm);
      }

      // Victim: Kak Dimas (NO glasses, messy dark hair, mint shirt) + Suspect in K3 coat
      const kakDimas = buildActor(
        camera,
        scene,
        { gender: "male", hairColor: "#292524", hairStyle: "spiky", skinTone: "#e2b89a", headgear: "none" },
        { coatColor: 0xf8fafc, shirtColor: 0x10b981, noMask: true, mouthExpr: "cough", mood: "panic" }
      );
      kakDimas.pivot.position.set(0.35, 0, -0.35);
      kakDimas.pivot.scale.setScalar(0.84);
      kakDimas.pivot.rotation.y = -0.25;

      const k3Suspect = buildActor(
        camera,
        scene,
        { gender: "male", hairColor: "#0f172a", skinTone: "#334155", headgear: "goggles" },
        { silhouette: true, coatColor: 0x1e3a8a, shirtColor: 0x0f172a, mood: "ask" }
      );
      k3Suspect.pivot.position.set(1.55, 0, -0.95);
      k3Suspect.pivot.scale.setScalar(0.84);
      k3Suspect.pivot.rotation.y = -0.5;
      stage.add(kakDimas.pivot, k3Suspect.pivot);

      const uvSpots: THREE.Mesh[] = [];
      [
        [1.15, 0.08, -0.95],
        [1.02, 1.25, -1.52],
      ].forEach(([ux, uy, uz], idx) => {
        const g = new THREE.Mesh(
          new THREE.CircleGeometry(0.22, 20),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x06b6d4,
            emissiveIntensity: 1.4,
            transparent: true,
            opacity: 0.9,
          })
        );
        if (idx === 0) g.rotation.x = -Math.PI / 2;
        g.position.set(ux, uy, uz);
        g.visible = false;
        stage.add(g);
        uvSpots.push(g);
      });

      [
        [-0.75, 0.85, 0.18],
        [1.15, 0.35, -0.95],
        [-0.35, 2.15, -2.15],
      ].forEach(([mx, my, mz]) => {
        const m = makeChecklistTargetMarker();
        m.position.set(mx, my, mz);
        stage.add(m);
        markers.push(m);
      });

      customTicks.push((elapsed, phaseT, p) => {
        kakDimas.tickChar(elapsed);
        k3Suspect.tickChar(elapsed);
        gasCloud.forEach((gm, idx) => {
          gm.position.y = 0.72 + ((elapsed * 0.45 + idx * 0.18) % 1) * 1.35;
          gm.scale.setScalar(0.8 + Math.sin(elapsed * 2 + idx) * 0.22);
        });

        if (p === 0) {
          // Inside room: bottles pour into yellow bucket, Cl2 cloud erupts, Kak Dimas coughs!
          schedMat.map = schedBoardClean;
          tapeStrip.visible = false;
          k3Suspect.pivot.visible = false;
          const shake = Math.sin(elapsed * 16) * 0.04;
          kakDimas.pivot.position.set(0.35 + shake, 0, -0.35);
          kakDimas.pivot.rotation.set(0, -0.25, 0);
          uvSpots.forEach((u) => (u.visible = false));
          _camPosTarget.set(-0.6, 1.85, 3.65);
          _camLookTarget.set(-0.35, 0.9, -0.25);
        } else if (p === 1) {
          // Corridor angle: Kak Dimas collapses inside while K3 suspect seals door vent & changes board!
          schedMat.map = schedBoardFake;
          tapeStrip.visible = phaseT > 0.4;
          k3Suspect.pivot.visible = true;
          k3Suspect.pivot.position.set(1.4 + Math.sin(elapsed * 3) * 0.12, 0, -0.95);
          const collapse = THREE.MathUtils.clamp((phaseT - 0.35) / 1.0, 0, 1);
          const eased = 1 - Math.pow(1 - collapse, 3);
          kakDimas.pivot.position.set(0.35, eased * 0.24, -0.35);
          kakDimas.pivot.rotation.set(eased * 0.25, -0.25, -eased * 1.42);
          uvSpots.forEach((u) => (u.visible = false));
          _camPosTarget.set(1.8, 2.05, 3.85);
          _camLookTarget.set(0.55, 1.1, -1.0);
        } else {
          schedMat.map = schedBoardFake;
          tapeStrip.visible = true;
          k3Suspect.pivot.visible = false;
          kakDimas.pivot.position.set(0.35, 0.24, -0.35);
          kakDimas.pivot.rotation.set(0.25, -0.25, -1.42);
          uvSpots.forEach((u, idx) => {
            u.visible = true;
            u.scale.setScalar(1 + Math.sin(elapsed * 5 + idx) * 0.15);
          });
          _camPosTarget.set(0.2, 2.35, 4.15);
          _camLookTarget.set(0.2, 1.0, -0.95);
        }
      });

    // =====================================================================
    // CASE 8 (SULIT 4): SABOTASE GELAS JURI — PANGGUNG AUDITORIUM & PIALA
    // =====================================================================
    } else {
      // Dark polished oak auditorium stage floor + Crimson Velvet Curtains + Banner
      const stageFloor = new THREE.Mesh(
        new THREE.BoxGeometry(9.8, 0.2, 7.5),
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.35 })
      );
      stageFloor.position.y = -0.1;
      const backdrop = new THREE.Mesh(
        new THREE.BoxGeometry(9.8, 5.2, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.85 })
      );
      backdrop.position.set(0, 2.5, -2.5);
      stage.add(stageFloor, backdrop);

      // Crimson velvet stage curtains left & right
      const velvetMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 });
      [-3.1, -2.55, 2.55, 3.1].forEach((cx) => {
        const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 4.6, 16), velvetMat);
        drape.position.set(cx, 2.2, -2.15);
        stage.add(drape);
      });

      // Celebratory Stage Banner
      const stageBanner = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.72, 0.08),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("FINAL KARYA ILMIAH", "#7f1d1d", "#fef08a", "#fbbf24", "MALAM PENGANUGERAHAN")),
        })
      );
      stageBanner.position.set(0, 2.8, -2.32);
      stage.add(stageBanner);

      // Royal-blue Draped Judges' Table ("MEJA JURI")
      const jTableTop = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.1, 1.25),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
      );
      jTableTop.position.set(-0.15, 0.92, 0.15);
      const jDrape = new THREE.Mesh(
        new THREE.BoxGeometry(2.68, 0.88, 1.18),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.72 })
      );
      jDrape.position.set(-0.15, 0.44, 0.15);
      const jSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.34, 0.04),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("MEJA JURI", "#1e3a8a", "#fef08a", "#fbbf24")),
        })
      );
      jSign.position.set(-0.15, 0.52, 0.76);
      stage.add(jTableTop, jDrape, jSign);

      // Crystal Glass + Crumpled Wet Tissue + Pastel Greeting Card + Flower Basket
      const crystalGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.075, 0.28, 20),
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshPhongMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72, specular: 0xffffff, shininess: 110 })
          : new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1 })
      );
      crystalGlass.position.set(-0.52, 1.11, 0.26);

      const tissueCluster = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
      );
      tissueCluster.scale.set(1.2, 0.65, 1.0);
      tissueCluster.position.set(0.32, 1.03, 0.34);

      const pastelCard = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.02, 0.24),
        new THREE.MeshStandardMaterial({
          map: trackTex(makeLabelTexture("SELAMAT!", "#fbcfe8", "#831843", "#f472b6")),
        })
      );
      pastelCard.position.set(0.68, 0.99, 0.32);
      pastelCard.rotation.y = -0.25;

      // Flower Basket
      const flowerPot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.13, 0.24, 14),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 })
      );
      flowerPot.position.set(0.86, 1.09, -0.08);
      [0xf472b6, 0xfbbf24, 0xfb7185].forEach((fc, fi) => {
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 10),
          new THREE.MeshStandardMaterial({ color: fc, roughness: 0.5 })
        );
        fl.position.set(0.86 + (fi - 1) * 0.08, 1.25 + (fi % 2) * 0.05, -0.08);
        stage.add(fl);
      });
      stage.add(crystalGlass, tissueCluster, pastelCard, flowerPot);

      // Golden Trophy on Velvet Pedestal on Right
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.38, 1.05, 20),
        new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 })
      );
      pedestal.position.set(1.62, 0.52, -0.15);
      const trophyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.18 });
      const trophyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 16), trophyMat);
      trophyBase.position.set(1.62, 1.11, -0.15);
      const trophyCup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.11, 0.36, 18), trophyMat);
      trophyCup.position.set(1.62, 1.36, -0.15);
      stage.add(pedestal, trophyBase, trophyCup);

      // Warm stage spotlight onto Trophy & Judges' Table
      const stageSpot = new THREE.SpotLight(0xfde68a, 2.2, 10, Math.PI / 4, 0.5, 1.2);
      stageSpot.position.set(0.2, 4.2, 1.8);
      stage.add(stageSpot);

      // Characters: Female Saboteur w/ Ponytail + Pastel Ribbon, and Victim Dr. Maya (Crimson Blazer, Chestnut Ponytail)
      const pastelSuspect = buildActor(
        camera,
        scene,
        { gender: "female", hijab: false, hairStyle: "ponytail", hairColor: "#1e1b4b", skinTone: "#334155", headgear: "none" },
        { silhouette: true, coatColor: 0x3b0764, shirtColor: 0xf472b6, mood: "panic" }
      );
      pastelSuspect.pivot.position.set(0.45, 0, -0.62);
      pastelSuspect.pivot.scale.setScalar(0.84);
      pastelSuspect.pivot.rotation.y = -0.35;

      const drMaya = buildActor(
        camera,
        scene,
        { gender: "female", hijab: false, hairStyle: "ponytail", hairColor: "#5c2e0e", skinTone: "#e9c1a6", headgear: "glasses" },
        { coatColor: 0x991b1b, shirtColor: 0xfef3c7, noMask: true, mouthExpr: "cough", mood: "scold" }
      );
      drMaya.pivot.position.set(-0.65, 0, -0.68);
      drMaya.pivot.scale.setScalar(0.85);
      drMaya.pivot.rotation.y = 0.22;
      stage.add(pastelSuspect.pivot, drMaya.pivot);

      const uvSpots: THREE.Mesh[] = [];
      [
        [0.68, 1.02, 0.32],
        [1.62, 1.08, -0.15],
      ].forEach(([ux, uy, uz]) => {
        const g = new THREE.Mesh(
          new THREE.CircleGeometry(0.22, 20),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x06b6d4,
            emissiveIntensity: 1.4,
            transparent: true,
            opacity: 0.9,
          })
        );
        g.rotation.x = -Math.PI / 2;
        g.position.set(ux, uy, uz);
        g.visible = false;
        stage.add(g);
        uvSpots.push(g);
      });

      [
        [-0.52, 1.35, 0.26],
        [0.32, 1.25, 0.34],
        [0.68, 1.18, 0.32],
      ].forEach(([mx, my, mz]) => {
        const m = makeChecklistTargetMarker();
        m.position.set(mx, my, mz);
        stage.add(m);
        markers.push(m);
      });

      customTicks.push((elapsed, phaseT, p) => {
        pastelSuspect.tickChar(elapsed);
        drMaya.tickChar(elapsed);

        if (p === 0) {
          // Low-right camera: Saboteur nervously dabs spill & drops tissue + card by flower basket!
          pastelSuspect.pivot.visible = true;
          pastelSuspect.pivot.position.set(0.35 + Math.sin(elapsed * 3.8) * 0.16, 0, -0.58);
          tissueCluster.position.set(0.32 + Math.sin(elapsed * 6) * 0.08, 1.03, 0.34);
          drMaya.pivot.visible = false;
          uvSpots.forEach((u) => (u.visible = false));
          _camPosTarget.set(1.45, 1.85, 3.65);
          _camLookTarget.set(0.15, 1.08, 0.1);
        } else if (p === 1) {
          // Close left-front on Dr. Maya: sips crystal glass, chokes/coughs in pain!
          pastelSuspect.pivot.visible = false;
          drMaya.pivot.visible = true;
          tissueCluster.position.set(0.32, 1.03, 0.34);
          const coughBob = Math.sin(elapsed * 14) * 0.05;
          const slump = THREE.MathUtils.clamp((phaseT - 0.5) / 1.0, 0, 1);
          drMaya.pivot.position.set(-0.62 + coughBob, -slump * 0.08, -0.65);
          drMaya.pivot.rotation.set(slump * 0.32, 0.22, -slump * 0.38);
          uvSpots.forEach((u) => (u.visible = false));
          _camPosTarget.set(-0.95, 1.88, 3.4);
          _camLookTarget.set(-0.48, 1.18, 0.05);
        } else {
          // Regal full stage framing + UV glows on card & trophy base
          pastelSuspect.pivot.visible = false;
          drMaya.pivot.visible = true;
          drMaya.pivot.position.set(-0.62, -0.08, -0.65);
          drMaya.pivot.rotation.set(0.32, 0.22, -0.38);
          uvSpots.forEach((u, idx) => {
            u.visible = true;
            u.scale.setScalar(1 + Math.sin(elapsed * 5 + idx) * 0.15);
          });
          _camPosTarget.set(0.2, 2.38, 4.55);
          _camLookTarget.set(0.25, 1.05, 0.05);
        }
      });
    }

    enableShadows(stage, !isSoftwareGl, true);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 32);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 32);
        }
      };
      frameId = window.setTimeout(poll, 4);
    }

    let firstFrame = true;
    let lastDraw = 0;
    function tick(now = performance.now()) {
      if (disposed) return;
      if (document.hidden) {
        if (!isSoftwareGl) {
          frameId = requestAnimationFrame(tick);
        } else {
          frameId = window.setTimeout(() => tick(performance.now()), 120);
        }
        return;
      }
      if (isCoarseMobile && !firstFrame && now - lastDraw < 33) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastDraw = now;
      const dt = Math.min(0.05, clock.getDelta() || 0.016);
      const elapsed = clock.getElapsedTime();
      const p = phaseRef.current;
      const phaseT = (now - phaseStartRef.current) / 1000;

      markers.forEach((m, idx) => {
        m.visible = p === 2;
        if (p === 2) {
          const bob = Math.sin(elapsed * 4.2 + idx * 0.9) * 0.08;
          const arrow = m.getObjectByName("bobArrow");
          if (arrow) arrow.position.y = 0.56 + bob;
          m.rotation.y = elapsed * 1.1;
        }
      });

      customTicks.forEach((fn) => fn(elapsed, phaseT, p));

      if (firstFrame) {
        firstFrame = false;
        camera.position.copy(_camPosTarget);
        _camLookCurrent.copy(_camLookTarget);
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosTarget.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosTarget.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosTarget.z, 4.5, dt);
        _camLookCurrent.x = THREE.MathUtils.damp(_camLookCurrent.x, _camLookTarget.x, 4.5, dt);
        _camLookCurrent.y = THREE.MathUtils.damp(_camLookCurrent.y, _camLookTarget.y, 4.5, dt);
        _camLookCurrent.z = THREE.MathUtils.damp(_camLookCurrent.z, _camLookTarget.z, 4.5, dt);
      }
      camera.lookAt(_camLookCurrent);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick(performance.now());

    let lastW = w;
    let lastH = h;
    const ro = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        const nw = Math.max(120, Math.round(entry.contentRect.width));
        const nh = Math.max(120, Math.round(entry.contentRect.height));
        if (nw === lastW && nh === lastH) continue;
        lastW = nw;
        lastH = nh;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
        renderer.render(scene, camera);
      }
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      extraTextures.forEach((t) => t.dispose());
      disposeObject3D(stage);
      cleanupEnv();
      try {
        renderer.forceContextLoss();
      } catch {}
      renderer.dispose();
    };
  }, [caseId]);

  return <div ref={mountRef} className="w-full h-full relative overflow-hidden" />;
};
