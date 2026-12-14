import React, { useEffect, useId, useState } from "react";
import { Flame, Leaf, MessageCircle, PartyPopper, Sun, Volume2, VolumeX, X } from "lucide-react";
import { asstBuilder } from "../three/models";
import { Viewport3D } from "../three/Viewport3D";
import {
  GossipStory,
  HeartElement,
  SPECIAL_ASSISTANTS,
  SpecialAssistantId,
} from "../utils/specialAssistants";
import { soundEngine } from "../utils/sound";
import { ConfettiBurst } from "./ConfettiBurst";

interface ElementalHeartSvgProps {
  element: HeartElement;
  filled: boolean;
  uid: string;
  size?: number;
}

export const ElementalHeartSvg: React.FC<ElementalHeartSvgProps> = ({
  element,
  filled,
  uid,
  size = 24,
}) => {
  const gradId = `heart-${element}-${uid}`;
  const flameGradId = `flame-${uid}`;

  if (!filled) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        className="shrink-0 opacity-45"
        aria-hidden="true"
      >
        <path
          d="M16 27.5 C16 27.5 4.5 20.4 4.5 12.2 C4.5 8.6 7.3 6 10.6 6 C12.9 6 14.9 7.2 16 9.1 C17.1 7.2 19.1 6 21.4 6 C24.7 6 27.5 8.6 27.5 12.2 C27.5 20.4 16 27.5 16 27.5 Z"
          fill="#e2e8f0"
          stroke="#64748b"
          strokeWidth="2"
          strokeDasharray="3 2"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className="shrink-0 drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]"
      aria-hidden="true"
    >
      <defs>
        {element === "fire" && (
          <>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="45%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id={flameGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
          </>
        )}
        {element === "sun" && (
          <>
            <linearGradient id={gradId} x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="42%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <radialGradient id={`sun-core-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </radialGradient>
          </>
        )}
        {element === "leaf" && (
          <linearGradient id={gradId} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#86efac" />
            <stop offset="45%" stopColor="#22c55e" />
            <stop offset="100%" stopColor="#15803d" />
          </linearGradient>
        )}
      </defs>

      {element === "sun" && (
        <g stroke="#f59e0b" strokeWidth="1.7" strokeLinecap="round">
          <line x1="16" y1="1.6" x2="16" y2="4.4" />
          <line x1="9.2" y1="2.9" x2="10.6" y2="5.1" />
          <line x1="22.8" y1="2.9" x2="21.4" y2="5.1" />
          <line x1="3.4" y1="6.8" x2="5.5" y2="8.2" />
          <line x1="28.6" y1="6.8" x2="26.5" y2="8.2" />
        </g>
      )}

      {element === "fire" && (
        <path
          d="M16 1.5 C18.5 4.2 20 6 19.2 8.4 C21 7.2 22.8 8.3 22 10.6 L10 10.6 C9.4 8.2 11 7 12.8 8.1 C12 5.4 13.7 3.5 16 1.5 Z"
          fill={`url(#${flameGradId})`}
        />
      )}

      {element === "leaf" && (
        <path
          d="M16 9.5 C16 5.5 19.5 3 23 4 C22.5 7.5 19.2 9.5 16 9.5 Z"
          fill="#4ade80"
          stroke="#14532d"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}

      <path
        d="M16 28.2 C16 28.2 4.4 20.8 4.4 12.6 C4.4 8.9 7.2 6.2 10.6 6.2 C12.9 6.2 14.9 7.5 16 9.4 C17.1 7.5 19.1 6.2 21.4 6.2 C24.8 6.2 27.6 8.9 27.6 12.6 C27.6 20.8 16 28.2 16 28.2 Z"
        fill={`url(#${gradId})`}
        stroke={element === "fire" ? "#7f1d1d" : element === "leaf" ? "#14532d" : "#b45309"}
        strokeWidth="1.8"
      />

      {element === "fire" && (
        <path
          d="M16 12.5 C18.2 15.2 19.5 17.6 18.6 20.6 C18 22.5 16.9 23.4 16 23.4 C14.3 23.4 13 21.7 13.5 19.2 C13.9 17.2 15.2 15.2 16 12.5 Z"
          fill="#fef08a"
          opacity="0.9"
        />
      )}

      {element === "sun" && (
        <g>
          <g stroke="#fffbeb" strokeWidth="1.35" strokeLinecap="round" opacity="0.95">
            <line x1="16" y1="11.3" x2="16" y2="12.8" />
            <line x1="16" y1="20.4" x2="16" y2="21.9" />
            <line x1="10.7" y1="16.6" x2="12.2" y2="16.6" />
            <line x1="19.8" y1="16.6" x2="21.3" y2="16.6" />
            <line x1="12.3" y1="12.9" x2="13.3" y2="13.9" />
            <line x1="18.7" y1="19.3" x2="19.7" y2="20.3" />
            <line x1="19.7" y1="12.9" x2="18.7" y2="13.9" />
            <line x1="13.3" y1="19.3" x2="12.3" y2="20.3" />
          </g>
          <circle
            cx="16"
            cy="16.6"
            r="2.9"
            fill={`url(#sun-core-${uid})`}
            stroke="#b45309"
            strokeWidth="0.9"
          />
        </g>
      )}

      {element === "leaf" && (
        <path
          d="M16 11.2 V24.5 M16 16.2 L11.5 13.5 M16 19.5 L20.5 16.8"
          stroke="#dcfce7"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.88"
        />
      )}
    </svg>
  );
};

interface AssistantLivesBarProps {
  assistantId: SpecialAssistantId;
  lives: number;
  maxLives: number;
  className?: string;
}

export const AssistantLivesBar: React.FC<AssistantLivesBarProps> = ({
  assistantId,
  lives,
  maxLives,
  className = "",
}) => {
  const def = SPECIAL_ASSISTANTS[assistantId];
  const uid = useId().replace(/:/g, "");

  const containerStyle =
    def.heartElement === "fire"
      ? "bg-rose-50/95 border-rose-300 text-rose-950"
      : def.heartElement === "sun"
      ? "bg-amber-50/95 border-amber-300 text-amber-950"
      : "bg-emerald-50/95 border-emerald-300 text-emerald-950";

  const badgeStyle =
    def.heartElement === "fire"
      ? "bg-rose-600 text-white"
      : def.heartElement === "sun"
      ? "bg-amber-500 text-white"
      : "bg-emerald-600 text-white";

  const elementLabel =
    def.heartElement === "fire"
      ? "Hati Api"
      : def.heartElement === "sun"
      ? "Hati Matahari"
      : "Hati Daun";

  return (
    <div
      className={`rounded-xl border-2 px-2.5 py-1 shadow-sm flex items-center justify-between gap-2 ${containerStyle} ${className}`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg text-[9.5px] font-black shrink-0 ${badgeStyle}`}
        >
          {def.heartElement === "fire" && <Flame className="w-2.5 h-2.5" />}
          {def.heartElement === "sun" && <Sun className="w-2.5 h-2.5" />}
          {def.heartElement === "leaf" && <Leaf className="w-2.5 h-2.5" />}
          {elementLabel}
        </span>
        <span className="text-[10.5px] font-black truncate tabular-nums">
          Nyawa {def.name}: {lives}/{maxLives}
        </span>
      </div>
      <div className="flex items-center gap-0.5 shrink-0" aria-label={`Sisa nyawa ${lives} dari ${maxLives}`}>
        {Array.from({ length: maxLives }).map((_, idx) => (
          <ElementalHeartSvg
            key={idx}
            element={def.heartElement}
            filled={idx < lives}
            uid={`${uid}-${idx}`}
            size={21}
          />
        ))}
      </div>
    </div>
  );
};

interface SpecialAssistantPurchaseModalProps {
  assistantId: SpecialAssistantId | null;
  onClose: () => void;
}

export const SpecialAssistantPurchaseModal: React.FC<SpecialAssistantPurchaseModalProps> = ({
  assistantId,
  onClose,
}) => {
  const def = assistantId ? SPECIAL_ASSISTANTS[assistantId] : null;
  const audioUrl = def?.greetingAudioUrl || null;
  const [isVoicePlaying, setIsVoicePlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!audioUrl) {
      setIsVoicePlaying(false);
      return;
    }
    setIsVoicePlaying(soundEngine.getPlayingVoiceUrl() === audioUrl);
    const unsubscribe = soundEngine.subscribeVoiceState((playingUrl) => {
      setIsVoicePlaying(playingUrl === audioUrl);
    });
    if (soundEngine.getPlayingVoiceUrl() !== audioUrl) {
      soundEngine.playVoiceClip(audioUrl);
    }
    return () => {
      unsubscribe();
      soundEngine.stopVoiceClip();
    };
  }, [audioUrl]);

  if (!def) return null;

  const handleClose = () => {
    soundEngine.stopVoiceClip();
    onClose();
  };

  const themeBg =
    def.id === "sarah"
      ? "from-rose-500 to-orange-500 border-rose-400"
      : def.id === "clarisyha"
      ? "from-amber-400 via-yellow-500 to-orange-400 border-amber-400"
      : "from-emerald-500 to-teal-500 border-emerald-400";

  return (
    <div
      className="absolute inset-0 z-[75] bg-slate-900/70 flex items-center justify-center p-4"
      onClick={() => {
        soundEngine.playClick();
        handleClose();
      }}
    >
      <ConfettiBurst active={true} burstKey={`unlock-${def.id}`} durationMs={4200} />
      <div
        className="w-full max-w-[372px] bg-[#fffdf7] rounded-3xl border-[4px] border-amber-400 shadow-2xl overflow-hidden pop-in relative z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`px-4 py-3 bg-gradient-to-r ${themeBg} text-white flex items-center justify-between`}>
          <div className="flex items-center gap-2 font-black text-sm">
            <PartyPopper className="w-5 h-5 shrink-0" />
            <span>HORE! HORE! ASISTEN BARU!</span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              handleClose();
            }}
            aria-label="Tutup sambutan"
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-slate-800 max-h-[78dvh] overflow-y-auto">
          <div className="text-center space-y-1">
            <div className="inline-block bg-amber-100 border border-amber-300 text-amber-900 text-[10.5px] font-black px-2.5 py-0.5 rounded-full">
              {def.mbtiLabel}
            </div>
            <h3 className="text-lg font-black text-slate-900">{def.purchaseHeadline}</h3>
          </div>

          <div className="rounded-2xl bg-gradient-to-b from-sky-100 to-amber-50 border-2 border-teal-300 overflow-hidden relative flex items-center justify-center">
            <Viewport3D
              key={`celebrate-${def.id}`}
              build={asstBuilder}
              h={180}
              cam={[0, 0.08, 3.15]}
              lookAt={[0, 0.02, 0]}
              fov={38}
              initRx={0.03}
              autoRotate={false}
              drag={true}
              pr={{ m: isVoicePlaying ? "happy" : "proud", look: def.look }}
            />
            <img
              src={def.photoUrl}
              alt={def.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-md absolute bottom-2 right-2"
            />
          </div>

          <div className="bg-white rounded-2xl border-2 border-teal-300 p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-black text-teal-800">
                Sapaan Perkenalan {def.name}:
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isVoicePlaying) {
                    soundEngine.stopVoiceClip();
                  } else {
                    soundEngine.playVoiceClip(def.greetingAudioUrl, { ignoreMute: true });
                  }
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10.5px] font-black border transition active:scale-95 ${
                  isVoicePlaying
                    ? "bg-emerald-600 text-white border-emerald-700 animate-pulse"
                    : "bg-teal-50 hover:bg-teal-100 text-teal-900 border-teal-300"
                }`}
              >
                {isVoicePlaying ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Hentikan Suara</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Putar Suara</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-700 leading-relaxed">
              &ldquo;{def.purchaseGreeting}&rdquo;
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-2.5 space-y-1.5">
            <AssistantLivesBar assistantId={def.id} lives={def.maxLives} maxLives={def.maxLives} />
            <div className="text-[11px] font-semibold text-slate-700 leading-snug px-0.5">
              {def.livesRuleSummary}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSuccess();
              handleClose();
            }}
            className="btn-3d-green w-full py-2.5 rounded-2xl text-white font-black text-sm active:translate-y-0.5 transition"
          >
            Hore! Siap Praktikum Bersama {def.name}!
          </button>
        </div>
      </div>
    </div>
  );
};

interface AzzakiGossipModalProps {
  story: GossipStory | null;
  onClose: () => void;
}

export const AzzakiGossipModal: React.FC<AzzakiGossipModalProps> = ({ story, onClose }) => {
  const [stage, setStage] = useState<"prompt" | "continued" | "stopped">("prompt");

  if (!story) return null;

  const azzakiDef = SPECIAL_ASSISTANTS.azzaki;

  return (
    <div
      className="absolute inset-0 z-[70] bg-slate-900/65 flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-[366px] bg-[#fffdf7] rounded-3xl border-[4px] border-emerald-400 shadow-2xl overflow-hidden pop-in">
        <div className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-sm">
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Azzaki Tiba-tiba Gibah!</span>
          </div>
          <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">
            Topik: {story.target}
          </span>
        </div>

        <div className="p-4 space-y-3 text-slate-800 max-h-[78dvh] overflow-y-auto">
          <div className="flex items-center gap-3 bg-emerald-50 rounded-2xl border-2 border-emerald-200 p-2.5">
            <div className="w-[78px] h-[78px] rounded-2xl bg-[#67a3ba] border-2 border-emerald-500 overflow-hidden shrink-0">
              <Viewport3D
                key={`gossip-azzaki-${stage}`}
                build={asstBuilder}
                h={78}
                cam={[0, 0.44, 2.05]}
                lookAt={[0, 0.40, 0]}
                fov={38}
                initRx={0.02}
                autoRotate={false}
                drag={false}
                pr={{
                  m: stage === "continued" ? "laugh" : stage === "stopped" ? "ask" : "happy",
                  look: azzakiDef.look,
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10.5px] font-black text-emerald-800">
                Azzaki · Ceplas-ceplos di Lab
              </div>
              <div className="text-xs font-bold text-slate-700 leading-snug mt-0.5">
                {stage === "prompt"
                  ? "Eh tunggu sebentar, lu harus tau cerita ini..."
                  : stage === "continued"
                  ? "Wkwk nah kan keterusan ngobrolnya!"
                  : "Oke bos, balik fokus ke reaksi kimia!"}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border-2 border-slate-200 p-3 space-y-2 text-xs font-semibold text-slate-700 leading-relaxed">
            <p>&ldquo;{story.intro}&rdquo;</p>
            {stage === "continued" && (
              <>
                {story.continueLines.map((line, i) => (
                  <p key={i} className="text-slate-700 border-t border-slate-100 pt-2">
                    &ldquo;{line}&rdquo;
                  </p>
                ))}
                <p className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 font-extrabold text-amber-950">
                  {story.realizeLine}
                </p>
              </>
            )}
            {stage === "stopped" && (
              <p className="bg-emerald-50 border border-emerald-300 rounded-xl p-2.5 font-extrabold text-emerald-950">
                &ldquo;{story.stopReply}&rdquo;
              </p>
            )}
          </div>

          {stage === "prompt" ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPick();
                  setStage("continued");
                }}
                className="btn-3d-gold w-full py-2.5 px-3 rounded-2xl text-amber-950 font-black text-xs active:translate-y-0.5 transition"
              >
                Lanjutkan Obrolan Gibahnya
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setStage("stopped");
                }}
                className="btn-3d-blue w-full py-2.5 px-3 rounded-2xl text-white font-black text-xs active:translate-y-0.5 transition"
              >
                Hentikan Gibahnya
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="btn-3d-green w-full py-2.5 rounded-2xl text-white font-black text-xs active:translate-y-0.5 transition"
            >
              Lanjutkan Praktikum!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
