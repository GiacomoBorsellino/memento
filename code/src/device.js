// device.js — What kind of device we run on, decided once at load.
//
// isTouchDevice: the primary input can't hover (phones, tablets). Used for
//   the tap-and-confirm card flow, the lighter background and the LITE music
//   engine with bigger audio buffers (busy phone CPUs crackle otherwise).
// prefersReducedMotion: the user asked the OS for less animation.

const media = (query) =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(query).matches;

export const isTouchDevice = media("(hover: none)");
export const prefersReducedMotion = media("(prefers-reduced-motion: reduce)");
