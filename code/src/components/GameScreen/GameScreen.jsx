// GameScreen/GameScreen.jsx — Core game loop: text reveal, choices,
// inventory/flags (via engine.js), music per theme, autosave.

import { Fragment, useState, useEffect, useCallback, useMemo, useRef } from "react";
import CardFan from "../CardFan/CardFan.jsx";
import Dice from "../Dice/Dice.jsx";
import PinPad from "../PinPad/PinPad.jsx";
import DialLock from "../DialLock/DialLock.jsx";
import AstroClock from "../AstroClock/AstroClock.jsx";
import ChapterTitle from "../ChapterTitle/ChapterTitle.jsx";
import { NodeImageOverlay, NodeImageThumb } from "../NodeImage/NodeImage.jsx";
import SideMenu from "../SideMenu/SideMenu.jsx";
import InventoryModal from "../InventoryModal/InventoryModal.jsx";
import TownMap from "../TownMap/TownMap.jsx";
import SavesPanel from "../SavesPanel/SavesPanel.jsx";
import { sfxTextReveal, sfxTransition, sfxMenuOpen, sfxClue } from "../audio.js";
import { playMusic, stopMusic } from "../music.js";
import { saveGame } from "../../db.js";
import {
  EMPTY_STATE,
  applyEffects,
  enterNode,
  findDiceRule,
  nodeKind,
  notesOf,
  visibleCards,
  visibleTexts,
} from "../../engine.js";
import "./GameScreen.css";

const TEXT_DELAYS = [2200, 1500, 900]; // Lento, Normale, Veloce
const FADE_MS = 700; // fade-out duration before switching node
const CARD_SELECT_MS = 800; // pause after a card is picked
const IMAGE_PAUSE_MS = 1600; // time to read the paragraph before its picture

const freshStart = (story) => enterNode(story, story.start, EMPTY_STATE);

export default function GameScreen({
  story, // built story: { start, nodes: Map } (engine.buildStory)
  settings,
  onMenu,
  onThemeChange,
  initialNodeId, // undefined → new game
  initialState, // { inventory, flags } from the save
}) {
  const [nodeId, setNodeId] = useState(initialNodeId ?? story.start);
  const [game, setGame] = useState(() => initialState ?? freshStart(story));
  // Paragraphs of the current node, fixed on arrival: conditional texts are
  // chosen with the state you enter with, so a choice made on the node
  // (which may set a flag) can't make a paragraph appear or vanish mid-scene.
  const [nodeTexts, setNodeTexts] = useState(() =>
    visibleTexts(story.nodes.get(initialNodeId ?? story.start), initialState ?? freshStart(story)),
  );
  const [shownTexts, setShownTexts] = useState([]);
  const [textCursor, setTextCursor] = useState(0);
  const [showChoices, setShowChoices] = useState(false);
  const [cardLocked, setCardLocked] = useState(false);
  const [diceOutcome, setDiceOutcome] = useState(null); // { rule, state }
  const [menuOpen, setMenuOpen] = useState(false);
  const [savesOpen, setSavesOpen] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  // The node's pictures ("image"): how many have been seen and closed, and
  // which one is open over the scene (index, or null)
  const [imagesSeen, setImagesSeen] = useState(0);
  const [openImage, setOpenImage] = useState(null);
  const [key, setKey] = useState(0);
  // State on arrival in the current node (what the autosave and the manual
  // saves store): loading a save replays the scene from its beginning.
  const [entryState, setEntryState] = useState(() => initialState ?? freshStart(story));

  // Latest game state, readable from timers/callbacks without stale closures.
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  // Pending transition timers. They are cleared on unmount, so going back to
  // the main menu mid-transition does not trigger a late node switch/autosave.
  const timersRef = useRef(new Set());
  const later = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current.clear();
  }, []);

  const node = story.nodes.get(nodeId);
  const kind = node ? nodeKind(node) : "none";
  const delay = TEXT_DELAYS[settings.textSpeed ?? 1];

  // On small screens the texts + choices are taller than the screen, and the
  // game screen scrolls: follow the newest text / the choices down into view.
  const screenRef = useRef(null);
  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(() =>
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }),
    );
    return () => cancelAnimationFrame(raf);
  }, [shownTexts.length, showChoices, diceOutcome]);

  // Music lives as long as the game screen does
  useEffect(() => {
    return () => {
      stopMusic();
      clearTimers();
    };
  }, [clearTimers]);

  // Background + music follow the node's theme
  useEffect(() => {
    if (!node?.theme) return;
    onThemeChange(node.theme);
    playMusic(node.theme);
  }, [node?.theme, onThemeChange]);

  // Resets the per-node UI state (called together with every node switch)
  // Shows node `id` with `state` (its onEnter already applied): resets the
  // per-node UI, picks the visible texts, autosaves. Used by every node
  // switch, by the chapter restart and by loading a save.
  const showNode = useCallback(
    (id, state) => {
      setShownTexts([]);
      setTextCursor(0);
      setShowChoices(false);
      setCardLocked(false);
      setDiceOutcome(null);
      setFadeOut(false);
      setImagesSeen(0);
      setOpenImage(null);
      setGame(state);
      setEntryState(state);
      setNodeTexts(visibleTexts(story.nodes.get(id), state));
      setNodeId(id);
      saveGame("autosave", { nodeId: id, ...state }).catch(console.error);
    },
    [story],
  );

  // Moves to node `id`. `state` is the game state to carry over (defaults to
  // the current one); the target's onEnter effects are applied on arrival.
  const goTo = useCallback(
    (id, state) => {
      sfxTransition();
      setFadeOut(true);
      later(() => showNode(id, enterNode(story, id, state ?? gameRef.current)), FADE_MS);
    },
    [later, story, showNode],
  );

  // The node's pictures ("image": one object, or a list of them). Each comes
  // after its paragraph `after` (default: the last one, before the choices),
  // one at a time; from that moment until it is closed the texts wait.
  const images = useMemo(
    () =>
      [node?.image ?? []]
        .flat()
        .map((img) => ({ ...img, after: Math.min(img.after ?? nodeTexts.length, nodeTexts.length) }))
        .sort((a, b) => a.after - b.after),
    [node, nodeTexts.length],
  );
  const nextImage = images[imagesSeen];
  const imageDue = !!nextImage && openImage === null && shownTexts.length >= nextImage.after;
  const textsWait = imageDue || openImage !== null;

  // Load the pictures as soon as the scene starts, so they are ready in time
  useEffect(() => {
    images.forEach((img) => {
      if (img.src) new Image().src = img.src;
    });
  }, [images]);

  useEffect(() => {
    if (!imageDue) return;
    const t = setTimeout(() => setOpenImage(imagesSeen), IMAGE_PAUSE_MS);
    return () => clearTimeout(t);
  }, [imageDue, imagesSeen]);

  // Closing the newest picture counts it as seen; closing one reopened from
  // its thumbnail changes nothing else.
  const closeImage = useCallback(() => {
    if (openImage === imagesSeen) setImagesSeen(imagesSeen + 1);
    setOpenImage(null);
  }, [openImage, imagesSeen]);

  // Sequential text reveal
  useEffect(() => {
    if (!node || kind === "chapter") return; // ChapterTitle runs its own sequence
    if (textsWait) return; // the picture first
    if (textCursor >= nodeTexts.length) {
      // Optional legacy behaviour: pass-through node that advances by itself
      if (kind === "continue" && node.autoAdvance) {
        const t = setTimeout(() => goTo(node.nextNode), delay);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => {
        sfxTextReveal();
        setShowChoices(true);
      }, 500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(
      () => {
        setShownTexts((p) => [...p, nodeTexts[textCursor]]);
        setTextCursor((p) => p + 1);
      },
      textCursor === 0 ? 700 : delay,
    );
    return () => clearTimeout(t);
  }, [textCursor, node, nodeTexts, kind, delay, goTo, textsWait]);

  // ── Choices ────────────────────────────────────────────────
  const handleCardSelect = (card) => {
    if (cardLocked) return; // guards against a double tap/click
    setCardLocked(true);
    const next = applyEffects(gameRef.current, card);
    setGame(next);
    later(() => goTo(card.nextNode, next), CARD_SELECT_MS);
  };

  const handleDiceResult = (roll) => {
    const rule = findDiceRule(node, roll);
    if (!rule) return;
    const next = applyEffects(gameRef.current, rule);
    setGame(next);
    if (rule.text) {
      // Show the clue and let the player continue when ready
      sfxClue();
      setDiceOutcome({ rule, state: next });
    } else {
      goTo(rule.nextNode, next);
    }
  };

  const restart = () => {
    clearTimers();
    setMenuOpen(false);
    showNode(story.start, freshStart(story));
    setKey((k) => k + 1);
  };

  // A manual save: { slot, nodeId, inventory, flags, timestamp }
  const loadSave = (record) => {
    clearTimers();
    setSavesOpen(false);
    setMenuOpen(false);
    showNode(record.nodeId, { inventory: record.inventory ?? [], flags: record.flags ?? [] });
    setKey((k) => k + 1);
  };

  if (!node) return null;

  return (
    <div
      ref={screenRef}
      className={`game-screen${fadeOut ? " game-screen--fade" : ""}`}
    >
      {/* ── Hamburger button ──────────────────────────────── */}
      <button
        className="game-screen__menu-btn"
        onClick={() => {
          sfxMenuOpen();
          setMenuOpen((p) => !p);
        }}
        aria-label="Menu"
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={[
              "game-screen__menu-bar",
              menuOpen && i === 0 ? "game-screen__menu-bar--top-open" : "",
              menuOpen && i === 1 ? "game-screen__menu-bar--mid-open" : "",
              menuOpen && i === 2 ? "game-screen__menu-bar--bot-open" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        ))}
      </button>

      <SideMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onSaves={() => setSavesOpen(true)}
        onRestart={restart}
        onMainMenu={() => {
          setMenuOpen(false);
          onMenu();
        }}
      />

      {/* ── Inventory and map: buttons + modals ────────────── */}
      <InventoryModal inventory={game.inventory} notes={notesOf(story, game)} />
      {story.map && <TownMap story={story} state={game} nodeId={nodeId} />}

      {savesOpen && (
        <SavesPanel
          story={story}
          current={{ nodeId, ...entryState }}
          onLoad={loadSave}
          onClose={() => setSavesOpen(false)}
        />
      )}

      {/* ── Main content ──────────────────────────────────── */}
      <div key={key} className="game-screen__content">
        {/* Chapter opening: takes the place of texts and choices */}
        {kind === "chapter" && (
          <ChapterTitle
            key={nodeId}
            chapter={node.chapter}
            label={node.continueLabel}
            onNext={() => goTo(node.nextNode)}
            disabled={fadeOut}
          />
        )}

        {/* Text area */}
        {kind !== "chapter" && (
          <div className="game-screen__texts">
            {shownTexts.map((txt, i) => (
              <Fragment key={i}>
                <p
                  className={[
                    "game-screen__text",
                    i === 0
                      ? "game-screen__text--first"
                      : "game-screen__text--body",
                    i === shownTexts.length - 1
                      ? "game-screen__text--current"
                      : "game-screen__text--past",
                  ].join(" ")}
                >
                  {txt}
                </p>
                {/* once seen, the picture stays here as a thumbnail */}
                {images.map(
                  (img, k) =>
                    k < imagesSeen &&
                    img.after === i + 1 && (
                      <NodeImageThumb key={k} image={img} onOpen={() => setOpenImage(k)} />
                    ),
                )}
              </Fragment>
            ))}
          </div>
        )}

        {/* Choices */}
        {showChoices && kind !== "chapter" && (
          <div className="game-screen__choices">
            {kind === "end" && (
              <EndCard
                label={node.endLabel}
                onMenu={onMenu}
                next={node.nextChapter}
                // inventory and flags carry over to the next chapter
                onNext={node.nextChapter ? () => goTo(node.nextChapter.nextNode) : undefined}
                disabled={fadeOut}
              />
            )}

            {kind === "cards" && (
              <CardFan
                cards={visibleCards(node, game)}
                onSelect={handleCardSelect}
                locked={cardLocked}
              />
            )}

            {kind === "dice" && (
              <>
                <Dice onResult={handleDiceResult} />
                {diceOutcome && (
                  <>
                    <Clue text={diceOutcome.rule.text} />
                    <ContinueBtn
                      label={diceOutcome.rule.continueLabel ?? node.continueLabel}
                      disabled={fadeOut}
                      onClick={() => goTo(diceOutcome.rule.nextNode, diceOutcome.state)}
                    />
                  </>
                )}
              </>
            )}

            {kind === "pin" && (
              <PinPad
                pin={node.pin}
                onSuccess={() => goTo(node.pin.nextNode)}
                onLeave={node.pin.leave ? () => goTo(node.pin.leave.nextNode) : undefined}
              />
            )}

            {kind === "dial" && (
              <DialLock
                dial={node.dial}
                state={entryState}
                onSuccess={() => goTo(node.dial.nextNode)}
                onLeave={node.dial.leave ? () => goTo(node.dial.leave.nextNode) : undefined}
              />
            )}

            {kind === "astro" && (
              <AstroClock
                clock={node.astroClock}
                onSuccess={() => goTo(node.astroClock.nextNode)}
                onLeave={node.astroClock.leave ? () => goTo(node.astroClock.leave.nextNode) : undefined}
              />
            )}

            {kind === "continue" && !node.autoAdvance && (
              <ContinueBtn
                label={node.continueLabel}
                disabled={fadeOut}
                onClick={() => goTo(node.nextNode)}
              />
            )}
          </div>
        )}
      </div>

      {openImage !== null && images[openImage] && (
        // the content div beside it is keyed by a number too: keep the keys apart
        <NodeImageOverlay key={`image-${openImage}`} image={images[openImage]} onClose={closeImage} />
      )}

      {/* Node indicator */}
      <p className="game-screen__node-indicator">§{nodeId}</p>
    </div>
  );
}

// End of a chapter. If the story goes on there is only the way forward
// (the main menu is still in the side menu); the last chapter written so far
// leads back to the main menu.
function EndCard({ label, onMenu, next, onNext, disabled }) {
  return (
    <div className="end-card">
      <div className="end-card__divider" />
      <p className="end-card__label">{label ?? "Fine Capitolo"}</p>
      {onNext ? (
        <button className="end-card__btn end-card__btn--next" onClick={onNext} disabled={disabled}>
          {next.label ?? "Procedi"} ›
        </button>
      ) : (
        <button className="end-card__btn" onClick={onMenu} disabled={disabled}>
          Menu Principale
        </button>
      )}
    </div>
  );
}

function Clue({ text }) {
  return (
    <div className="game-clue">
      <p className="game-clue__label">Indizio</p>
      <p className="game-clue__text">{text}</p>
    </div>
  );
}

function ContinueBtn({ label, onClick, disabled }) {
  return (
    <div className="continue-btn">
      <button
        className="continue-btn__inner"
        onClick={onClick}
        disabled={disabled}
      >
        {label ?? "Continua"} ›
      </button>
    </div>
  );
}
