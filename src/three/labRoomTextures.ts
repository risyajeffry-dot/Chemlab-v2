import * as THREE from "three";

const isMobileTex =
  typeof window !== "undefined" &&
  (!!window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth <= 520);

const texCache: Record<string, THREE.CanvasTexture> = {};

function makeCanvasTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  if (texCache[key]) return texCache[key];
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = isMobileTex ? 2 : 8;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  texCache[key] = tex;
  return tex;
}

export function getLabWallTileTexture(rx = 6, ry = 4): THREE.CanvasTexture {
  return makeCanvasTex(
    `lab_wall_tile_${rx}_${ry}`,
    512,
    512,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#dce7f1");
      g.addColorStop(0.5, "#d2dfec");
      g.addColorStop(1, "#c8d8e6");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(100, 116, 139, 0.48)";
      ctx.lineWidth = 4;
      const cols = 4;
      const rows = 4;
      for (let i = 0; i <= cols; i++) {
        const x = (i * w) / cols;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        const y = (j * h) / rows;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Subtle glossy highlight inside each ceramic tile
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillRect(c * (w / cols) + 8, r * (h / rows) + 8, w / cols - 20, 8);
        }
      }
    },
    rx,
    ry,
    true
  );
}

export function getLabFloorTileTexture(rx = 6, ry = 4): THREE.CanvasTexture {
  return makeCanvasTex(
    `lab_floor_tile_${rx}_${ry}`,
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#d7e0eb" : "#c8d3e0";
          ctx.fillRect(c * 256 + 4, r * 256 + 4, 248, 248);
        }
      }
      // Micro speckles
      for (let i = 0; i < 900; i++) {
        const px = (i * 149) % w;
        const py = (i * 263) % h;
        ctx.fillStyle = i % 2 === 0 ? "rgba(71,85,105,0.12)" : "rgba(255,255,255,0.22)";
        ctx.fillRect(px, py, 3, 3);
      }
    },
    rx,
    ry,
    true
  );
}

export function getStainlessSteelTexture(): THREE.CanvasTexture {
  return makeCanvasTex(
    "lab_stainless_steel",
    512,
    512,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, "#cbd5e1");
      g.addColorStop(0.35, "#f1f5f9");
      g.addColorStop(0.65, "#94a3b8");
      g.addColorStop(1, "#dbe4ef");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        ctx.fillStyle = y % 4 === 0 ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.06)";
        ctx.fillRect(0, y, w, 1.4);
      }
    },
    1,
    1,
    true
  );
}

export function getChoppingBoardWoodTexture(): THREE.CanvasTexture {
  return makeCanvasTex(
    "butcher_block_wood",
    1024,
    512,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#efd0a5");
      g.addColorStop(0.5, "#e2b87e");
      g.addColorStop(1, "#d5a365");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 6) {
        ctx.fillStyle = y % 12 === 0 ? "rgba(146,84,32,0.12)" : "rgba(255,248,235,0.14)";
        ctx.fillRect(0, y, w, 3);
      }
      // Subtle knife cut groove marks in middle of cutting board
      ctx.strokeStyle = "rgba(110, 58, 18, 0.25)";
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 14; i++) {
        const x = 280 + i * 32 + (i % 3) * 10;
        ctx.beginPath();
        ctx.moveTo(x, 150 + (i % 4) * 16);
        ctx.lineTo(x + 24, 330 + (i % 3) * 14);
        ctx.stroke();
      }
    },
    1,
    1,
    true
  );
}

export function getFumeDigitalPanelTexture(): THREE.CanvasTexture {
  return makeCanvasTex(
    "fume_digital_panel",
    768,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, w - 12, h - 12);

      // Left green fan status LED
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.arc(66, h / 2, 21, 0, Math.PI * 2);
      ctx.fill();

      // Digital LCD box
      ctx.fillStyle = "#062c43";
      ctx.fillRect(123, 33, 375, 126);
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 3;
      ctx.strokeRect(123, 33, 375, 126);

      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 44px monospace";
      ctx.fillText("EXHAUST ON", 147, 90);
      ctx.fillStyle = "#6ee7b7";
      ctx.font = "bold 30px monospace";
      ctx.fillText("0.52 m/s · SAFE", 147, 138);

      // Right tactile buttons
      const cols = ["#0284c7", "#f59e0b", "#ef4444"];
      cols.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(540 + idx * 69, 54, 51, 81);
      });
    },
    1,
    1,
    true
  );
}

export function createFumePanelUpdater() {
  const cv = document.createElement("canvas");
  cv.width = 768;
  cv.height = 192;
  const ctx = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isMobileTex ? 2 : 8;

  const update = (exhaustOn: boolean, sashCm: number) => {
    if (!ctx) return;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 768, 192);
    ctx.strokeStyle = exhaustOn ? "#10b981" : "#ef4444";
    ctx.lineWidth = 7;
    ctx.strokeRect(6, 6, 756, 180);

    // Status LED
    ctx.fillStyle = exhaustOn ? "#10b981" : "#ef4444";
    ctx.beginPath();
    ctx.arc(62, 96, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = exhaustOn ? "#a7f3d0" : "#fecaca";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Digital LCD screen
    ctx.fillStyle = exhaustOn ? "#062c43" : "#3b0a14";
    ctx.fillRect(108, 26, 405, 140);
    ctx.strokeStyle = exhaustOn ? "#38bdf8" : "#f87171";
    ctx.lineWidth = 3;
    ctx.strokeRect(108, 26, 405, 140);

    ctx.textAlign = "left";
    ctx.fillStyle = exhaustOn ? "#34d399" : "#fca5a5";
    ctx.font = "900 32px monospace";
    ctx.fillText(exhaustOn ? "EXHAUST: ON (AKTIF) - AMAN" : "EXHAUST: OFF (MATI)", 118, 72);

    const sashSafe = sashCm >= 10 && sashCm <= 30;
    ctx.fillStyle = exhaustOn
      ? sashSafe
        ? "#6ee7b7"
        : "#fde047"
      : "#fecaca";
    ctx.font = "bold 22px monospace";
    ctx.fillText(
      exhaustOn
        ? `0.52 m/s · Sash ${sashCm} cm`
        : "BAHAYA UAP! · Klik Nyalakan",
      118,
      128
    );

    // Interactive ON/OFF EXHAUST button badge on right side of canopy panel
    const btnX = 532;
    const btnY = 30;
    const btnW = 212;
    const btnH = 132;
    ctx.fillStyle = exhaustOn ? "#16a34a" : "#dc2626";
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeStyle = exhaustOn ? "#bbf7d0" : "#fecaca";
    ctx.lineWidth = 4;
    ctx.strokeRect(btnX, btnY, btnW, btnH);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "900 22px sans-serif";
    ctx.fillText(exhaustOn ? "ON / OFF" : "NYALAKAN", btnX + btnW / 2, 82);
    ctx.font = "900 20px sans-serif";
    ctx.fillText("EXHAUST", btnX + btnW / 2, 118);

    tex.needsUpdate = true;
  };

  update(false, 0);
  return { texture: tex, update };
}

export function createSashBadgeUpdater() {
  const cv = document.createElement("canvas");
  cv.width = 768;
  cv.height = 112;
  const ctx = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isMobileTex ? 2 : 8;

  const update = (exhaustOn: boolean, sashCm: number) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 768, 112);
    const isSafe = exhaustOn && sashCm >= 10 && sashCm <= 30;
    const isHigh = sashCm > 30;

    ctx.fillStyle = isSafe
      ? "rgba(6, 78, 59, 0.88)"
      : isHigh
      ? "rgba(127, 29, 29, 0.9)"
      : "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(10, 10, 748, 92);
    ctx.strokeStyle = isSafe ? "#34d399" : isHigh ? "#f87171" : "#38bdf8";
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 748, 92);

    ctx.fillStyle = isSafe ? "#a7f3d0" : isHigh ? "#fecaca" : "#e0f2fe";
    ctx.font = "900 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let msg = "";
    if (!exhaustOn) {
      msg = "KACA TERTUTUP · Nyalakan Exhaust dulu";
    } else if (sashCm < 10) {
      msg = `Sash ${sashCm} cm · Geser Handle Kaca ke Atas (10-30 cm)`;
    } else if (sashCm <= 30) {
      msg = `Sash height: SAFE (<= 30 cm) · ${sashCm} cm`;
    } else {
      msg = `BAHAYA UAP! Sash ${sashCm} cm (> 30 cm) · Turunkan!`;
    }
    ctx.fillText(msg, 384, 56);
    tex.needsUpdate = true;
  };

  update(false, 0);
  return { texture: tex, update };
}

export function getFumeAirflowChevronTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 128, 256);
    for (let i = 0; i < 3; i++) {
      const cy = 44 + i * 84;
      ctx.strokeStyle = "rgba(125, 211, 252, 0.92)";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(26, cy + 28);
      ctx.lineTo(64, cy - 8);
      ctx.lineTo(102, cy + 28);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(64, cy - 4);
      ctx.lineTo(64, cy + 42);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getDoorSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  return makeCanvasTex(
    `door_sign_${title}_${subtitle}`,
    768,
    240,
    (ctx, w, h) => {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 9;
      ctx.strokeRect(9, 9, w - 18, h - 18);

      ctx.fillStyle = "#fef3c7";
      ctx.font = "900 50px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(title, w / 2, 105);

      ctx.fillStyle = "#7dd3fc";
      ctx.font = "bold 36px sans-serif";
      ctx.fillText(subtitle, w / 2, 176);
    },
    1,
    1,
    true
  );
}

export function createBalanceLcdUpdater() {
  const cv = document.createElement("canvas");
  cv.width = 768;
  cv.height = 288;
  const ctx = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isMobileTex ? 2 : 8;

  const update = (gramsText: string, itemLabel = "ANALYTICAL 0.0001g") => {
    if (!ctx) return;
    ctx.fillStyle = "#082f49";
    ctx.fillRect(0, 0, 768, 288);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 9;
    ctx.strokeRect(6, 6, 756, 276);

    ctx.fillStyle = "#bae6fd";
    ctx.font = "bold 32px monospace";
    ctx.textAlign = "left";
    ctx.fillText(itemLabel.slice(0, 28), 33, 62);

    ctx.fillStyle = "#34d399";
    ctx.font = "900 106px monospace";
    ctx.textAlign = "right";
    ctx.fillText(gramsText, 728, 200);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 30px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("TARE READY", 33, 250);

    tex.needsUpdate = true;
  };

  update("0.0000 g");
  return { texture: tex, update };
}

export function getPoliceTapeTexture(): THREE.CanvasTexture {
  return makeCanvasTex(
    "police_tape_tkp",
    1024,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = "#facc15";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#0f172a";
      for (let x = -80; x < w + 80; x += 96) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 40, 0);
        ctx.lineTo(x + 4, h);
        ctx.lineTo(x - 36, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#facc15";
      ctx.fillRect(216, 24, 592, 80);
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 48px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GARIS POLISI · TKP", w / 2, 80);
    },
    3,
    1,
    true
  );
}

export function getCabinetLabelPlateTexture(title: string, accent = "#0284c7"): THREE.CanvasTexture {
  return makeCanvasTex(
    `cab_plate_${title}_${accent}`,
    512,
    144,
    (ctx, w, h) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 22, h);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let fontSize = 36;
      ctx.font = `900 ${fontSize}px sans-serif`;
      const maxTextW = w - 58;
      while (fontSize > 22 && ctx.measureText(title).width > maxTextW) {
        fontSize -= 2;
        ctx.font = `900 ${fontSize}px sans-serif`;
      }
      ctx.fillText(title, w / 2 + 8, h / 2 + 2);
    },
    1,
    1,
    true
  );
}
