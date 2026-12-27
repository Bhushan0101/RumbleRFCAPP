"use client";

import * as React from "react";
import Image from "next/image";
import { useActionState } from "react";
import {
  addNewsPhotos,
  deleteNewsPhoto,
  moveNewsPhoto,
  type PhotoState,
} from "@/app/actions/news";

const initial: PhotoState = { ok: false, message: "" };

export function NewsPhotosEditor({
  postId,
  photos,
}: {
  postId: number;
  photos: { id: number; url: string; displayOrder: number }[];
}) {
  const [state, action, pending] = useActionState(addNewsPhotos, initial);
  const [previews, setPreviews] = React.useState<string[]>([]);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  // Reset the picker + previews after a successful upload.
  React.useEffect(() => {
    if (state.ok) {
      setPreviews([]);
      if (fileRef.current) fileRef.current.value = "";
    }
  }, [state.ok, state.message]);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setPreviews(files.map((f) => URL.createObjectURL(f)));
  }

  // Free blob URLs when they change or the component unmounts.
  React.useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const remaining = 10 - photos.length;

  return (
    <section className="bg-surface border border-border rounded-2xl p-6 space-y-5">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg text-white tracking-wider uppercase">
            Photos
          </h2>
          <p className="text-xs text-muted mt-1">
            The first photo is the cover. Max 10 photos per post, 5 MB each.
            JPG, PNG or WEBP.
          </p>
        </div>
        <span className="text-xs text-gold font-display tracking-wider whitespace-nowrap">
          {photos.length}/10
        </span>
      </header>

      {remaining > 0 && (
        <form ref={formRef} action={action} className="space-y-3">
          <input type="hidden" name="postId" value={postId} />
          <label className="block">
            <span className="text-xs text-gold tracking-wider uppercase mb-1.5 block">
              Add photos
            </span>
            <input
              ref={fileRef}
              name="photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={onFileChange}
              className="block w-full text-sm text-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-gold file:text-bg file:font-display file:text-xs file:tracking-wider file:uppercase hover:file:bg-gold-hi cursor-pointer"
            />
          </label>

          {previews.length > 0 && (
            <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
              {previews.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt=""
                  className="w-full aspect-square object-cover rounded-md border border-border"
                />
              ))}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={pending || previews.length === 0}
              className="bg-emerald text-white px-5 py-2.5 font-display font-bold text-xs tracking-wider rounded-full disabled:opacity-50"
            >
              {pending ? "Uploading…" : "Upload"}
            </button>
            {state.message && (
              <p className={`text-xs ${state.ok ? "text-emerald-300" : "text-red-400"}`}>
                {state.message}
              </p>
            )}
          </div>
        </form>
      )}

      {photos.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {photos.map((p, i) => (
            <figure
              key={p.id}
              className="group relative bg-bg border border-border rounded-lg overflow-hidden"
            >
              <Image
                src={p.url}
                alt=""
                width={400}
                height={400}
                className="w-full aspect-square object-cover"
              />
              {i === 0 && (
                <span className="absolute top-2 left-2 bg-gold text-bg text-[10px] font-display font-bold tracking-wider uppercase px-2 py-0.5 rounded-full">
                  Cover
                </span>
              )}
              <figcaption className="p-2 flex items-center justify-between gap-1 text-xs">
                <div className="flex gap-1">
                  <MoveButton id={p.id} dir="up" disabled={i === 0} />
                  <MoveButton id={p.id} dir="down" disabled={i === photos.length - 1} />
                </div>
                <DeleteButton id={p.id} />
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted italic">No photos yet.</p>
      )}
    </section>
  );
}

function MoveButton({
  id,
  dir,
  disabled,
}: {
  id: number;
  dir: "up" | "down";
  disabled?: boolean;
}) {
  return (
    <form action={moveNewsPhoto}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="dir" value={dir} />
      <button
        type="submit"
        disabled={disabled}
        aria-label={dir === "up" ? "Move earlier" : "Move later"}
        className="w-7 h-7 flex items-center justify-center rounded border border-border text-white hover:border-gold disabled:opacity-30 disabled:cursor-not-allowed"
      >
        {dir === "up" ? "↑" : "↓"}
      </button>
    </form>
  );
}

function DeleteButton({ id }: { id: number }) {
  return (
    <form action={deleteNewsPhoto}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        aria-label="Delete photo"
        className="w-7 h-7 flex items-center justify-center rounded border border-red-500/40 text-red-400 hover:bg-red-500/10"
      >
        ✕
      </button>
    </form>
  );
}
