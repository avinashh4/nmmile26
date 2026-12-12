"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { councils } from "@/content/councils";
import { site } from "@/content/site";

const seenKey = (id: string) => `nmmile-popup-${id}`;

/**
 * Full-screen announcement shown once per visitor, a moment after the page loads.
 * Configure or remove it with site.popup in src/content/site.ts.
 */
export function AllocationsPopup() {
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const p = site.popup;
  // never over the page it links to, or over directors while they are marking
  const onTarget = !!p && (pathname.startsWith(p.href) || pathname.startsWith("/directors") || pathname.startsWith("/juris"));

  useEffect(() => {
    const dialog = ref.current;
    if (!p || !dialog || onTarget) return;
    try {
      if (localStorage.getItem(seenKey(p.id))) return;
    } catch {
      // storage blocked: still show it
    }
    const t = window.setTimeout(() => {
      if (dialog.open) return;
      dialog.showModal();
      // once seen, never again on this browser (until the id changes)
      try {
        localStorage.setItem(seenKey(p.id), "1");
      } catch {}
    }, 900);
    return () => window.clearTimeout(t);
  }, [p, onTarget]);

  if (!p) return null;

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="popup-title"
      onClick={(e) => {
        // click on the backdrop (outside the card) closes it
        if (e.target === e.currentTarget) close();
      }}
      className="popup m-auto w-[min(92vw,760px)] max-h-[92dvh] overflow-visible bg-transparent p-0 text-paper backdrop:bg-ink/75 backdrop:backdrop-blur-sm"
    >
      <div className="popup-card relative overflow-hidden rounded-[28px] bg-ink px-6 pt-14 pb-8 sm:px-12 sm:pt-16 sm:pb-12">
        {/* gold sunburst behind the headline */}
        <div className="popup-rays pointer-events-none absolute -top-1/2 left-1/2 aspect-square w-[160%] -translate-x-1/2" aria-hidden />

        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-paper/10 text-2xl leading-none text-paper transition-colors hover:bg-paper hover:text-ink"
        >
          ×
        </button>

        <div className="relative">
          <p className="popup-in inline-flex items-center gap-2 rounded-full bg-[#d9b56a] px-4 py-1.5 text-sm font-semibold text-ink" style={{ ["--d" as string]: "0.1s" }}>
            <span className="popup-ping size-2 rounded-full bg-ink" aria-hidden />
            {p.kicker}
          </p>

          <h2 id="popup-title" className="display mt-5 text-[clamp(3.6rem,15vw,8.5rem)] leading-[0.82] uppercase">
            <span className="popup-slam block" style={{ ["--d" as string]: "0.2s" }}>
              {p.title[0]}
            </span>
            <span className="popup-slam block text-[#d9b56a]" style={{ ["--d" as string]: "0.38s" }}>
              {p.title[1]}
            </span>
          </h2>

          <p className="popup-in mt-6 max-w-md text-lg text-paper/80" style={{ ["--d" as string]: "0.6s" }}>
            {p.body}
          </p>

          <ul className="mt-7 flex flex-wrap gap-2" aria-hidden>
            {councils.map((c, i) => (
              <li
                key={c.slug}
                className="popup-coin relative size-10 overflow-hidden rounded-full ring-2 ring-paper/15 sm:size-11"
                style={{ background: c.color, ["--d" as string]: `${0.7 + i * 0.05}s` }}
                title={c.abbr}
              >
                {c.logo ? (
                  <Image src={c.logo} alt="" fill sizes="44px" className="object-cover" />
                ) : (
                  <span className="grid size-full place-items-center text-[0.6rem] font-bold">{c.abbr.slice(0, 3)}</span>
                )}
              </li>
            ))}
          </ul>

          <div className="popup-in mt-9 flex flex-wrap items-center gap-3" style={{ ["--d" as string]: "1.1s" }}>
            <Link
              href={p.href}
              onClick={close}
              autoFocus
              className="group inline-flex h-14 items-center gap-2 rounded-full bg-[#d9b56a] px-7 text-lg font-semibold text-ink transition-colors hover:bg-paper"
            >
              {p.cta}
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <button type="button" onClick={close} className="h-14 rounded-full px-5 font-medium text-paper/70 transition-colors hover:text-paper">
              Maybe later
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
