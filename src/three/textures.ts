import * as THREE from "three";

const isMobileEnv =
  typeof window !== "undefined" &&
  (!!window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth <= 520);

const cache: Record<string, THREE.CanvasTexture> = {};
let maxAniso = isMobileEnv ? 2 : 8;

export function setTextureRenderer(rd: THREE.WebGLRenderer, maxCap = isMobileEnv ? 2 : 8) {
  try {
    maxAniso = Math.max(1, Math.min(maxCap, rd.capabilities.getMaxAnisotropy()));
  } catch {
    maxAniso = isMobileEnv ? 2 : 8;
  }
}

function finalizeTex(
  cv: HTMLCanvasElement,
  key: string,
  rx = 1,
  ry = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  cache[key] = tex;
  return tex;
}

const TEX_SLOTS = [
  "map",
  "bumpMap",
  "roughnessMap",
  "normalMap",
  "emissiveMap",
  "aoMap",
  "alphaMap",
] as const;

export function disposeMaterialTextures(mat: THREE.Material) {
  const rec = mat as unknown as Record<string, THREE.Texture | undefined>;
  for (const slot of TEX_SLOTS) {
    const tex = rec[slot];
    if (tex && !tex.userData?.shared) {
      tex.dispose();
    }
  }
}

export function getWoodGrainTexture(tint: "light" | "dark" = "light"): THREE.CanvasTexture {
  const key = `wood_${tint}`;
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    if (tint === "dark") {
      grad.addColorStop(0, "#bd7442");
      grad.addColorStop(0.5, "#ad6334");
      grad.addColorStop(1, "#9a5429");
    } else {
      grad.addColorStop(0, "#ecc18c");
      grad.addColorStop(0.5, "#e2b27b");
      grad.addColorStop(1, "#d6a36b");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Fine directional wood fibers
    for (let y = 0; y < 512; y += 2) {
      const n = Math.sin(y * 0.09) * 0.5 + Math.cos(y * 0.033) * 0.5;
      ctx.fillStyle =
        tint === "dark"
          ? `rgba(72, 32, 12, ${0.05 + (n + 1) * 0.036})`
          : `rgba(146, 86, 36, ${0.035 + (n + 1) * 0.028})`;
      ctx.fillRect(0, y, 512, 1.8);
    }

    // Wavy growth-ring grain lines
    ctx.strokeStyle = tint === "dark" ? "rgba(62, 26, 8, 0.2)" : "rgba(116, 62, 20, 0.16)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 24; i++) {
      const y0 = i * 21 + 8;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let x = 0; x <= 512; x += 24) {
        const wave = Math.sin((x + i * 31) * 0.025) * 4.5 + Math.cos((x - i * 17) * 0.06) * 1.4;
        ctx.lineTo(x, y0 + wave);
      }
      ctx.stroke();
    }

    // Subtle organic wood knots
    const knots = [
      [148, 132, 22, 9],
      [386, 362, 26, 10],
    ];
    knots.forEach(([kx, ky, rx, ry]) => {
      for (let r = 3; r >= 1; r--) {
        ctx.strokeStyle = tint === "dark" ? "rgba(56, 22, 7, 0.2)" : "rgba(105, 52, 16, 0.15)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(kx, ky, (rx * r) / 3, (ry * r) / 3, 0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }
  return finalizeTex(cv, key, 2, 1, true);
}

export function getWoodBumpTexture(tint: "light" | "dark" = "light"): THREE.CanvasTexture {
  const key = `wood_bump_${tint}`;
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#888888";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      const v = Math.round(122 + Math.sin(y * 0.14) * 22 + Math.cos(y * 0.05) * 14);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = "rgba(45,45,45,0.45)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 20; i++) {
      const y0 = i * 25 + 10;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, y0 + Math.sin((x + i * 28) * 0.025) * 4);
      }
      ctx.stroke();
    }
  }
  return finalizeTex(cv, key, 2, 1, false);
}

export function getEpoxyBenchTexture(): THREE.CanvasTexture {
  const key = "epoxy_bench";
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = isMobileEnv ? 512 : 1024;
  cv.height = isMobileEnv ? 512 : 1024;
  const ctx = cv.getContext("2d");
  if (ctx) {
    if (!isMobileEnv) ctx.scale(2, 2);
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, "#29384e");
    grad.addColorStop(0.5, "#223044");
    grad.addColorStop(1, "#1c2839");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Crisp mineral epoxy fleck pattern
    for (let i = 0; i < 1600; i++) {
      const x = (i * 137 + 19) % 512;
      const y = (i * 251 + 43) % 512;
      const r = (i % 3) * 0.55 + 0.5;
      ctx.fillStyle =
        i % 7 === 0
          ? "rgba(226, 232, 240, 0.18)"
          : i % 3 === 0
          ? "rgba(15, 23, 42, 0.3)"
          : "rgba(148, 163, 184, 0.12)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hairline epoxy bench slab seam
    ctx.strokeStyle = "rgba(15, 23, 42, 0.28)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();
  }
  return finalizeTex(cv, key, 4, 2, true);
}

export function getEpoxyRoughnessTexture(): THREE.CanvasTexture {
  const key = "epoxy_rough";
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#5c5c5c";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const x = (i * 149) % 512;
      const y = (i * 223) % 512;
      const v = i % 4 === 0 ? 132 : 76;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 3, 3);
    }
  }
  return finalizeTex(cv, key, 4, 2, false);
}

export function getCeramicTileTexture(): THREE.CanvasTexture {
  const key = "ceramic_tile";
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = isMobileEnv ? 512 : 1024;
  cv.height = isMobileEnv ? 512 : 1024;
  const ctx = cv.getContext("2d");
  if (ctx) {
    if (!isMobileEnv) ctx.scale(2, 2);
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#d8eefb");
    grad.addColorStop(0.55, "#bce2f5");
    grad.addColorStop(1, "#98cde7");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Individual tile soft glaze highlight per 64x64 cell
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        const tg = ctx.createLinearGradient(x, y, x + 64, y + 64);
        tg.addColorStop(0, "rgba(255,255,255,0.24)");
        tg.addColorStop(0.45, "rgba(255,255,255,0.03)");
        tg.addColorStop(1, "rgba(15,23,42,0.08)");
        ctx.fillStyle = tg;
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 2.6;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  }
  return finalizeTex(cv, key, 2, 2, true);
}

export function getCeramicTileBumpTexture(): THREE.CanvasTexture {
  const key = "ceramic_tile_bump";
  if (cache[key]) return cache[key];

  const sz = isMobileEnv ? 256 : 512;
  const cv = document.createElement("canvas");
  cv.width = sz;
  cv.height = sz;
  const ctx = cv.getContext("2d");
  if (ctx) {
    if (isMobileEnv) ctx.scale(0.5, 0.5);
    ctx.fillStyle = "#e6e6e6";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#484848";
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  }
  return finalizeTex(cv, key, 2, 2, false);
}

export function getCeramicTileRoughnessTexture(): THREE.CanvasTexture {
  const key = "ceramic_tile_rough";
  if (cache[key]) return cache[key];

  const sz = isMobileEnv ? 256 : 512;
  const cv = document.createElement("canvas");
  cv.width = sz;
  cv.height = sz;
  const ctx = cv.getContext("2d");
  if (ctx) {
    if (isMobileEnv) ctx.scale(0.5, 0.5);
    // Glazed tiles are smooth (~0.35), grout seams are matte (~0.88)
    ctx.fillStyle = "#5a5a5a";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#dedede";
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  }
  return finalizeTex(cv, key, 2, 2, false);
}

export function getBrushedMetalTexture(): THREE.CanvasTexture {
  const key = "brushed_metal";
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#dce5ef";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const lum = (y * 17) % 5;
      ctx.fillStyle = lum < 2 ? "rgba(255,255,255,0.22)" : "rgba(51,65,85,0.09)";
      ctx.fillRect(0, y, 256, 1.2);
    }
  }
  return finalizeTex(cv, key, 1, 1, true);
}

export function getBrushedMetalRoughnessTexture(): THREE.CanvasTexture {
  const key = "brushed_metal_rough";
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#555555";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const v = 64 + ((y * 23) % 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 256, 1.2);
    }
  }
  return finalizeTex(cv, key, 1, 1, false);
}

export function getFabricWeaveTexture(kind: "coat" | "hijab" = "coat"): THREE.CanvasTexture {
  const key = `fabric_${kind}`;
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 256, 256);
    const step = kind === "coat" ? 8 : 6;
    for (let y = 0; y < 256; y += step) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.045)";
      ctx.fillRect(0, y, 256, 1.5);
    }
    for (let x = 0; x < 256; x += step) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.035)";
      ctx.fillRect(x, 0, 1.5, 256);
    }
  }
  return finalizeTex(cv, key, 4, 4, true);
}

export function getFabricBumpTexture(kind: "coat" | "hijab" = "coat"): THREE.CanvasTexture {
  const key = `fabric_bump_${kind}`;
  if (cache[key]) return cache[key];

  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#b0b0b0";
    ctx.fillRect(0, 0, 256, 256);
    const step = kind === "coat" ? 8 : 6;
    for (let y = 0; y < 256; y += step) {
      ctx.fillStyle = "#767676";
      ctx.fillRect(0, y, 256, 1.5);
    }
    for (let x = 0; x < 256; x += step) {
      ctx.fillStyle = "#8a8a8a";
      ctx.fillRect(x, 0, 1.5, 256);
    }
  }
  return finalizeTex(cv, key, 4, 4, false);
}
