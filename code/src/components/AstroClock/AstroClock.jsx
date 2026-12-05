// AstroClock/AstroClock.jsx — The astronomical clock that opens the crypt
// (Chapter 2), for "astroClock" nodes.
//
// Every ring (disco) has one or more wheels to turn and a lever to FIX it.
// The rings must be fixed in the right order, each at the right value: a
// right step clicks ("scatto") and the ring stays fixed; a wrong one makes
// the whole mechanism fall back ("tonfo") and every ring is free again.
//
// story.json:
//   "astroClock": {
//     "rings": [                          shown in this order
//       { "id": "orologio", "label": "Orologio", "type": "clock",
//         "wheels": [["00", …, "23"], ["00", "15", "30", "45"]] },
//       { "id": "sole", "label": "Sole", "type": "sun", "wheels": [["0", "1/4", "2/4", "3/4", "1"]] },
//       { "id": "luna", "label": "Luna", "type": "moon", "wheels": [[8 phases]] },
//       { "id": "zodiaco", "label": "Zodiaco", "type": "zodiac", "wheels": [[12 signs]] }
//     ],
//     "solution": [ { "ring": "sole", "value": "3/4" }, { "ring": "orologio", "value": ["18", "45"] }, … ],
//     "prompt", "errorText", "hintAfter" (default 2: the first wrong attempt
//     shows only errorText), "hints": [...] (one per wrong attempt from then
//     on, none with the "Suggerimenti" setting off), "successText", "fixLabel",
//     "nextNode", "leave": { "label", "nextNode" }
//   }
// type → picture: clock (hands), sun (position on its arc), moon (phase),
// zodiac (sign); any other type shows only the values.

import { useEffect, useRef, useState } from "react";
import { astroStep, hintFor } from "../../engine.js";
import { sfxTick, sfxLatch, sfxThud, sfxUnlock } from "../audio.js";
import { ClockFace, MoonPhase, SunArc, ZodiacSign } from "../MechanismFaces/MechanismFaces.jsx";
import { dayPeriod } from "../MechanismFaces/dayPeriod.js";
import "./AstroClock.css";

const ERROR_MS = 900;
const SUCCESS_MS = 2000;

function RingFace({ ring, positions }) {
  const values = ring.wheels.map((w, i) => w[positions[i]]);
  const label = `${ring.label}: ${values.join(":")}`;
  switch (ring.type) {
    case "clock": {
      // 06:45 and 18:45 have the same hands: say which part of the day it is
      const period = dayPeriod(Number(values[0]));
      return (
        <>
          <ClockFace
            hours={Number(values[0])}
            minutes={Number(values[1] ?? 0)}
            label={`${label} ${period}`}
          />
          <span className="astro-ring__period">{period}</span>
        </>
      );
    }
    case "sun":
      return <SunArc index={positions[0]} count={ring.wheels[0].length} label={label} />;
    case "moon":
      return <MoonPhase index={positions[0]} count={ring.wheels[0].length} label={label} />;
    case "zodiac":
      return <ZodiacSign name={values[0]} label={label} />;
    default:
      return null;
  }
}

export default function AstroClock({ clock, onSuccess, onLeave, showHints = true }) {
  const rings = clock.rings;
  // positions: ring id → index of the value shown on each of its wheels
  const [positions, setPositions] = useState(() =>
    Object.fromEntries(rings.map((r) => [r.id, r.wheels.map(() => 0)])),
  );
  const [fixed, setFixed] = useState([]); // ring ids, in the order they were fixed
  const [status, setStatus] = useState("idle"); // idle | error | success | leaving
  const [errors, setErrors] = useState(0);
  // Read synchronously (two quick clicks must not both fix a ring)
  const nowRef = useRef({ status: "idle", fixed: [] });
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const update = (patch) => {
    nowRef.current = { ...nowRef.current, ...patch };
    if ("status" in patch) setStatus(patch.status);
    if ("fixed" in patch) setFixed(patch.fixed);
  };

  const turn = (ringId, wheel, step) => {
    const { status: now, fixed: done } = nowRef.current;
    if (now !== "idle" || done.includes(ringId)) return;
    sfxTick();
    const ring = rings.find((r) => r.id === ringId);
    const n = ring.wheels[wheel].length;
    setPositions((p) => ({
      ...p,
      [ringId]: p[ringId].map((v, i) => (i === wheel ? (v + step + n) % n : v)),
    }));
  };

  const fix = (ring) => {
    const { status: now, fixed: done } = nowRef.current;
    if (now !== "idle" || done.includes(ring.id)) return;
    const values = ring.wheels.map((w, i) => w[positions[ring.id][i]]);
    const result = astroStep(clock, done.length, ring.id, values);
    if (result === "wrong") {
      update({ status: "error", fixed: [] });
      setErrors((e) => e + 1);
      sfxThud();
      navigator.vibrate?.([80, 60, 120]);
      timerRef.current = setTimeout(() => update({ status: "idle" }), ERROR_MS);
      return;
    }
    update({ fixed: [...done, ring.id] });
    if (result === "solved") {
      update({ status: "success" });
      sfxLatch();
      sfxUnlock();
      timerRef.current = setTimeout(onSuccess, SUCCESS_MS);
    } else {
      sfxLatch();
    }
  };

  const leave = () => {
    const { status: now } = nowRef.current;
    if (now === "success" || now === "leaving") return;
    clearTimeout(timerRef.current);
    update({ status: "leaving" });
    onLeave();
  };

  const hint = showHints ? hintFor(clock.hints, errors, clock.hintAfter) : null;
  const message =
    status === "success"
      ? (clock.successText ?? "Il meccanismo scatta.")
      : status === "error" || (errors > 0 && fixed.length === 0)
        ? (hint ?? clock.errorText ?? "Il meccanismo torna indietro con un tonfo.")
        : fixed.length > 0
          ? (clock.stepText ?? "Scatto. Il disco resta fermo.")
          : (clock.prompt ?? "Gira i dischi e fissali, uno alla volta.");

  return (
    <div className={`astro-clock astro-clock--${status}`}>
      <div className="astro-clock__rings">
        {rings.map((ring) => {
          const isFixed = fixed.includes(ring.id);
          return (
            <section
              key={ring.id}
              className={`astro-ring${isFixed ? " astro-ring--fixed" : ""}`}
              aria-label={ring.label}
            >
              <h3 className="astro-ring__label">{ring.label}</h3>
              <RingFace ring={ring} positions={positions[ring.id]} />
              <div className="astro-ring__wheels">
                {ring.wheels.map((w, i) => (
                  <div key={i} className="astro-ring__wheel">
                    <button
                      className="astro-ring__turn"
                      onClick={() => turn(ring.id, i, -1)}
                      disabled={isFixed}
                      aria-label={`${ring.label}: indietro`}
                    >
                      ‹
                    </button>
                    <span className="astro-ring__value">{w[positions[ring.id][i]]}</span>
                    <button
                      className="astro-ring__turn"
                      onClick={() => turn(ring.id, i, 1)}
                      disabled={isFixed}
                      aria-label={`${ring.label}: avanti`}
                    >
                      ›
                    </button>
                  </div>
                ))}
              </div>
              <button
                className="astro-ring__fix"
                onClick={() => fix(ring)}
                disabled={isFixed || status !== "idle"}
              >
                {isFixed ? "Fissato" : (clock.fixLabel ?? "Fissa")}
              </button>
            </section>
          );
        })}
      </div>

      <p className="astro-clock__message" aria-live="polite">{message}</p>

      {onLeave && status !== "success" && (
        <button className="astro-clock__leave" onClick={leave}>
          {clock.leave?.label ?? "Allontanati"}
        </button>
      )}
    </div>
  );
}
