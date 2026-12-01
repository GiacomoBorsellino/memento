// InventoryModal/InventoryModal.jsx
// Floating bag button → full-screen modal with two tabs:
//   • Inventario: CSS scroll-snap carousel; each slide shows the item image
//     (or an emoji `icon` placeholder), name ×quantity, description;
//   • Appunti: the notes taken so far (engine.notesOf), newest first, so
//     a clue read three scenes ago (a riddle, an inscription) can be read again.
// Notes taken since the modal was last opened are "new": the button shows a
// dot, the modal opens on the notes tab and marks them.

import { useState, useRef, useEffect } from "react";
import { sfxPageTurn } from "../audio.js";
import "./InventoryModal.css";

export default function InventoryModal({ inventory = [], notes = [] }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("inventory"); // inventory | notes
  const [activeSlide, setActiveSlide] = useState(0);
  const carouselRef = useRef();
  // Notes already shown (ids). The ones present when the game screen mounts
  // (a loaded save) count as already read.
  const [seen, setSeen] = useState(() => new Set(notes.map((n) => n.id)));
  // The ones to mark as new in the modal currently open
  const [fresh, setFresh] = useState(() => new Set());

  const unseen = notes.filter((n) => !seen.has(n.id));

  // The carousel is mounted fresh on every open, so it already starts
  // scrolled to the first slide: only the dot state needs resetting.
  const openModal = () => {
    setActiveSlide(0);
    if (unseen.length) {
      setTab("notes");
      sfxPageTurn();
    }
    setFresh(new Set(unseen.map((n) => n.id)));
    setSeen(new Set([...seen, ...unseen.map((n) => n.id)]));
    setOpen(true);
  };

  const switchTab = (t) => {
    if (t === tab) return;
    setActiveSlide(0);
    setTab(t);
  };

  // The slide centred in the carousel is the one whose centre is closest to
  // the carousel's centre. Measured on the real slides, not computed from
  // scrollLeft: that would depend on the side padding, i.e. on the layout.
  const slideCentres = () => {
    const el = carouselRef.current;
    return [...el.children].map((s) => s.offsetLeft + s.offsetWidth / 2 - el.clientWidth / 2);
  };

  // Sync active dot with scroll position
  const handleScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const centres = slideCentres();
    let best = 0;
    centres.forEach((c, i) => {
      if (Math.abs(c - el.scrollLeft) < Math.abs(centres[best] - el.scrollLeft)) best = i;
    });
    setActiveSlide(best);
  };

  // Scroll to a specific slide when dot is clicked
  const scrollTo = (idx) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollTo({ left: slideCentres()[idx], behavior: "smooth" });
    setActiveSlide(idx);
  };

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const tabs = [
    { id: "inventory", label: "Inventario", count: inventory.length },
    { id: "notes", label: "Appunti", count: notes.length },
  ];

  return (
    <>
      {/* ── Floating trigger button ───────────────────────── */}
      <button
        className="inventory-btn"
        onClick={openModal}
        aria-label={unseen.length ? "Inventario e appunti: nuovi appunti" : "Inventario e appunti"}
        title="Inventario e appunti"
      >
        🎒
        {inventory.length > 0 && (
          <span className="inventory-btn__badge">{inventory.length}</span>
        )}
        {unseen.length > 0 && <span className="inventory-btn__news" aria-hidden="true" />}
      </button>

      {/* ── Modal ─────────────────────────────────────────── */}
      {open && (
        <div
          className="inventory-modal__overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          {/* Header: the two tabs + close */}
          <div className="inventory-modal__header">
            <div className="inventory-modal__tabs" role="tablist" aria-label="Inventario e appunti">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  id={`im-tab-${t.id}`}
                  role="tab"
                  aria-selected={tab === t.id}
                  aria-controls={`im-panel-${t.id}`}
                  className={`inventory-modal__tab${tab === t.id ? " inventory-modal__tab--active" : ""}`}
                  onClick={() => switchTab(t.id)}
                >
                  {t.label}
                  {t.count > 0 && <span className="inventory-modal__tab-count">{t.count}</span>}
                </button>
              ))}
            </div>
            <button
              className="inventory-modal__close"
              onClick={() => setOpen(false)}
              aria-label="Chiudi"
            >
              ✕
            </button>
          </div>

          <div className="inventory-modal__divider" />

          {tab === "inventory" ? (
            <div
              id="im-panel-inventory"
              role="tabpanel"
              aria-labelledby="im-tab-inventory"
              className="inventory-modal__panel"
            >
              {inventory.length === 0 ? (
                <p className="inventory-modal__empty">Il tuo inventario è vuoto.</p>
              ) : (
                <>
                  {/* Carousel */}
                  <div
                    className="inventory-modal__carousel"
                    ref={carouselRef}
                    onScroll={handleScroll}
                  >
                    {inventory.map((item) => (
                      <div key={item.id} className="inventory-modal__slide">
                        {item.imagePath ? (
                          <img
                            src={item.imagePath}
                            alt={item.name}
                            className="inventory-modal__item-img"
                          />
                        ) : (
                          <div className="inventory-modal__item-icon" aria-hidden="true">
                            {item.icon ?? item.name?.[0] ?? "?"}
                          </div>
                        )}
                        <div className="inventory-modal__item-info">
                          <p className="inventory-modal__item-name">
                            {item.name}
                            {item.quantity > 1 && (
                              <span className="inventory-modal__item-qty"> ×{item.quantity}</span>
                            )}
                          </p>
                          <p className="inventory-modal__item-desc">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Dot navigation */}
                  {inventory.length > 1 && (
                    <div className="inventory-modal__dots">
                      {inventory.map((_, i) => (
                        <button
                          key={i}
                          className={`inventory-modal__dot${i === activeSlide ? " inventory-modal__dot--active" : ""}`}
                          onClick={() => scrollTo(i)}
                          aria-label={`Oggetto ${i + 1}`}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div
              id="im-panel-notes"
              role="tabpanel"
              aria-labelledby="im-tab-notes"
              className="inventory-modal__panel inventory-modal__panel--notes"
            >
              {notes.length === 0 ? (
                <p className="inventory-modal__empty">Non hai ancora preso appunti.</p>
              ) : (
                <ol className="notes-list">
                  {/* newest first: the clue you just found is on top */}
                  {[...notes].reverse().map((n) => (
                    <li
                      key={n.id}
                      className={`notes-list__item${fresh.has(n.id) ? " notes-list__item--new" : ""}`}
                    >
                      <h3 className="notes-list__title">
                        {n.title}
                        {fresh.has(n.id) && <span className="notes-list__new">nuovo</span>}
                      </h3>
                      {n.source && <p className="notes-list__source">{n.source}</p>}
                      {/* a note may have several paragraphs: "text" is a string or a list */}
                      {[].concat(n.text).map((p, i) => (
                        <p key={i} className="notes-list__text">{p}</p>
                      ))}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
