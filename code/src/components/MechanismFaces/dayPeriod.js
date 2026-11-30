// MechanismFaces/dayPeriod.js — Day or night, and the part of the day, for
// an hour 0–23. On a dial with hands 06:45 and 18:45 look the same: the
// clock face shows a sun or a moon in a small window, and the astronomical
// clock writes the part of the day under its value.

/** true from 6:00 to 17:59 (the sun is in the window). */
export const isDaytime = (hours) => hours >= 6 && hours < 18;

/** "di mattina" | "del pomeriggio" | "di sera" | "di notte" */
export function dayPeriod(hours) {
  if (hours >= 6 && hours < 12) return "di mattina";
  if (hours >= 12 && hours < 18) return "del pomeriggio";
  if (hours >= 18 && hours < 22) return "di sera";
  return "di notte";
}
