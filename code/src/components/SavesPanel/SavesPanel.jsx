// SavesPanel/SavesPanel.jsx — Manual save slots ("slot-1"…"slot-3").
//
// The slots are ordinary records in the IndexedDB store "saves", next to
// "autosave": same shape { slot, nodeId, inventory, flags, timestamp }, so no
// schema change was needed for them (see db.js).
//
// In game (`current` given): save into a slot (overwriting asks a second
// click), load, delete. From the title screen (`current` null): load only.
// A save whose node no longer exists in the story can't be loaded.

import { useCallback, useEffect, useState } from "react";
import { listSaves, saveGame, deleteSave } from "../../db.js";
import { sfxClick } from "../audio.js";
import "./SavesPanel.css";

const SLOTS = ["slot-1", "slot-2", "slot-3"];

const formatDate = (ts) =>
  new Date(ts).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" });

export default function SavesPanel({ story, current, onLoad, onClose }) {
  const [saves, setSaves] = useState(null); // slot -> record
  const [confirm, setConfirm] = useState(null); // slot waiting for "overwrite?"
  const [error, setError] = useState(null);

  const refresh = useCallback(() => {
    listSaves()
      .then((all) => setSaves(Object.fromEntries(all.map((r) => [r.slot, r]))))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(refresh, [refresh]);

  // Escape closes the panel
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = async (slot) => {
    if (saves?.[slot] && confirm !== slot) {
      setConfirm(slot);
      return;
    }
    sfxClick();
    setConfirm(null);
    await saveGame(slot, current).catch((e) => setError(e.message));
    refresh();
  };

  const remove = async (slot) => {
    sfxClick();
    await deleteSave(slot).catch((e) => setError(e.message));
    refresh();
  };

  return (
    <div
      className="saves-panel"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="saves-panel__box" role="dialog" aria-label="Salvataggi">
        <h2 className="saves-panel__title">Salvataggi</h2>

        {saves === null && !error && <p className="saves-panel__empty">Caricamento…</p>}
        {error && <p className="saves-panel__error">Errore: {error}</p>}

        {saves && (
          <ul className="saves-panel__list">
            {SLOTS.map((slot, i) => {
              const r = saves[slot];
              const node = r && story?.nodes.get(r.nodeId);
              return (
                <li key={slot} className="saves-panel__slot">
                  <div className="saves-panel__info">
                    <span className="saves-panel__name">Slot {i + 1}</span>
                    {r ? (
                      <>
                        <span className="saves-panel__scene">
                          {node ? (node.title ?? r.nodeId) : "Scena non più presente"}
                        </span>
                        <span className="saves-panel__date">{formatDate(r.timestamp)}</span>
                      </>
                    ) : (
                      <span className="saves-panel__scene saves-panel__scene--empty">Vuoto</span>
                    )}
                  </div>
                  <div className="saves-panel__actions">
                    {current && (
                      <button className="saves-panel__btn saves-panel__btn--primary" onClick={() => save(slot)}>
                        {confirm === slot ? "Conferma" : r ? "Sovrascrivi" : "Salva qui"}
                      </button>
                    )}
                    {r && (
                      <button
                        className="saves-panel__btn"
                        disabled={!node}
                        onClick={() => {
                          sfxClick();
                          onLoad(r);
                        }}
                      >
                        Carica
                      </button>
                    )}
                    {r && (
                      <button
                        className="saves-panel__btn saves-panel__btn--ghost"
                        onClick={() => remove(slot)}
                        aria-label={`Elimina slot ${i + 1}`}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <button
          className="saves-panel__close"
          onClick={() => {
            sfxClick();
            onClose();
          }}
        >
          Chiudi
        </button>
      </div>
    </div>
  );
}
