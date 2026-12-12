"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { site } from "@/content/site";

/**
 * Dark bar across the top of every page with gold text scrolling past, linking to one place.
 * Turn it off by setting site.announcement to null in src/content/site.ts.
 * It hides itself on the page it points to. Hovering pauses the scroll (see .ticker-track in globals.css).
 */
export function AnnouncementBar() {
  const pathname = usePathname();
  const a = site.announcement;
  if (!a || pathname.startsWith(a.href) || pathname.endsWith(a.href) || pathname.startsWith("/directors") || pathname.startsWith("/juris")) return null;

  // one run of phrases, repeated so it is wider than any screen; drawn twice so the loop is seamless
  const run = Array.from({ length: 4 }, () => a.messages).flat();
  const group = (key: string) => (
    <span key={key} className="flex shrink-0 items-center" aria-hidden>
      {run.map((t, i) => (
        <Fragment key={i}>
          <span className="px-4">{t}</span>
          <span className="text-paper">✦</span>
        </Fragment>
      ))}
    </span>
  );

  return (
    <Link
      href={a.href}
      className="group relative z-[55] flex h-11 items-center overflow-hidden bg-ink focus-visible:outline-offset-[-4px] sm:h-12"
    >
      <span className="sr-only">
        {a.messages[0]}. {a.cta}
      </span>
      <span className="relative min-w-0 flex-1 overflow-hidden">
        <span className="ticker-track display flex w-max text-[1.15rem] tracking-wide text-[#d9b56a] uppercase sm:text-[1.35rem]">
          {group("a")}
          {group("b")}
        </span>
        {/* soft fade where the text runs under the button */}
        <span className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-ink to-transparent" aria-hidden />
      </span>
      <span className="mr-2.5 ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#d9b56a] px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap text-ink transition-colors group-hover:bg-paper sm:mr-4 sm:px-4" aria-hidden>
        {a.cta}
        <span className="transition-transform group-hover:translate-x-0.5">→</span>
      </span>
    </Link>
  );
}
