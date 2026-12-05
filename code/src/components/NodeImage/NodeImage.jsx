// NodeImage/NodeImage.jsx — A picture belonging to a scene ("image" on the
// node): it appears over the scene, fading in, after one of the paragraphs;
// a tap, a click or Esc closes it, and a thumbnail stays among the texts to
// open it again. While it is open the texts wait (GameScreen).
//
//   "image": { "src": "./assets/img/<titolo>_capitolo_<N>_nodo_<id>.png",
//              "alt": "what it shows", "after": 5 }

import { useEffect, useRef } from "react";
import "./NodeImage.css";

/** The picture over the scene. */
export function NodeImageOverlay({ image, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="node-image" role="dialog" aria-modal="true" aria-label={image.alt ?? "Immagine"} onClick={onClose}>
      <img className="node-image__img" src={image.src} alt={image.alt ?? ""} />
      <button
        ref={closeRef}
        className="node-image__close"
        onClick={(e) => {
          e.stopPropagation(); // the veil would close it a second time
          onClose();
        }}
      >
        Tocca per chiudere
      </button>
    </div>
  );
}

/** The thumbnail left among the texts once the picture is closed. */
export function NodeImageThumb({ image, onOpen }) {
  return (
    <button className="node-image-thumb" onClick={onOpen} aria-label={`Rivedi: ${image.alt ?? "immagine"}`}>
      <img src={image.src} alt="" />
    </button>
  );
}
