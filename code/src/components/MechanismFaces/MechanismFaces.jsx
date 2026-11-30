// MechanismFaces/MechanismFaces.jsx — Small SVG dials shared by the dial lock
// (the pendulum clock beside it) and the astronomical clock (its four rings).
// Brass on dark enamel, drawn in code: no images to load.

import { isDaytime } from "./dayPeriod.js";
import "./MechanismFaces.css";

const R = 40; // every face is drawn in a 100×100 box centred on 0,0

const polar = (deg, r) => {
  const a = ((deg - 90) * Math.PI) / 180; // 0° = 12 o'clock, clockwise
  return [Math.cos(a) * r, Math.sin(a) * r];
};

/**
 * Clock face with hour and minute hands. `hours` 0–23, `minutes` 0–59.
 * A small window above the centre shows a sun by day (6:00–17:59) and a
 * moon with a star by night, as on old clocks: with hands only, 06:45 and
 * 18:45 would look the same.
 */
export function ClockFace({ hours, minutes = 0, size = 96, label }) {
  const [hx, hy] = polar(((hours % 12) + minutes / 60) * 30, R * 0.5);
  const [mx, my] = polar(minutes * 6, R * 0.78);
  const day = isDaytime(hours);
  return (
    <svg className="mech-face" viewBox="-50 -50 100 100" width={size} height={size} role="img" aria-label={label}>
      <circle className="mech-face__rim" r={R + 4} />
      <circle className="mech-face__plate" r={R} />
      {Array.from({ length: 12 }, (_, i) => {
        const [x1, y1] = polar(i * 30, R - 2);
        const [x2, y2] = polar(i * 30, i % 3 === 0 ? R - 9 : R - 6);
        return <line key={i} className="mech-face__tick" x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {/* day/night window, at the top as on old clocks (the hour hand
          covers it only around noon and midnight, when it's obvious anyway) */}
      <g transform="translate(0 -19)">
        <circle className={`mech-face__window mech-face__window--${day ? "day" : "night"}`} r="8.5" />
        {day ? (
          <g className="mech-face__window-sun">
            {Array.from({ length: 8 }, (_, i) => {
              const [x1, y1] = polar(i * 45, 4.2);
              const [x2, y2] = polar(i * 45, 6.4);
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
            })}
            <circle r="3.2" />
          </g>
        ) : (
          <g>
            <circle className="mech-face__window-moon" cx="-1" r="4.6" />
            <circle className="mech-face__window--night" cx="1.4" cy="-1.2" r="4" />
            <circle className="mech-face__window-moon" cx="4.2" cy="-4" r="0.8" />
          </g>
        )}
      </g>
      <line className="mech-face__hand mech-face__hand--hour" x1="0" y1="0" x2={hx} y2={hy} />
      <line className="mech-face__hand" x1="0" y1="0" x2={mx} y2={my} />
      <circle className="mech-face__pin" r="2.5" />
    </svg>
  );
}

/**
 * The sun's path from dawn (left) to sunset (right): a half circle with one
 * notch per position; the sun sits on position `index` of `count`.
 */
export function SunArc({ index, count, size = 96, label }) {
  const pos = (i) => {
    const a = Math.PI - (Math.PI * i) / Math.max(1, count - 1);
    return [Math.cos(a) * R, 18 - Math.sin(a) * R];
  };
  const [sx, sy] = pos(index);
  return (
    <svg className="mech-face" viewBox="-50 -50 100 100" width={size} height={size} role="img" aria-label={label}>
      <circle className="mech-face__rim" r={R + 4} />
      <circle className="mech-face__plate" r={R} />
      <line className="mech-face__horizon" x1={-R} y1="18" x2={R} y2="18" />
      <path className="mech-face__path" d={`M${-R + 4},18 A${R - 4},${R - 4} 0 0 1 ${R - 4},18`} />
      {Array.from({ length: count }, (_, i) => {
        const [x, y] = pos(i);
        return <circle key={i} className="mech-face__notch" cx={x * 0.9} cy={18 + (y - 18) * 0.9} r="1.6" />;
      })}
      <g className="mech-face__sun" transform={`translate(${sx * 0.9} ${18 + (sy - 18) * 0.9})`}>
        {Array.from({ length: 8 }, (_, i) => {
          const [x1, y1] = polar(i * 45, 6.5);
          const [x2, y2] = polar(i * 45, 9.5);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
        <circle r="5.5" />
      </g>
    </svg>
  );
}

/**
 * Moon phase `index` of `count` (0 = new moon, count/2 = full moon), as seen
 * from the northern hemisphere: waxing lit on the right, waning on the left.
 */
export function MoonPhase({ index, count, size = 96, label }) {
  const p = index / count; // 0 new · 0.25 first quarter · 0.5 full · 0.75 last quarter
  const r = R * 0.72;
  const right = p < 0.5;
  const c = Math.cos(2 * Math.PI * p); // 1 new, 0 quarter, −1 full
  const rx = Math.abs(c) * r;
  // lit limb: half circle on the lit side, top → bottom
  const limb = `A${r},${r} 0 0 ${right ? 1 : 0} 0,${r}`;
  // terminator: bottom → top, bulging toward the lit side for a crescent,
  // toward the dark side for a gibbous moon
  const sweep = right ? (c > 0 ? 0 : 1) : (c > 0 ? 1 : 0);
  const terminator = `A${rx},${r} 0 0 ${sweep} 0,${-r}`;
  return (
    <svg className="mech-face" viewBox="-50 -50 100 100" width={size} height={size} role="img" aria-label={label}>
      <circle className="mech-face__rim" r={R + 4} />
      <circle className="mech-face__plate" r={R} />
      <circle className="mech-face__moon-dark" r={r} />
      <path className="mech-face__moon-lit" d={`M0,${-r} ${limb} ${terminator} Z`} />
    </svg>
  );
}

const ZODIAC = {
  Ariete: "♈", Toro: "♉", Gemelli: "♊", Cancro: "♋", Leone: "♌", Vergine: "♍",
  Bilancia: "♎", Scorpione: "♏", Sagittario: "♐", Capricorno: "♑", Acquario: "♒", Pesci: "♓",
};

/** A zodiac sign engraved on the plate (U+FE0E: text glyph, not an emoji). */
export function ZodiacSign({ name, size = 96, label }) {
  return (
    <svg className="mech-face" viewBox="-50 -50 100 100" width={size} height={size} role="img" aria-label={label}>
      <circle className="mech-face__rim" r={R + 4} />
      <circle className="mech-face__plate" r={R} />
      <circle className="mech-face__ring" r={R - 7} />
      <text className="mech-face__glyph" y="2">{(ZODIAC[name] ?? "?") + "︎"}</text>
    </svg>
  );
}
