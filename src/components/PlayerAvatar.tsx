import React from "react";
import { AVATAR_OPTIONS, AvatarId, CharacterLook, LOOK_PRESETS } from "../utils/gameStore";

interface PlayerAvatarProps {
  avatarId: AvatarId;
  look?: CharacterLook;
  size?: number;
  className?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatarId,
  look,
  size = 36,
  className = "",
}) => {
  const av = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
  const lk: CharacterLook = look || LOOK_PRESETS[avatarId] || LOOK_PRESETS.miftah;
  const bg = lk.bg || av.bg;

  return (
    <div
      className={`rounded-full overflow-hidden border-2 border-white shadow-sm shrink-0 flex items-center justify-center ${className}`}
      style={{ width: size, height: size, background: bg }}
    >
      <svg viewBox="0 0 48 48" className="w-full h-full">
        {/* Long/Bob hair behind shoulders */}
        {!lk.hijab && (lk.hairStyle === "long" || lk.hairStyle === "bob") && (
          <path
            d={
              lk.hairStyle === "long"
                ? "M11 22 C10 10 38 10 37 22 L38 44 L10 44 Z"
                : "M11 22 C11 10 37 10 37 22 L36 33 L12 33 Z"
            }
            fill={lk.hairColor}
          />
        )}

        {/* Lab coat shoulders */}
        <path d="M8 48 C10 34 38 34 40 48 Z" fill="#ffffff" />
        <path
          d="M19 35 L24 44 L29 35 Z"
          fill={lk.gender === "male" ? "#0369a1" : "#0f766e"}
        />

        {/* Neck & Face */}
        <rect x="20" y="28" width="8" height="8" rx="3" fill={lk.skinTone} />
        <ellipse cx="24" cy="23" rx="11" ry="11.5" fill={lk.skinTone} />

        {/* Hair / Hijab */}
        {lk.hijab ? (
          <>
            <path d="M10 24 C10 9 38 9 38 24 L37 38 L11 38 Z" fill={lk.hijabColor} />
            <ellipse cx="24" cy="24" rx="9" ry="9.5" fill={lk.skinTone} />
          </>
        ) : (
          <>
            <path d="M13 21 C13 10 35 10 35 21 C32 16 16 16 13 21 Z" fill={lk.hairColor} />
            {lk.hairStyle === "spiky" && (
              <path
                d="M15 14 L18 8 L22 12 L25 7 L29 12 L33 9 L34 16 Z"
                fill={lk.hairColor}
              />
            )}
            {lk.hairStyle === "ponytail" && (
              <>
                <circle cx="24" cy="9.5" r="3.4" fill={lk.hairColor} />
                <rect x="21.5" y="11" width="5" height="2" rx="1" fill="#06b6d4" />
              </>
            )}
          </>
        )}

        {/* Peci */}
        {lk.headgear === "peci" && (
          <path d="M14 16 C14 9 34 9 34 16 L34 19 L14 19 Z" fill="#1e293b" />
        )}

        {/* Eyes & Smile */}
        <circle cx="20" cy="23" r="1.9" fill={lk.eyeColor} />
        <circle cx="28" cy="23" r="1.9" fill={lk.eyeColor} />
        <circle cx="20.4" cy="22.4" r="0.6" fill="#ffffff" />
        <circle cx="28.4" cy="22.4" r="0.6" fill="#ffffff" />
        <circle cx="17.5" cy="25.5" r="2" fill="#fda4af" opacity="0.6" />
        <circle cx="30.5" cy="25.5" r="2" fill="#fda4af" opacity="0.6" />

        {lk.headgear === "goggles" ? (
          <>
            <rect x="15.5" y="19.5" width="7" height="6" rx="2.5" fill="#a5f3fc" fillOpacity="0.45" stroke="#0d9488" strokeWidth="1.5" />
            <rect x="25.5" y="19.5" width="7" height="6" rx="2.5" fill="#a5f3fc" fillOpacity="0.45" stroke="#0d9488" strokeWidth="1.5" />
            <path d="M21 28 Q24 30.5 27 28" fill="none" stroke="#991b1b" strokeWidth="1.5" strokeLinecap="round" />
          </>
        ) : lk.headgear === "glasses" ? (
          <>
            <circle cx="20" cy="23" r="3.4" fill="none" stroke="#1e293b" strokeWidth="1.4" />
            <circle cx="28" cy="23" r="3.4" fill="none" stroke="#1e293b" strokeWidth="1.4" />
            <line x1="23.4" y1="23" x2="24.6" y2="23" stroke="#1e293b" strokeWidth="1.4" />
            <path d="M21 28 Q24 31 27 28" fill="none" stroke="#991b1b" strokeWidth="1.5" strokeLinecap="round" />
          </>
        ) : (
          <path d="M21 27.5 Q24 30.5 27 27.5" fill="none" stroke="#991b1b" strokeWidth="1.6" strokeLinecap="round" />
        )}
      </svg>
    </div>
  );
};
