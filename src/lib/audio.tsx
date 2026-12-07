"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { assetPath } from "@/lib/asset";
import { useLang, type T } from "@/lib/lang";

export type SoundMood = "day" | "night";
export type BgmScene = "stall" | "story" | "reading";

export type BgmTrack = {
  scene: BgmScene;
  src: string;
  shortTitle: T;
  title: T;
  artist: T;
  license: string;
};

/** Single authoritative BGM catalog mapped cleanly to site routes. */
export const BGM_TRACKS: Record<BgmScene, BgmTrack> = {
  stall: {
    scene: "stall",
    src: assetPath("/audio/stall.mp3"),
    shortTitle: { zh: "Bossa Antigua", en: "Bossa Antigua" },
    title: { zh: "Bossa Antigua", en: "Bossa Antigua" },
    artist: { zh: "Kevin MacLeod · 爵士原声吉他", en: "Kevin MacLeod · Acoustic Bossa" },
    license: "CC BY 4.0 · incompetech.com",
  },
  story: {
    scene: "story",
    src: assetPath("/audio/story.mp3"),
    shortTitle: { zh: "肖邦夜曲", en: "Chopin Nocturne" },
    title: { zh: "肖邦 · F 大调夜曲 Op.15 No.1", en: "Chopin · Nocturne Op.15 No.1" },
    artist: { zh: "Musopen 独奏钢琴", en: "Musopen Solo Piano" },
    license: "CC0 Public Domain",
  },
  reading: {
    scene: "reading",
    src: assetPath("/audio/reading.mp3"),
    shortTitle: { zh: "萨蒂钢琴", en: "Gymnopédie No.1" },
    title: { zh: "萨蒂 · 吉诺佩蒂第一号", en: "Satie · Gymnopédie No.1" },
    artist: { zh: "Robin Alciatore · 独奏钢琴", en: "Robin Alciatore · Solo Piano" },
    license: "Public Domain · Musopen",
  },
};

const TARGET_VOLUME = 0.42;
const CROSSFADE_MS = 1400;

function sceneForPath(pathname: string | null): BgmScene {
  const clean = (pathname ?? "/").replace(/\/+$/, "") || "/";
  if (clean === "/story" || clean.startsWith("/story/")) return "story";
  if (clean === "/resume" || clean.startsWith("/p/")) return "reading";
  return "stall";
}

/** Creates a Web Audio context for interactive SFX, or returns null when unavailable. */
export function createAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

/** Warm short griddle sizzle synthesized from band-passed crackle noise. */
export function sizzle(ctx: AudioContext) {
  if (ctx.state === "suspended") void ctx.resume();
  const dur = 0.48;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env =
      Math.sin(Math.min(1, i / (ctx.sampleRate * 0.04)) * (Math.PI / 2)) * (1 - i / data.length);
    const crackle = Math.random() < 0.025 ? 2.8 : 1;
    data[i] = (Math.random() * 2 - 1) * crackle * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 3400;
  band.Q.value = 0.75;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  src.connect(band).connect(gain).connect(ctx.destination);
  src.start();
}

/** Subtle wooden tap synthesized with Web Audio. */
export function woodTap(ctx: AudioContext) {
  if (ctx.state === "suspended") void ctx.resume();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(190, now + 0.065);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

/** Tactile hanko stamp thump + crisp paper burst synthesized with Web Audio. */
export function stampThud(ctx: AudioContext) {
  if (ctx.state === "suspended") void ctx.resume();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const thudGain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(155, now);
  osc.frequency.exponentialRampToValueAtTime(58, now + 0.09);
  thudGain.gain.setValueAtTime(0.12, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  osc.connect(thudGain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.105);

  const dur = 0.045;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env = 1 - i / data.length;
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 1200;
  band.Q.value = 1.1;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.08, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(band).connect(noiseGain).connect(ctx.destination);
  noise.start(now);
}

type AudioContextValue = {
  sound: boolean;
  playing: boolean;
  mood: SoundMood;
  scene: BgmScene;
  track: BgmTrack;
  toggleSound: () => void;
  setMood: (m: SoundMood) => void;
  audioRef: RefObject<AudioContext | null>;
  playSizzle: () => void;
  playWoodTap: () => void;
  playStampThud: () => void;
};

const AudioCtx = createContext<AudioContextValue>({
  sound: true,
  playing: false,
  mood: "night",
  scene: "stall",
  track: BGM_TRACKS.stall,
  toggleSound: () => {},
  setMood: () => {},
  audioRef: { current: null },
  playSizzle: () => {},
  playWoodTap: () => {},
  playStampThud: () => {},
});

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const scene = sceneForPath(pathname);
  const track = BGM_TRACKS[scene];

  const [sound, setSound] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [mood, setMood] = useState<SoundMood>("night");

  const audioRef = useRef<AudioContext | null>(null);
  const decksRef = useRef<Partial<Record<BgmScene, HTMLAudioElement>>>({});
  const fadeRafRef = useRef<number | null>(null);
  const fadeSeqRef = useRef(0);
  const soundRef = useRef(true);
  const playingRef = useRef(false);
  const sceneRef = useRef<BgmScene>(scene);

  soundRef.current = sound;
  playingRef.current = playing;
  sceneRef.current = scene;

  const ensureContext = useCallback((): AudioContext | null => {
    if (!audioRef.current) audioRef.current = createAudio();
    return audioRef.current;
  }, []);

  const getDeck = useCallback((s: BgmScene): HTMLAudioElement | null => {
    const existing = decksRef.current[s];
    if (existing) return existing;
    if (typeof Audio === "undefined") return null;
    const el = new Audio(BGM_TRACKS[s].src);
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;
    decksRef.current[s] = el;
    return el;
  }, []);

  const fadeTo = useCallback(
    (activeScene: BgmScene | null, durationMs = CROSSFADE_MS) => {
      const seq = ++fadeSeqRef.current;
      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }

      if (activeScene === null) {
        playingRef.current = false;
        setPlaying(false);
      } else {
        const targetDeck = getDeck(activeScene);
        if (targetDeck) {
          const playPromise = targetDeck.play();
          if (playPromise && typeof playPromise.then === "function") {
            void playPromise
              .then(() => {
                if (fadeSeqRef.current !== seq || !soundRef.current || sceneRef.current !== activeScene) {
                  if (!soundRef.current || sceneRef.current !== activeScene) {
                    targetDeck.pause();
                    targetDeck.volume = 0;
                  }
                  return;
                }
                playingRef.current = true;
                setPlaying(true);
              })
              .catch(() => {
                if (fadeSeqRef.current !== seq) return;
                if (fadeRafRef.current !== null) {
                  cancelAnimationFrame(fadeRafRef.current);
                  fadeRafRef.current = null;
                }
                targetDeck.volume = 0;
                playingRef.current = false;
                setPlaying(false);
              });
          } else {
            playingRef.current = true;
            setPlaying(true);
          }
        }
      }

      const startVolumes: Partial<Record<BgmScene, number>> = {};
      for (const [key, deck] of Object.entries(decksRef.current) as [BgmScene, HTMLAudioElement][]) {
        startVolumes[key] = deck.volume;
      }

      const startTs = typeof performance !== "undefined" ? performance.now() : 0;

      const step = (now: number) => {
        const raw = durationMs <= 0 ? 1 : Math.min(1, (now - startTs) / durationMs);
        const eased = raw * raw * (3 - 2 * raw);

        for (const [key, deck] of Object.entries(decksRef.current) as [BgmScene, HTMLAudioElement][]) {
          const from = startVolumes[key] ?? deck.volume;
          const to = key === activeScene ? TARGET_VOLUME : 0;
          deck.volume = Math.max(0, Math.min(1, from + (to - from) * eased));
        }

        if (raw < 1) {
          fadeRafRef.current = requestAnimationFrame(step);
        } else {
          fadeRafRef.current = null;
          for (const [key, deck] of Object.entries(decksRef.current) as [BgmScene, HTMLAudioElement][]) {
            if (key !== activeScene) {
              deck.pause();
            }
          }
        }
      };

      // If browser throttles rAF while tab is hidden and we are pausing all decks, pause cleanly at once.
      if (activeScene === null && typeof document !== "undefined" && document.hidden) {
        for (const deck of Object.values(decksRef.current)) {
          if (deck) {
            deck.volume = 0;
            deck.pause();
          }
        }
        return;
      }

      fadeRafRef.current = requestAnimationFrame(step);
    },
    [getDeck],
  );

  // Start immediately when permitted by the browser, and crossfade smoothly across routes while enabled.
  useEffect(() => {
    if (!soundRef.current) return;
    fadeTo(scene, CROSSFADE_MS);
  }, [scene, fadeTo]);

  // When autoplay is armed on load (`sound` is true) but blocked before user activation,
  // unlock and fade in on the visitor's very first interaction anywhere on the page.
  useEffect(() => {
    if (!sound || playing) return;
    const onFirstGesture = (e: Event) => {
      if (!soundRef.current || playingRef.current) return;
      if (e.target instanceof Element && e.target.closest("[data-sound-toggle]")) return;
      ensureContext();
      fadeTo(sceneRef.current, 900);
    };
    const events = ["pointerdown", "click", "touchend", "keydown"] as const;
    for (const type of events) {
      window.addEventListener(type, onFirstGesture, { capture: true, passive: true });
    }
    return () => {
      for (const type of events) {
        window.removeEventListener(type, onFirstGesture, { capture: true });
      }
    };
  }, [sound, playing, ensureContext, fadeTo]);

  const toggleSound = useCallback(() => {
    if (soundRef.current && playingRef.current) {
      soundRef.current = false;
      setSound(false);
      fadeTo(null, 400);
      return;
    }

    const ctx = ensureContext();
    soundRef.current = true;
    setSound(true);
    fadeTo(sceneRef.current, 900);
    if (ctx) {
      if (sceneRef.current === "stall") sizzle(ctx);
      else woodTap(ctx);
    }
  }, [ensureContext, fadeTo]);

  // Pause cleanly when the visitor switches away from this tab, and resume on return.
  useEffect(() => {
    const onVisibility = () => {
      if (!soundRef.current) return;
      if (document.hidden) fadeTo(null, 250);
      else fadeTo(sceneRef.current, 900);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [fadeTo]);

  useEffect(() => {
    const decks = decksRef.current;
    return () => {
      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }
      for (const deck of Object.values(decks)) {
        deck?.pause();
      }
      const ctx = audioRef.current;
      if (ctx && ctx.state !== "closed") void ctx.close().catch(() => undefined);
    };
  }, []);

  const playSizzle = useCallback(() => {
    if (soundRef.current && audioRef.current) sizzle(audioRef.current);
  }, []);

  const playWoodTap = useCallback(() => {
    if (!soundRef.current) return;
    const ctx = audioRef.current ?? ensureContext();
    if (ctx) woodTap(ctx);
  }, [ensureContext]);

  const playStampThud = useCallback(() => {
    if (!soundRef.current) return;
    const ctx = audioRef.current ?? ensureContext();
    if (ctx) stampThud(ctx);
  }, [ensureContext]);

  return (
    <AudioCtx.Provider
      value={{
        sound,
        playing,
        mood,
        scene,
        track,
        toggleSound,
        setMood,
        audioRef,
        playSizzle,
        playWoodTap,
        playStampThud,
      }}
    >
      {children}
    </AudioCtx.Provider>
  );
}

export function useAudio() {
  return useContext(AudioCtx);
}

export function SoundToggle({
  variant = "dark",
  className = "",
}: {
  variant?: "dark" | "light";
  className?: string;
}) {
  const { sound, playing, track, toggleSound } = useAudio();
  const { t } = useLang();
  const isLight = variant === "light";

  return (
    <div className={`group relative inline-flex ${className}`}>
      <button
        type="button"
        data-sound-toggle="true"
        onClick={toggleSound}
        aria-pressed={sound}
        aria-label={
          sound
            ? playing
              ? t({ zh: `关闭背景音乐与音效（${track.title.zh}）`, en: `Mute BGM & sound (${track.title.en})` })
              : t({ zh: `点击开始播放背景音乐（${track.title.zh}）`, en: `Click to start BGM (${track.title.en})` })
            : t({ zh: `打开背景音乐与音效（${track.title.zh}）`, en: `Play BGM & sound (${track.title.en})` })
        }
        className={
          "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 backdrop-blur-sm transition-all duration-200 sm:px-3 " +
          (isLight
            ? sound
              ? "border-[#c13b2a]/45 bg-[#fdf1e8] text-[#9b3424]"
              : "border-[#dfd2bc] bg-[#faf4e8]/85 text-[#5c5346] hover:border-[#bba98c] hover:text-[#1c1814]"
            : sound
              ? "border-[#e6b36c]/65 bg-[#2a1d14]/[0.82] text-[#ffda9c]"
              : "border-white/25 bg-[#140e1a]/65 text-[#efe8dc] hover:border-white/40 hover:text-white")
        }
      >
        {sound && playing ? (
          <span aria-hidden className="flex h-3.5 items-end gap-[2px]">
            <span className="bgm-bar bgm-bar-1 w-[2px] rounded-full bg-current" />
            <span className="bgm-bar bgm-bar-2 w-[2px] rounded-full bg-current" />
            <span className="bgm-bar bgm-bar-3 w-[2px] rounded-full bg-current" />
          </span>
        ) : (
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        )}
        <span className="font-mono-ui text-[10.5px] font-medium tracking-[0.06em]">
          BGM
        </span>
        {sound && (
          <>
            <span aria-hidden className="hidden text-[11px] font-normal opacity-65 sm:inline">
              ·
            </span>
            <span className="hidden max-w-[116px] truncate text-[11px] font-normal opacity-90 sm:inline">
              {t(track.shortTitle)}
            </span>
          </>
        )}
      </button>

      <div
        role="status"
        className={
          "pointer-events-none invisible absolute right-0 top-full z-40 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] translate-y-1 rounded-xl border px-3.5 py-2.5 text-left opacity-0 shadow-lg backdrop-blur-md transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 " +
          (isLight
            ? "border-[#e5dac6] bg-[#fdfbf6]/95 text-[#1d1915] shadow-[0_18px_40px_-14px_rgba(8,4,14,0.22)]"
            : "border-[#e6b36c]/30 bg-[#1a1322]/92 text-[#f6efe4] shadow-[0_18px_40px_-14px_rgba(4,2,10,0.78)]")
        }
      >
        <p
          className={
            "font-mono-ui text-[10px] tracking-[0.04em] " +
            (isLight ? "text-[#9b3424]" : "text-[#e6b36c]")
          }
        >
          {sound
            ? playing
              ? t({ zh: "正在播放", en: "Now playing" })
              : t({ zh: "点击任意处开始播放", en: "Click anywhere to start" })
            : t({ zh: "当前页面配乐（已关闭）", en: "Page BGM (muted)" })}
        </p>
        <p className="mt-0.5 font-serif-zh text-[13px] font-semibold leading-snug">
          {t(track.title)}
        </p>
        <p className={"mt-0.5 text-[11.5px] leading-snug " + (isLight ? "text-[#575046]" : "text-[#cfc6b8]")}>
          {t(track.artist)}
        </p>
        <p className={"font-mono-ui mt-1.5 text-[10px] " + (isLight ? "text-[#8c7f6f]" : "text-[#9d9488]")}>
          {track.license}
        </p>
      </div>
    </div>
  );
}
