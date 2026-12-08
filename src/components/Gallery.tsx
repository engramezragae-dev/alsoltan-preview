"use client";

import { useCallback, useEffect, useState } from "react";
import Icon from "./Icon";

type Image = { id: string; url: string; alt: string };

export default function Gallery({ images, demoLabel }: { images: Image[]; demoLabel?: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  const move = useCallback(
    (delta: number) => {
      setIndex((current) => (current + delta + images.length) % images.length);
    },
    [images.length]
  );

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, move]);

  if (!images.length) return null;
  const current = images[index];

  return (
    <div className="gallery">
      <button type="button" className="gallery-main" onClick={() => setOpen(true)} aria-label="Open full screen">
        <img src={current.url} alt={current.alt} width={1200} height={750} />
        {demoLabel ? (
          <span className="badge badge-demo" style={{ position: "absolute", insetBlockStart: 10, insetInlineStart: 10 }}>
            {demoLabel}
          </span>
        ) : null}
      </button>

      {images.length > 1 ? (
        <div className="gallery-thumbs" role="tablist" aria-label="Property photos">
          {images.map((image, i) => (
            <button
              key={image.id}
              type="button"
              role="tab"
              aria-current={i === index}
              aria-selected={i === index}
              onClick={() => setIndex(i)}
            >
              <img src={image.url} alt={image.alt} width={96} height={68} loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}

      {open ? (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer">
          <div className="lightbox-bar">
            <span className="num small">
              {index + 1} / {images.length}
            </span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close">
              <Icon name="close" size={18} />
            </button>
          </div>
          <img src={current.url} alt={current.alt} />
          <div className="lightbox-bar" style={{ justifyContent: "center", gap: 16 }}>
            <button type="button" onClick={() => move(-1)} aria-label="Previous photo">
              <Icon name="chevron-start" size={18} />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Next photo">
              <Icon name="chevron-end" size={18} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
