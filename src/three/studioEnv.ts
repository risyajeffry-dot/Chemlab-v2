import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { disposeMaterialTextures, setTextureRenderer } from "./textures";

export const isSoftwareGl = (() => {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

export const isCoarseMobile = (() => {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth <= 520;
  } catch {
    return false;
  }
})();

export function getOptimalDpr(quality: "high" | "eco" = "high", compact = false): number {
  if (isSoftwareGl) return 1;
  if (quality === "eco") return 1;
  const raw = (typeof window !== "undefined" ? window.devicePixelRatio : 1) || 1;
  if (isCoarseMobile) {
    return compact ? 1.0 : Math.min(Math.max(raw, 1.0), 1.15);
  }
  return Math.min(Math.max(raw, 1.25), compact ? 1.75 : 2.15);
}

export function getShadowMapType(): THREE.ShadowMapType {
  return isCoarseMobile || isSoftwareGl ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
}

export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): () => void {
  setTextureRenderer(renderer, isCoarseMobile || isSoftwareGl ? 2 : 8);
  if (isSoftwareGl || isCoarseMobile) {
    return () => {};
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const rt = pmrem.fromScene(room, 0.035);
  scene.environment = rt.texture;
  if ("environmentIntensity" in scene) {
    (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.78;
  }
  room.dispose();
  pmrem.dispose();

  return () => {
    rt.dispose();
    scene.environment = null;
  };
}

export interface StudioShadowOptions {
  bounds?: number;
  mapSize?: number;
  keyPos?: [number, number, number];
  near?: number;
  far?: number;
}

export function addStudioLighting(
  scene: THREE.Scene,
  withShadows = false,
  shadowOpts: StudioShadowOptions = {}
) {
  const hemi = new THREE.HemisphereLight(0xf8fafc, 0xe2e8f0, isSoftwareGl ? 1.05 : isCoarseMobile ? 1.24 : 0.78);
  const keyLight = new THREE.DirectionalLight(0xfffaf0, isCoarseMobile ? 1.38 : 1.28);
  const [kx, ky, kz] = shadowOpts.keyPos || [3.5, 6.2, 6.5];
  keyLight.position.set(kx, ky, kz);

  if (withShadows && !isSoftwareGl) {
    const b = shadowOpts.bounds ?? 6.5;
    const ms = shadowOpts.mapSize ?? (isCoarseMobile ? 512 : 1536);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(ms, ms);
    keyLight.shadow.camera.left = -b;
    keyLight.shadow.camera.right = b;
    keyLight.shadow.camera.top = b;
    keyLight.shadow.camera.bottom = -b;
    keyLight.shadow.camera.near = shadowOpts.near ?? 0.5;
    keyLight.shadow.camera.far = shadowOpts.far ?? 24;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.022;
    if (!isCoarseMobile) {
      keyLight.shadow.radius = 2.0;
    }
  }

  const fillLight = new THREE.DirectionalLight(0xdbeafe, isCoarseMobile ? 0.78 : 0.56);
  fillLight.position.set(-4.5, 2.5, 4.0);
  const rimLight = new THREE.DirectionalLight(0x7dd3fc, isCoarseMobile ? 0.7 : 0.6);
  rimLight.position.set(-2.8, 4.2, -5.0);

  if (isSoftwareGl || isCoarseMobile) {
    const mobileAmb = new THREE.AmbientLight(0xffffff, 0.28);
    scene.add(mobileAmb);
  }
  scene.add(hemi, keyLight, fillLight, rimLight);
}

export function enableShadows(root: THREE.Object3D, cast = true, receive = true) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (mesh.userData?.noShadow) {
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        return;
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const opaqueEnough = mats.some(
        (m) => m && (!m.transparent || (typeof m.opacity === "number" ? m.opacity > 0.62 : true))
      );
      mesh.castShadow = cast && opaqueEnough;
      mesh.receiveShadow = receive;
    }
  });
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        disposeMaterialTextures(m);
        m.dispose();
      });
    }
  });
}
