"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { optimizeImageUrl } from "@/lib/images";

export default function PhotoLightbox({ images, index, title, onMove, onClose }) {
  const closeRef = useRef(null);
  const start = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; previous?.focus?.(); };
  }, []);
  useEffect(() => {
    function keydown(event) {
      if (event.key === "Escape") {
        event.preventDefault(); event.stopImmediatePropagation(); onClose();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault(); onMove(event.key === "ArrowLeft" ? -1 : 1);
      }
    }
    window.addEventListener("keydown", keydown, true);
    return () => window.removeEventListener("keydown", keydown, true);
  }, [onClose, onMove]);
  return createPortal(
    <div className="photo-lightbox" role="dialog" aria-label="Fotografías del anuncio" aria-modal="true" onTouchStart={(event) => { start.current = event.touches[0].clientX; }} onTouchEnd={(event) => { const delta = event.changedTouches[0].clientX - start.current; if (Math.abs(delta) > 45) onMove(delta < 0 ? 1 : -1); }}>
      <button ref={closeRef} type="button" className="photo-lightbox-close" onClick={onClose} aria-label="Cerrar fotografía">×</button>
      <img src={optimizeImageUrl(images[index]?.url, 1600)} alt={title} />
      {images.length > 1 && <><button className="photo-lightbox-prev" type="button" onClick={() => onMove(-1)} aria-label="Foto anterior">‹</button><button className="photo-lightbox-next" type="button" onClick={() => onMove(1)} aria-label="Foto siguiente">›</button></>}
      <span className="photo-lightbox-count" aria-live="polite">{index + 1} / {images.length}</span>
    </div>, document.body
  );
}
