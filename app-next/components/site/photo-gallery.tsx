"use client";

import * as React from "react";

export type GalleryPhoto = {
  id: number;
  url: string;
  caption?: string | null;
};

export function PhotoGallery({
  photos,
  alt,
  gridClassName = "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3",
}: {
  photos: GalleryPhoto[];
  /** Fallback alt text / lightbox title when a photo has no caption. */
  alt: string;
  gridClassName?: string;
}) {
  const [openIdx, setOpenIdx] = React.useState<number | null>(null);
  const count = photos.length;
  const current = openIdx != null ? photos[openIdx] : null;

  const close = React.useCallback(() => setOpenIdx(null), []);
  const prev = React.useCallback(
    () => setOpenIdx((i) => (i == null ? i : (i - 1 + count) % count)),
    [count],
  );
  const next = React.useCallback(
    () => setOpenIdx((i) => (i == null ? i : (i + 1) % count)),
    [count],
  );

  React.useEffect(() => {
    if (openIdx == null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    }
    window.addEventListener("keydown", onKey);
    // Lock page scroll while the lightbox is open.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [openIdx, close, prev, next]);

  return (
    <>
      <div className={gridClassName}>
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setOpenIdx(i)}
            className="group relative aspect-square rounded-lg overflow-hidden border border-border bg-black/40 focus:outline-none focus:ring-2 focus:ring-gold"
            aria-label={p.caption || `Open photo ${i + 1} of ${count}`}
          >
            <img
              src={p.url}
              alt={p.caption || alt}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
              loading="lazy"
            />
            {p.caption && (
              <span className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[11px] px-2 py-1 line-clamp-2 text-left">
                {p.caption}
              </span>
            )}
          </button>
        ))}
      </div>

      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.caption || alt}
          onClick={close}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white text-2xl leading-none flex items-center justify-center"
          >
            ×
          </button>

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); prev(); }}
                aria-label="Previous photo"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white text-2xl flex items-center justify-center"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); next(); }}
                aria-label="Next photo"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white text-2xl flex items-center justify-center"
              >
                ›
              </button>
            </>
          )}

          <figure
            onClick={(e) => e.stopPropagation()}
            className="max-w-6xl max-h-full flex flex-col items-center gap-3"
          >
            <img
              src={current.url}
              alt={current.caption || alt}
              className="max-w-full max-h-[85vh] object-contain rounded"
            />
            <figcaption className="text-xs text-white/80 text-center">
              {current.caption && <span className="block">{current.caption}</span>}
              {count > 1 && (
                <span className="text-white/50">
                  {(openIdx ?? 0) + 1} / {count}
                </span>
              )}
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
