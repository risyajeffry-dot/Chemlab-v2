import * as THREE from "three";
import { SpecialAssistantId } from "../utils/specialAssistants";

interface ExclusionBox {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

interface GlassesHealSpec {
  leftCenter: [number, number];
  rightCenter: [number, number];
  rx: number;
  ry: number;
  rimBand: number;
  lumaThreshold: number;
  bridgeBox: [number, number, number, number]; // x1, y1, x2, y2
  leftEyeKeep: ExclusionBox;
  rightEyeKeep: ExclusionBox;
  browKeepYMax: number;
}

interface FaceCropSpec {
  url: string;
  baseSkin: string;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  padX?: number;
  padY?: number;
  maskScaleX: number;
  maskScaleY: number;
  maskInnerRadius: number;
  maskOuterRadius: number;
  healGlasses?: GlassesHealSpec;
}

const FACE_SPECS: Record<SpecialAssistantId, FaceCropSpec> = {
  sarah: {
    url: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00_af0be0bc.jpeg",
    baseSkin: "#dfbaa0",
    sx: 0.315,
    sy: 0.145,
    sw: 0.4,
    sh: 0.42,
    padX: 76,
    padY: 44,
    maskScaleX: 0.8,
    maskScaleY: 0.92,
    maskInnerRadius: 0.28,
    maskOuterRadius: 0.44,
  },
  clarisyha: {
    url: "/assets/aistudio/tripo_head_clarisyha.png",
    baseSkin: "#d8ae91",
    sx: 0.305,
    sy: 0.215,
    sw: 0.415,
    sh: 0.445,
    maskScaleX: 0.86,
    maskScaleY: 0.94,
    maskInnerRadius: 0.3,
    maskOuterRadius: 0.46,
    healGlasses: {
      leftCenter: [0.241, 0.465],
      rightCenter: [0.764, 0.465],
      rx: 0.212,
      ry: 0.144,
      rimBand: 0.042,
      lumaThreshold: 112,
      bridgeBox: [0.43, 0.35, 0.58, 0.44],
      leftEyeKeep: { cx: 0.265, cy: 0.411, rx: 0.115, ry: 0.072 },
      rightEyeKeep: { cx: 0.723, cy: 0.411, rx: 0.115, ry: 0.072 },
      browKeepYMax: 0.303,
    },
  },
  azzaki: {
    url: "/assets/aistudio/tripo_head_azzaki.png",
    baseSkin: "#cfa07b",
    sx: 0.25,
    sy: 0.2,
    sw: 0.55,
    sh: 0.75,
    maskScaleX: 0.87,
    maskScaleY: 0.99,
    maskInnerRadius: 0.28,
    maskOuterRadius: 0.45,
    healGlasses: {
      leftCenter: [0.255, 0.48],
      rightCenter: [0.764, 0.465],
      rx: 0.195,
      ry: 0.145,
      rimBand: 0.046,
      lumaThreshold: 105,
      bridgeBox: [0.42, 0.36, 0.6, 0.54],
      leftEyeKeep: { cx: 0.265, cy: 0.44, rx: 0.12, ry: 0.058 },
      rightEyeKeep: { cx: 0.735, cy: 0.432, rx: 0.12, ry: 0.058 },
      browKeepYMax: 0.36,
    },
  },
};

const faceTextureCache: Partial<Record<SpecialAssistantId, THREE.CanvasTexture>> = {};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function insideEllipse(nx: number, ny: number, box: ExclusionBox): boolean {
  const dx = (nx - box.cx) / box.rx;
  const dy = (ny - box.cy) / box.ry;
  return dx * dx + dy * dy <= 1.0;
}

function healGlassesRimPixels(
  ctx: CanvasRenderingContext2D,
  size: number,
  padX: number,
  padY: number,
  spec: GlassesHealSpec
): void {
  const drawW = size - padX * 2;
  const drawH = size - padY * 2;
  const imgData = ctx.getImageData(0, 0, size, size);
  const src = new Uint8ClampedArray(imgData.data);
  const dst = imgData.data;

  const isRimZone = (nx: number, ny: number): boolean => {
    if (ny < spec.browKeepYMax) return false;
    if (insideEllipse(nx, ny, spec.leftEyeKeep) || insideEllipse(nx, ny, spec.rightEyeKeep)) {
      return false;
    }
    if (
      nx >= spec.bridgeBox[0] &&
      nx <= spec.bridgeBox[2] &&
      ny >= spec.bridgeBox[1] &&
      ny <= spec.bridgeBox[3]
    ) {
      return true;
    }
    const dL = Math.hypot((nx - spec.leftCenter[0]) / spec.rx, (ny - spec.leftCenter[1]) / spec.ry);
    const dR = Math.hypot((nx - spec.rightCenter[0]) / spec.rx, (ny - spec.rightCenter[1]) / spec.ry);
    const band = spec.rimBand / Math.min(spec.rx, spec.ry);
    return Math.abs(dL - 1) <= band || Math.abs(dR - 1) <= band;
  };

  const mask = new Uint8Array(size * size);
  for (let y = padY; y < size - padY; y++) {
    const ny = (y - padY) / drawH;
    for (let x = padX; x < size - padX; x++) {
      const nx = (x - padX) / drawW;
      if (!isRimZone(nx, ny)) continue;
      const idx = (y * size + x) * 4;
      const r = src[idx];
      const g = src[idx + 1];
      const b = src[idx + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      if (luma < spec.lumaThreshold) {
        mask[y * size + x] = 1;
      }
    }
  }

  const dilated = new Uint8Array(mask);
  for (let y = padY + 2; y < size - padY - 2; y++) {
    for (let x = padX + 2; x < size - padX - 2; x++) {
      if (mask[y * size + x]) continue;
      const nx = (x - padX) / drawW;
      const ny = (y - padY) / drawH;
      if (ny < spec.browKeepYMax) continue;
      if (insideEllipse(nx, ny, spec.leftEyeKeep) || insideEllipse(nx, ny, spec.rightEyeKeep)) {
        continue;
      }
      let hit = false;
      for (let oy = -2; oy <= 2 && !hit; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          if (mask[(y + oy) * size + (x + ox)]) {
            hit = true;
            break;
          }
        }
      }
      if (hit) dilated[y * size + x] = 1;
    }
  }

  const dirs: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [0.707, 0.707],
    [-0.707, 0.707],
    [0.707, -0.707],
    [-0.707, -0.707],
  ];

  for (let y = padY; y < size - padY; y++) {
    for (let x = padX; x < size - padX; x++) {
      if (!dilated[y * size + x]) continue;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumW = 0;

      for (const [dx, dy] of dirs) {
        for (let step = 3; step <= 26; step += 2) {
          const sx = Math.round(x + dx * step);
          const sy = Math.round(y + dy * step);
          if (sx < padX || sx >= size - padX || sy < padY || sy >= size - padY) break;
          if (dilated[sy * size + sx]) continue;
          const sIdx = (sy * size + sx) * 4;
          const sr = src[sIdx];
          const sg = src[sIdx + 1];
          const sb = src[sIdx + 2];
          const sLuma = 0.299 * sr + 0.587 * sg + 0.114 * sb;
          if (sLuma >= spec.lumaThreshold + 6) {
            const w = 1 / (step * step);
            sumR += sr * w;
            sumG += sg * w;
            sumB += sb * w;
            sumW += w;
            break;
          }
        }
      }

      if (sumW > 0) {
        const dIdx = (y * size + x) * 4;
        dst[dIdx] = Math.round(sumR / sumW);
        dst[dIdx + 1] = Math.round(sumG / sumW);
        dst[dIdx + 2] = Math.round(sumB / sumW);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

function sampleEdgeSkinColor(
  ctx: CanvasRenderingContext2D,
  size: number,
  fallbackHex: string
): string {
  const [fbR, fbG, fbB] = hexToRgb(fallbackHex);
  const samplePts: [number, number][] = [
    [size * 0.34, size * 0.62],
    [size * 0.66, size * 0.62],
    [size * 0.5, size * 0.24],
    [size * 0.38, size * 0.72],
    [size * 0.62, size * 0.72],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;

  for (const [px, py] of samplePts) {
    try {
      const data = ctx.getImageData(Math.round(px) - 4, Math.round(py) - 4, 9, 9).data;
      let lr = 0;
      let lg = 0;
      let lb = 0;
      const n = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        lr += data[i];
        lg += data[i + 1];
        lb += data[i + 2];
      }
      lr /= n;
      lg /= n;
      lb /= n;
      if (lr > 125 && lr > lb && lr - lb < 110) {
        sumR += lr;
        sumG += lg;
        sumB += lb;
        count++;
      }
    } catch {
      // Ignore read errors
    }
  }

  if (count === 0) return fallbackHex;
  const avgR = Math.round((sumR / count) * 0.7 + fbR * 0.3);
  const avgG = Math.round((sumG / count) * 0.7 + fbG * 0.3);
  const avgB = Math.round((sumB / count) * 0.7 + fbB * 0.3);
  return `rgb(${avgR}, ${avgG}, ${avgB})`;
}

const isMobileFace =
  typeof window !== "undefined" &&
  (!!window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth <= 520);

export function getSpecialFaceTexture(id: SpecialAssistantId): THREE.CanvasTexture {
  const existing = faceTextureCache[id];
  if (existing) return existing;

  const spec = FACE_SPECS[id];
  const size = isMobileFace ? 512 : 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = spec.baseSkin;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isMobileFace ? 2 : 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  faceTextureCache[id] = tex;

  const img = new Image();
  img.onload = () => {
    if (!ctx) return;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;

    const cropX = Math.round(iw * spec.sx);
    const cropY = Math.round(ih * spec.sy);
    const cropW = Math.max(32, Math.round(iw * spec.sw));
    const cropH = Math.max(32, Math.round(ih * spec.sh));

    const tmp = document.createElement("canvas");
    tmp.width = size;
    tmp.height = size;
    const tctx = tmp.getContext("2d");
    if (!tctx) return;

    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = "high";
    if ("filter" in tctx) {
      tctx.filter = "brightness(1.03) contrast(1.03) saturate(1.03)";
    }

    const scaleRatio = size / 1024;
    const padX = Math.round((spec.padX ?? 72) * scaleRatio);
    const padY = Math.round((spec.padY ?? 56) * scaleRatio);
    tctx.drawImage(img, cropX, cropY, cropW, cropH, padX, padY, size - padX * 2, size - padY * 2);
    if ("filter" in tctx) {
      tctx.filter = "none";
    }

    if (spec.healGlasses) {
      healGlassesRimPixels(tctx, size, padX, padY, spec.healGlasses);
    }

    const blendedSkin = sampleEdgeSkinColor(tctx, size, spec.baseSkin);

    // Smooth elliptical alpha feather without aggressive skin cutting
    tctx.globalCompositeOperation = "destination-in";
    tctx.save();
    tctx.translate(size / 2, size / 2);
    tctx.scale(spec.maskScaleX, spec.maskScaleY);
    const maskGrad = tctx.createRadialGradient(
      0,
      0,
      size * spec.maskInnerRadius,
      0,
      0,
      size * spec.maskOuterRadius
    );
    maskGrad.addColorStop(0, "rgba(255,255,255,1)");
    maskGrad.addColorStop(0.66, "rgba(255,255,255,0.99)");
    maskGrad.addColorStop(0.84, "rgba(255,255,255,0.68)");
    maskGrad.addColorStop(0.95, "rgba(255,255,255,0.16)");
    maskGrad.addColorStop(1, "rgba(255,255,255,0)");
    tctx.fillStyle = maskGrad;
    tctx.fillRect(-size, -size, size * 2, size * 2);
    tctx.restore();

    ctx.fillStyle = blendedSkin;
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(tmp, 0, 0);
    tmp.width = 0;
    tmp.height = 0;

    tex.needsUpdate = true;
  };
  img.src = spec.url;

  return tex;
}
