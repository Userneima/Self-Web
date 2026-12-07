"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useLang } from "@/lib/lang";

export type SoundMood = "day" | "night";

// Optional override: place a custom track at public/audio/bgm.mp3 and set its
// path here (or via NEXT_PUBLIC_BGM_URL) to replace the built-in lo-fi synth.
const CUSTOM_BGM_URL = process.env.NEXT_PUBLIC_BGM_URL ?? "";

/** Creates a Web Audio context, or returns null when AudioContext is unavailable. */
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

function midiToFreq(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 8-bar warm Cmaj7/Am9 chord cycle inspired by late-night Japanese street stalls.
// Daytime mode shifts +2 semitones (D major / B minor pentatonic) and opens the lowpass.
const CHORDS: { bass: number; keys: number[]; melody: [number, number, number][] }[] = [
  { bass: 41, keys: [53, 57, 60, 64, 67], melody: [[0.5, 4, 0.9], [2.5, 3, 0.75]] }, // Fmaj9
  { bass: 40, keys: [52, 55, 59, 62, 67], melody: [[1.0, 2, 0.85], [3.0, 1, 0.7]] }, // Em7
  { bass: 38, keys: [50, 53, 57, 60, 64], melody: [[0.75, 0, 0.9], [2.25, 2, 0.75], [3.25, 3, 0.65]] }, // Dm9
  { bass: 36, keys: [48, 52, 55, 59, 62], melody: [[1.5, 4, 0.8]] }, // Cmaj9
  { bass: 41, keys: [53, 57, 60, 64, 67], melody: [[0.5, 5, 0.85], [2.75, 3, 0.75]] }, // Fmaj9
  { bass: 43, keys: [55, 60, 62, 64, 69], melody: [[1.25, 2, 0.8], [3.0, 4, 0.7]] }, // G13sus4
  { bass: 45, keys: [57, 60, 64, 67, 71], melody: [[0.5, 3, 0.9], [2.0, 2, 0.8], [3.25, 0, 0.68]] }, // Am9
  { bass: 43, keys: [55, 59, 62, 64, 67], melody: [[1.5, 1, 0.8], [3.0, 2, 0.65]] }, // G6
];
const PENTATONIC = [72, 74, 76, 79, 81, 84];
const BEAT_SEC = 60 / 68;
const BAR_SEC = BEAT_SEC * 4;

/** Procedural warm lo-fi Web Audio engine with smooth fades, mood filtering, and reverb. */
class LoFiEngine {
  private ctx: AudioContext;
  private masterGain: GainNode;
  private warmFilter: BiquadFilterNode;
  private bedSource: AudioBufferSourceNode | null = null;
  private schedulerId: number | null = null;
  private fadeTimer: number | null = null;
  private mood: SoundMood = "night";
  private playing = false;
  private barIndex = 0;
  private nextBarTime = 0;

  constructor(ctx: AudioContext, initialMood: SoundMood) {
    this.ctx = ctx;
    this.mood = initialMood;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.warmFilter = ctx.createBiquadFilter();
    this.warmFilter.type = "lowpass";
    this.warmFilter.frequency.value = initialMood === "day" ? 2350 : 1420;
    this.warmFilter.Q.value = 0.55;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.25;

    // Gentle room reverb synthesized cleanly once per engine instance.
    const convolver = ctx.createConvolver();
    convolver.buffer = this.buildRoomImpulse(2.1);
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.28;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = BEAT_SEC * 0.42;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 1050;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.2;
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.14;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.82;

    this.masterGain.connect(this.warmFilter);
    this.warmFilter.connect(dryGain).connect(compressor);
    this.warmFilter.connect(convolver).connect(wetGain).connect(compressor);
    this.warmFilter.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayWet).connect(compressor);
    delayFilter.connect(delayFeedback).connect(delay);
    compressor.connect(ctx.destination);
  }

  private buildRoomImpulse(seconds: number) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 2.7);
        const white = (Math.random() * 2 - 1) * decay;
        prev = prev * 0.65 + white * 0.35;
        data[i] = prev;
      }
    }
    return buf;
  }

  private ensureRoomBed() {
    if (this.bedSource) return;
    const seconds = 4;
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.992 * b0 + w * 0.04;
        b1 = 0.96 * b1 + b0 * 0.12;
        data[i] = b1 * 0.28;
      }
      // Crossfade ends gently so the 4s bed loops seamlessly.
      const fade = Math.floor(this.ctx.sampleRate * 0.08);
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        data[i] *= t;
        data[len - 1 - i] *= t;
      }
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 380;
    bp.Q.value = 0.6;
    const bedGain = this.ctx.createGain();
    bedGain.gain.value = 0.012;
    src.connect(bp).connect(bedGain).connect(this.masterGain);
    src.start();
    this.bedSource = src;
  }

  setMood(nextMood: SoundMood) {
    this.mood = nextMood;
    const now = this.ctx.currentTime;
    const targetFreq = nextMood === "day" ? 2350 : 1420;
    this.warmFilter.frequency.cancelScheduledValues(now);
    this.warmFilter.frequency.setTargetAtTime(targetFreq, now, 0.35);
  }

  start() {
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.ensureRoomBed();
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.28, now + 1.05);

    if (this.playing) return;
    this.playing = true;
    this.nextBarTime = now + 0.06;
    this.tick();
    this.schedulerId = window.setInterval(() => this.tick(), 240);
  }

  stop(suspendCtx = false) {
    if (!this.playing && this.schedulerId === null) return;
    this.playing = false;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    if (suspendCtx) {
      if (this.fadeTimer !== null) window.clearTimeout(this.fadeTimer);
      this.fadeTimer = window.setTimeout(() => {
        if (!this.playing && this.ctx.state === "running") void this.ctx.suspend();
      }, 380);
    }
  }

  dispose() {
    this.stop(false);
    try {
      this.bedSource?.stop();
    } catch {}
    this.bedSource = null;
  }

  private tick() {
    if (!this.playing) return;
    const lookAhead = this.ctx.currentTime + 0.5;
    while (this.nextBarTime < lookAhead) {
      this.scheduleBar(this.nextBarTime, this.barIndex);
      this.nextBarTime += BAR_SEC;
      this.barIndex += 1;
    }
  }

  private scheduleBar(t0: number, idx: number) {
    const chord = CHORDS[idx % CHORDS.length];
    const cycle = Math.floor(idx / CHORDS.length);
    const transpose = this.mood === "day" ? 2 : 0;

    this.playBass(midiToFreq(chord.bass + transpose), t0, BAR_SEC * 0.88);
    chord.keys.forEach((m, kIdx) => {
      this.playWarmKey(midiToFreq(m + transpose), t0 + kIdx * 0.042, BAR_SEC * 0.92);
    });

    // Subtle organic variation every alternate 8-bar loop.
    chord.melody.forEach(([beatOff, scaleIdx, vel], mIdx) => {
      if (cycle % 2 === 1 && mIdx === 1 && idx % 3 === 0) return;
      const shiftedIdx = cycle % 2 === 1 && mIdx === 0 ? Math.min(PENTATONIC.length - 1, scaleIdx + 1) : scaleIdx;
      const noteTime = t0 + beatOff * BEAT_SEC;
      this.playChime(midiToFreq(PENTATONIC[shiftedIdx] + transpose), noteTime, vel);
    });
  }

  private playWarmKey(freq: number, t: number, dur: number) {
    const fundamental = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const tine = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const harmGain = this.ctx.createGain();
    const tineGain = this.ctx.createGain();

    fundamental.type = "sine";
    fundamental.frequency.setValueAtTime(freq, t);
    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(freq * 2, t);
    tine.type = "triangle";
    tine.frequency.setValueAtTime(freq * 3, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.028);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    harmGain.gain.setValueAtTime(0.012, t);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.45, dur * 0.35));

    tineGain.gain.setValueAtTime(0.004, t);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

    fundamental.connect(gain);
    harmonic.connect(harmGain).connect(gain);
    tine.connect(tineGain).connect(gain);
    gain.connect(this.masterGain);

    fundamental.start(t);
    harmonic.start(t);
    tine.start(t);
    const stopAt = t + dur + 0.06;
    fundamental.stop(stopAt);
    harmonic.stop(stopAt);
    tine.stop(stopAt);
  }

  private playBass(freq: number, t: number, dur: number) {
    const sub = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    sub.type = "sine";
    sub.frequency.setValueAtTime(freq, t);
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, t);

    filter.type = "lowpass";
    filter.frequency.value = 280;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.145, t + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    overGain.gain.setValueAtTime(0.22, t);
    overGain.gain.exponentialRampToValueAtTime(0.01, t + dur * 0.5);

    sub.connect(filter);
    overtone.connect(overGain).connect(filter);
    filter.connect(gain).connect(this.masterGain);

    sub.start(t);
    overtone.start(t);
    const stopAt = t + dur + 0.06;
    sub.stop(stopAt);
    overtone.stop(stopAt);
  }

  private playChime(freq: number, t: number, vel: number) {
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const harmGain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(freq * 2, t);

    const peak = 0.046 * vel;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);

    harmGain.gain.setValueAtTime(0.24, t);
    harmGain.gain.exponentialRampToValueAtTime(0.005, t + 0.26);

    osc.connect(gain);
    harmonic.connect(harmGain).connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + 1.52);
    harmonic.stop(t + 1.52);
  }
}

type AudioContextValue = {
  sound: boolean;
  mood: SoundMood;
  toggleSound: () => void;
  setMood: (m: SoundMood) => void;
  audioRef: RefObject<AudioContext | null>;
  playSizzle: () => void;
  playWoodTap: () => void;
  playStampThud: () => void;
};

const AudioCtx = createContext<AudioContextValue>({
  sound: false,
  mood: "night",
  toggleSound: () => {},
  setMood: () => {},
  audioRef: { current: null },
  playSizzle: () => {},
  playWoodTap: () => {},
  playStampThud: () => {},
});

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const [sound, setSound] = useState(false);
  const [mood, setMoodState] = useState<SoundMood>("night");
  const audioRef = useRef<AudioContext | null>(null);
  const engineRef = useRef<LoFiEngine | null>(null);
  const trackRef = useRef<HTMLAudioElement | null>(null);
  const soundRef = useRef(false);
  const moodRef = useRef<SoundMood>("night");

  soundRef.current = sound;

  const ensureContext = useCallback((): AudioContext | null => {
    if (!audioRef.current) audioRef.current = createAudio();
    return audioRef.current;
  }, []);

  const setMood = useCallback((nextMood: SoundMood) => {
    moodRef.current = nextMood;
    setMoodState(nextMood);
    engineRef.current?.setMood(nextMood);
  }, []);

  const startTrack = useCallback(() => {
    if (CUSTOM_BGM_URL) {
      if (!trackRef.current) {
        const el = new Audio(CUSTOM_BGM_URL);
        el.loop = true;
        el.volume = 0.42;
        trackRef.current = el;
      }
      void trackRef.current.play().catch(() => undefined);
      return;
    }
    const ctx = ensureContext();
    if (!ctx) return;
    if (!engineRef.current) engineRef.current = new LoFiEngine(ctx, moodRef.current);
    engineRef.current.start();
  }, [ensureContext]);

  const stopTrack = useCallback((suspendCtx = true) => {
    if (trackRef.current) trackRef.current.pause();
    engineRef.current?.stop(suspendCtx);
  }, []);

  const toggleSound = useCallback(() => {
    if (soundRef.current) {
      setSound(false);
      stopTrack(true);
      return;
    }
    const ctx = ensureContext();
    if (!ctx && !CUSTOM_BGM_URL) return;
    setSound(true);
    startTrack();
    if (ctx) sizzle(ctx);
  }, [ensureContext, startTrack, stopTrack]);

  // Pause cleanly when the visitor switches away from this tab, and resume on return.
  useEffect(() => {
    const onVisibility = () => {
      if (!soundRef.current) return;
      if (document.hidden) stopTrack(true);
      else startTrack();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [startTrack, stopTrack]);

  useEffect(() => {
    const engine = engineRef.current;
    const track = trackRef.current;
    const ctx = audioRef.current;
    return () => {
      track?.pause();
      engine?.dispose();
      if (ctx && ctx.state !== "closed") void ctx.close().catch(() => undefined);
    };
  }, []);

  const playSizzle = useCallback(() => {
    if (soundRef.current && audioRef.current) sizzle(audioRef.current);
  }, []);

  const playWoodTap = useCallback(() => {
    if (soundRef.current && audioRef.current) woodTap(audioRef.current);
  }, []);

  const playStampThud = useCallback(() => {
    if (soundRef.current && audioRef.current) stampThud(audioRef.current);
  }, []);

  return (
    <AudioCtx.Provider
      value={{
        sound,
        mood,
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
  const { sound, toggleSound } = useAudio();
  const { t } = useLang();
  const isLight = variant === "light";

  return (
    <button
      type="button"
      onClick={toggleSound}
      aria-pressed={sound}
      aria-label={
        sound
          ? t({ zh: "关闭背景音乐与音效", en: "Mute BGM & sound" })
          : t({ zh: "打开背景音乐与音效", en: "Play BGM & sound" })
      }
      title={
        sound
          ? t({ zh: "背景音乐已开（点击静音）", en: "BGM on (click to mute)" })
          : t({ zh: "开启背景音乐与音效", en: "Play warm BGM & sound" })
      }
      className={
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 backdrop-blur-sm transition-all duration-200 sm:px-3 " +
        (isLight
          ? sound
            ? "border-[#b8732a]/55 bg-[#fff5e2]/90 text-[#8a4d12]"
            : "border-[#dfd6c6] bg-[#faf6ee]/80 text-[#5c5346] hover:border-[#bba98c] hover:text-[#171512]"
          : sound
            ? "border-[#e6b36c]/65 bg-[#2a1d14]/82 text-[#ffda9c]"
            : "border-white/25 bg-[#140e1a]/65 text-[#efe8dc] hover:border-white/40 hover:text-white") +
        (className ? ` ${className}` : "")
      }
    >
      {sound ? (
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
        {sound ? "BGM" : t({ zh: "BGM", en: "BGM" })}
      </span>
    </button>
  );
}
