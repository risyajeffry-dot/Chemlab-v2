import React, { useEffect, useState } from "react";
import {
  CustomSceneThumbOpts,
  peek3DThumb,
  peekCustom3DThumb,
  request3DThumb,
  requestCustom3DThumb,
} from "../three/thumbCache";
import { ItemIcon } from "./ItemIcon";

interface Item3DThumbProps {
  k: string;
  mode?: "shelf" | "prep";
  ml?: number;
  alt?: string;
  className?: string;
}

export const Item3DThumb: React.FC<Item3DThumbProps> = ({
  k,
  mode = "shelf",
  ml,
  alt,
  className = "w-12 h-12",
}) => {
  const [src, setSrc] = useState<string | null>(() => peek3DThumb(k, mode, ml));

  useEffect(() => {
    const cached = peek3DThumb(k, mode, ml);
    if (cached) {
      setSrc(cached);
      return;
    }
    setSrc(null);
    return request3DThumb(k, mode, ml, (url) => {
      setSrc(url);
    });
  }, [k, mode, ml]);

  if (!src) {
    return (
      <div className={`mx-auto flex items-center justify-center ${className}`}>
        <ItemIcon k={k} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt ?? k}
      draggable={false}
      decoding="async"
      className={`mx-auto object-contain select-none pointer-events-none ${className}`}
    />
  );
};

interface StaticScene3DSnapshotProps extends CustomSceneThumbOpts {
  cacheKey: string;
  alt?: string;
  h: number;
  fallbackColor?: string;
}

export const StaticScene3DSnapshot: React.FC<StaticScene3DSnapshotProps> = ({
  cacheKey,
  alt = "Objek 3D",
  h,
  fallbackColor = "#bae6fd",
  build,
  cam,
  lookAt,
  fov,
  initRx,
  initRy,
  aspect,
  pr,
}) => {
  const [src, setSrc] = useState<string | null>(() => peekCustom3DThumb(cacheKey));

  useEffect(() => {
    const cached = peekCustom3DThumb(cacheKey);
    if (cached) {
      setSrc(cached);
      return;
    }
    return requestCustom3DThumb(
      cacheKey,
      { build, cam, lookAt, fov, initRx, initRy, aspect, pr },
      (url) => setSrc(url)
    );
    // cacheKey uniquely identifies the rendered appearance (key + pr state)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  return (
    <div className="w-full relative overflow-hidden flex items-center justify-center" style={{ height: h }}>
      {src ? (
        <img
          src={src}
          alt={alt}
          draggable={false}
          decoding="async"
          className="w-full h-full object-contain select-none pointer-events-none"
        />
      ) : (
        <span
          className="w-6 h-6 rounded-full border-2 border-white/80 shadow-sm opacity-75"
          style={{ backgroundColor: fallbackColor }}
        />
      )}
    </div>
  );
};
