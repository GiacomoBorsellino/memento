// ChapterTitle/ChapterTitle.jsx — Opening of a chapter (a node with
// "chapter": { number, title, cardPath }): one under the other, in time,
//   1. "Capitolo N"
//   2. the subtitle, in quotes
//   3. the chapter's card, fading in
// then the button that leads to the chapter's first scene (node.nextNode).
// The timing lives in ChapterTitle.css.

import "./ChapterTitle.css";

export default function ChapterTitle({ chapter, label, onNext, disabled }) {
  return (
    <div className="chapter-title">
      <h1 className="chapter-title__number">Capitolo {chapter.number}</h1>
      {chapter.title && <p className="chapter-title__subtitle">“{chapter.title}”</p>}
      {chapter.cardPath && <img className="chapter-title__card" src={chapter.cardPath} alt="" />}
      <button className="chapter-title__btn" onClick={onNext} disabled={disabled}>
        {label ?? "Inizia"} ›
      </button>
    </div>
  );
}
