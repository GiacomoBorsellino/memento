// Intro/Intro.jsx — Opening sequence shown when the app starts:
//   1. the Dedalo's Games labyrinth and name;
//   2. the arcana, stacked, fanning open like a hand of tarot cards,
//      with "Presenta" appearing beneath them;
//   3. the black veil lifts on the title screen (App shows TitleScreen).
// A click, a tap or any key skips it. Silent on purpose: browsers keep audio
// locked until the first interaction, and the music belongs to the game.
// With "reduce motion" the same steps only fade (see Intro.css).

import { useCallback, useEffect, useRef, useState } from "react";
import "./Intro.css";

const BASE = import.meta.env.BASE_URL;
const LOGO_MS = 3400; // logo + name, fade in and out
const CARDS_MS = 4000; // cards fan out, hold, fade into the title screen

// In order of their number: II, III, V, VI, VII
const CARDS = [
  { file: "card_occhio.png", name: "L'Occhio" },
  { file: "card_giullare.png", name: "Il Giullare" },
  { file: "card_libraio.png", name: "Il Libraio" },
  { file: "card_inventore.png", name: "L'Inventore" },
  { file: "card_caput_mundi.png", name: "Caput Mundi" },
];

export default function Intro({ onDone }) {
  const [phase, setPhase] = useState("logo"); // logo | cards
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    // Start loading the cards while the logo is on screen
    CARDS.forEach((c) => {
      new Image().src = `${BASE}assets/cards/${c.file}`;
    });
    const t1 = setTimeout(() => setPhase("cards"), LOGO_MS);
    const t2 = setTimeout(finish, LOGO_MS + CARDS_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [finish]);

  // Any key skips
  useEffect(() => {
    const onKey = () => finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  return (
    <div className={`intro intro--${phase}`} onClick={finish}>
      {phase === "logo" && (
        <div className="intro__logo">
          <img className="intro__maze" src={`${BASE}assets/logo.png`} alt="" />
          <p className="intro__studio">Dedalo&apos;s Games</p>
        </div>
      )}

      {phase === "cards" && (
        <div className="intro__stage">
          <div className="intro__fan" aria-hidden="true">
            {CARDS.map((c, i) => (
              <img
                key={c.file}
                className="intro__card"
                src={`${BASE}assets/cards/${c.file}`}
                alt=""
                style={{ "--i": i - (CARDS.length - 1) / 2 }}
              />
            ))}
          </div>
          <p className="intro__presents">Presenta</p>
        </div>
      )}

      <button
        className="intro__skip"
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
      >
        Salta ›
      </button>
    </div>
  );
}
