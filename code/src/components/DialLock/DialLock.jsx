// DialLock/DialLock.jsx — A brass lock with a numbered dial, for "dial" nodes
// (the archive door in the sacristy, Chapter 2). The answer depends on the
// hour shown by the clock beside it, and the hour on the game state.
//
// story.json:
//   "dial": {
//     "min": 0, "max": 12,              numbers the dial can show
//     "hours": [                        first entry whose conditions hold wins
//       { "hour": 14, "answer": 11, "minFlags": { "count": 2, "of": [...] },
//         "label": "...", "hints": ["..."] },
//       { "hour": 12, "answer": 10 }    the last one has no conditions
//     ],
//     "prompt": "...",                  shown before the first attempt
//     "errorText": "...",               after a wrong attempt, until the hints start
//     "hintAfter": 2,                   the first hint comes at this wrong attempt
//     "hints": ["...", "..."],          then one per wrong attempt (the last repeats);
//                                       an hour's own "hints" take precedence.
//                                       With the "Suggerimenti" setting off: never
//     "tryLabel": "Gira la maniglia",
//     "successText": "...",
//     "nextNode": "...",
//     "leave": { "label": "...", "nextNode": "..." }   optional way out
//   }

import { useEffect, useRef, useState } from "react";
import { dialSetting, hintFor } from "../../engine.js";
import { sfxTick, sfxThud, sfxUnlock } from "../audio.js";
import { ClockFace } from "../MechanismFaces/MechanismFaces.jsx";
import "./DialLock.css";

const ERROR_MS = 700;
const SUCCESS_MS = 1500;

export default function DialLock({ dial, state, onSuccess, onLeave, showHints = true }) {
  // The hour is chosen once, with the state the player arrived with
  const [setting] = useState(() => dialSetting(dial, state));
  const min = dial.min ?? 0;
  const max = dial.max ?? 12;
  const [value, setValue] = useState(min);
  const [status, setStatus] = useState("idle"); // idle | error | success | leaving
  const [errors, setErrors] = useState(0);
  const statusRef = useRef("idle"); // read synchronously: blocks double clicks
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const setNow = (s) => {
    statusRef.current = s;
    setStatus(s);
  };

  const turn = (step) => {
    if (statusRef.current !== "idle") return;
    sfxTick();
    // the dial wraps around, like a real one
    setValue((v) => (v + step - min + (max - min + 1)) % (max - min + 1) + min);
  };

  const tryOpen = () => {
    if (statusRef.current !== "idle" || !setting) return;
    if (value === setting.answer) {
      setNow("success");
      sfxUnlock();
      timerRef.current = setTimeout(onSuccess, SUCCESS_MS);
      return;
    }
    setNow("error");
    setErrors((n) => n + 1);
    sfxThud();
    navigator.vibrate?.(160);
    timerRef.current = setTimeout(() => setNow("idle"), ERROR_MS);
  };

  const leave = () => {
    if (statusRef.current === "success" || statusRef.current === "leaving") return;
    clearTimeout(timerRef.current);
    setNow("leaving");
    onLeave();
  };

  if (!setting) return null; // the validator makes sure this never happens

  const hint = showHints ? hintFor(setting.hints ?? dial.hints, errors, dial.hintAfter) : null;
  const message =
    status === "success"
      ? (dial.successText ?? "Il chiavistello scatta.")
      : errors === 0
        ? (dial.prompt ?? "Imposta il numero e gira la maniglia.")
        : (hint ?? dial.errorText ?? "Non si apre.");
  const hourLabel = setting.label ?? `Il pendolo segna le ${setting.hour}.`;

  return (
    <div className={`dial-lock dial-lock--${status}`}>
      <figure className="dial-lock__pendulum">
        <ClockFace hours={setting.hour} size={84} label={hourLabel} />
        <figcaption className="dial-lock__hour">{hourLabel}</figcaption>
      </figure>

      <div className="dial-lock__plate">
        <button className="dial-lock__turn" onClick={() => turn(-1)} aria-label="Gira indietro">
          ‹
        </button>
        <output className="dial-lock__window" aria-live="polite" aria-label={`Quadrante: ${value}`}>
          {value}
        </output>
        <button className="dial-lock__turn" onClick={() => turn(1)} aria-label="Gira avanti">
          ›
        </button>
      </div>

      <button className="dial-lock__try" onClick={tryOpen} disabled={status !== "idle"}>
        {dial.tryLabel ?? "Gira la maniglia"}
      </button>

      <p className="dial-lock__message" aria-live="polite">{message}</p>

      {onLeave && status !== "success" && (
        <button className="dial-lock__leave" onClick={leave}>
          {dial.leave?.label ?? "Lascia stare"}
        </button>
      )}
    </div>
  );
}
