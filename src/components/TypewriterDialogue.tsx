import React, { useEffect, useRef, useState } from "react";
import { DialogueVoice, soundEngine } from "../utils/sound";

export interface TypewriterDialogueProps {
  text: string;
  voice?: DialogueVoice;
  active?: boolean;
  speedMs?: number;
  className?: string;
}

export const TypewriterDialogue: React.FC<TypewriterDialogueProps> = ({
  text,
  voice = "default",
  active = true,
  speedMs = 22,
  className = "",
}) => {
  const [isTyping, setIsTyping] = useState<boolean>(() => Boolean(active && text));
  const prevTextRef = useRef<string>(active ? "" : text);
  const boxRef = useRef<HTMLDivElement>(null);
  const textSpanRef = useRef<HTMLSpanElement>(null);
  const skipFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const span = textSpanRef.current;

    if (!active) {
      prevTextRef.current = text;
      skipFnRef.current = null;
      if (span) span.textContent = text;
      setIsTyping(false);
      return;
    }

    if (text === prevTextRef.current) {
      return;
    }

    prevTextRef.current = text;
    if (!text) {
      skipFnRef.current = null;
      if (span) span.textContent = "";
      setIsTyping(false);
      return;
    }

    if (span) span.textContent = "";
    setIsTyping(true);

    let idx = 0;
    let alive = true;
    let timerId = 0;

    const finishImmediate = () => {
      if (!alive) return;
      alive = false;
      window.clearTimeout(timerId);
      if (textSpanRef.current) {
        textSpanRef.current.textContent = text;
      }
      const box = boxRef.current;
      if (box && box.scrollHeight > box.clientHeight) {
        box.scrollTop = box.scrollHeight;
      }
      skipFnRef.current = null;
      setIsTyping(false);
    };

    skipFnRef.current = finishImmediate;

    // Batch 2 characters per tick (~40ms) on normal speed so mobile devices avoid 22ms DOM churn
    const charsPerStep = speedMs <= 28 ? 2 : 1;
    const baseStepMs = Math.max(32, speedMs * charsPerStep);

    const step = () => {
      if (!alive) return;
      idx = Math.min(text.length, idx + charsPerStep);
      if (textSpanRef.current) {
        textSpanRef.current.textContent = text.slice(0, idx);
      }

      const ch = text[idx - 1];
      if (ch && /[\p{L}\p{N}]/u.test(ch)) {
        soundEngine.playDialogueBlip(voice, idx);
      }

      const box = boxRef.current;
      if (box && box.scrollHeight > box.clientHeight) {
        box.scrollTop = box.scrollHeight;
      }

      if (idx < text.length) {
        const nextCh = text[idx];
        const delay = nextCh === " " ? Math.max(18, Math.round(baseStepMs * 0.65)) : baseStepMs;
        timerId = window.setTimeout(step, delay);
      } else {
        alive = false;
        skipFnRef.current = null;
        setIsTyping(false);
      }
    };

    timerId = window.setTimeout(step, 16);

    return () => {
      alive = false;
      skipFnRef.current = null;
      window.clearTimeout(timerId);
    };
  }, [text, active, voice, speedMs]);

  return (
    <div
      ref={boxRef}
      onClick={(e) => {
        if (isTyping && skipFnRef.current) {
          e.stopPropagation();
          skipFnRef.current();
        }
      }}
      title={isTyping ? "Ketuk untuk tampilkan teks langsung" : undefined}
      className={`${className} ${isTyping ? "cursor-pointer" : ""}`}
    >
      <span ref={textSpanRef}>{active ? "" : text}</span>
      {isTyping && (
        <span className="inline-block w-[5px] h-[11px] ml-0.5 align-middle bg-teal-600/80 animate-pulse rounded-[1px]" />
      )}
    </div>
  );
};
