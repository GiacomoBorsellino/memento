// audio.js — Sound effects (Web Audio API, procedural, no external files).
// Music lives in music.js; both share the AudioContext from audioContext.js.

import { getAC } from "./audioContext.js";
import { setMusicVolume } from "./music.js";

// User settings, pushed in by App via setAudioSettings().
let sfxEnabled = true;

export const setAudioSettings = ({ sfx, volume }) => {
  sfxEnabled = !!sfx;
  setMusicVolume(Math.max(0, Math.min(100, volume ?? 70)) / 100);
};

const tone = (freq, dur, type = "sine", vol = 0.2, startDelay = 0) => {
  if (!sfxEnabled) return;
  try {
    const ctx = getAC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.type = type;
    o.frequency.value = freq;
    const t = ctx.currentTime + startDelay;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
  } catch (e) {
    console.warn("Audio error:", e);
  }
};

export const sfxCardSelect = () => {
  // Harp-like pluck
  tone(523, 0.35, "triangle", 0.25);
  tone(659, 0.28, "triangle", 0.18, 0.08);
  tone(784, 0.22, "triangle", 0.14, 0.18);
};

export const sfxCardHover = () => {
  tone(440, 0.12, "sine", 0.07);
};

export const sfxClick = () => {
  tone(480, 0.09, "sine", 0.15);
};

export const sfxMenuOpen = () => {
  tone(360, 0.12, "sine", 0.1);
  tone(480, 0.1, "sine", 0.07, 0.08);
};

export const sfxTextReveal = () => {
  // Soft atmospheric chord
  [330, 415, 523].forEach((f, i) =>
    tone(f, 0.45, "triangle", 0.1 - i * 0.02, i * 0.1),
  );
};

export const sfxDiceRoll = () => {
  for (let i = 0; i < 10; i++) {
    tone(80 + Math.random() * 120, 0.05, "sawtooth", 0.12, i * 0.07);
  }
};

export const sfxDiceLand = (value) => {
  // Different pitch based on result
  const base = 180 + value * 30;
  tone(base, 0.4, "triangle", 0.22);
  tone(base * 1.5, 0.25, "triangle", 0.12, 0.12);
};

export const sfxClue = () => {
  // Two-note "aha": rising augmented second (gypsy minor colour)
  tone(587, 0.3, "triangle", 0.12);
  tone(698, 0.45, "triangle", 0.1, 0.12);
};

export const sfxPageTurn = () => {
  // Soft whoosh
  tone(200, 0.18, "sine", 0.08);
  tone(150, 0.22, "sine", 0.06, 0.1);
};

export const sfxTransition = () => {
  // Low ambient swell
  [110, 138, 165].forEach((f, i) => tone(f, 0.65, "sine", 0.08, i * 0.12));
};

// ── Phone PIN pad ─────────────────────────────────────────────

export const sfxPinKey = () => {
  tone(1200, 0.05, "square", 0.04);
};

export const sfxPinError = () => {
  tone(220, 0.14, "square", 0.08);
  tone(196, 0.22, "square", 0.08, 0.15);
};

export const sfxPinSuccess = () => {
  [659, 880, 1319].forEach((f, i) => tone(f, 0.25, "sine", 0.1, i * 0.09));
};

// ── Old mechanisms: dial lock, astronomical clock ─────────────

export const sfxTick = () => {
  // a notch of a brass wheel
  tone(1800, 0.03, "square", 0.03);
  tone(900, 0.04, "triangle", 0.05, 0.01);
};

export const sfxLatch = () => {
  // "scatto": two dry metallic clicks
  tone(1400, 0.05, "square", 0.06);
  tone(700, 0.08, "triangle", 0.12, 0.05);
};

export const sfxThud = () => {
  // "tonfo": the mechanism falls back
  tone(90, 0.35, "sine", 0.3);
  tone(70, 0.45, "triangle", 0.18, 0.06);
  tone(240, 0.08, "square", 0.04, 0.02);
};

export const sfxUnlock = () => {
  // heavy bolt, then a low resonance
  tone(120, 0.25, "triangle", 0.25);
  tone(1100, 0.06, "square", 0.05, 0.18);
  [196, 247, 294].forEach((f, i) => tone(f, 0.9, "sine", 0.08, 0.3 + i * 0.15));
};
