"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import roster from "@/content/roster.json";

export type FindCouncil = { slug: string; abbr: string; name?: string; color: string; logo?: string; guideUrl?: string };
type Entry = { name: string; seat: string; staff: boolean; council: FindCouncil; directors: string[]; words: string[]; text: string };

const LIMIT = 8;
const plain = (t: string) =>
  t
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Type a name, get the council and seat. The list comes from src/content/roster.json. */
export function FindMe({ councils }: { councils: FindCouncil[] }) {
  const [typed, setTyped] = useState("");
  const q = plain(useDeferredValue(typed));

  const people = useMemo(
    () =>
      councils.flatMap((council): Entry[] => {
        const r = roster[council.slug as keyof typeof roster];
        if (!r) return [];
        const entry = (name: string, seat: string, staff: boolean): Entry => ({
          name,
          seat,
          staff,
          council,
          directors: r.directors,
          words: plain(name).split(" "),
          text: plain(`${name} ${seat} ${council.abbr}`),
        });
        return [
          ...r.reps.map(([name, seat]) => entry(name, seat, false)),
          ...r.directors.map((name) => entry(name, "Director", true)),
          entry(r.security, "Security", true),
          entry(r.runner, "Runner", true),
        ];
      }),
    [councils],
  );

  const found = useMemo(() => {
    if (q.length < 2) return [];
    const parts = q.split(" ");
    // people whose name starts with what was typed come before matches elsewhere, such as the company
    const score = (p: Entry) => {
      if (p.words.join(" ").startsWith(q)) return 0;
      if (parts.every((x) => p.words.some((w) => w.startsWith(x)))) return 1;
      return parts.every((x) => p.text.includes(x)) ? 2 : 3;
    };
    return people
      .map((p) => ({ p, s: score(p) }))
      .filter((x) => x.s < 3)
      .sort((a, b) => a.s - b.s || a.p.name.localeCompare(b.p.name))
      .map((x) => x.p);
  }, [people, q]);

  return (
    <div>
      <label htmlFor="find-me" className="display text-3xl sm:text-4xl">
        Find your seat
      </label>
      <input
        id="find-me"
        type="search"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        placeholder="Type your name"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        className="mt-3 block h-16 w-full max-w-2xl rounded-2xl border-2 border-ink/25 bg-white/60 px-5 text-xl placeholder:text-ink-2/70 focus:border-laurel focus:outline-none"
      />
      <p role="status" className="mt-3 text-ink-2">
        {q.length < 2
          ? "Your council, your allocation and your study guide, without opening a PDF."
          : found.length === 0
            ? "No match. Try just your first name or your surname."
            : found.length > LIMIT
              ? `${found.length} matches. Keep typing to narrow it down.`
              : `${found.length} ${found.length === 1 ? "match" : "matches"}`}
      </p>

      {found.length > 0 && (
        <ul className="mt-4 grid max-w-5xl gap-3 md:grid-cols-2">
          {found.slice(0, LIMIT).map((p) => (
            <li key={`${p.council.slug}-${p.name}-${p.seat}`} className="overflow-hidden rounded-2xl border-2 hairline bg-white/50">
              <div className="flex items-center gap-3 px-4 py-3 text-paper" style={{ background: p.council.color }}>
                {p.council.logo && (
                  <span className="relative size-11 shrink-0 overflow-hidden rounded-full ring-2 ring-paper/90">
                    <Image src={p.council.logo} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="display block text-3xl">{p.council.abbr}</span>
                </span>
              </div>
              <div className="px-4 py-4">
                <p className="text-lg leading-snug font-semibold">{p.name}</p>
                <p className="display mt-2 text-3xl leading-none">{p.seat}</p>
                {!p.staff && <p className="mt-3 text-ink-2">Directors: {p.directors.join(" and ")}</p>}
                <p className="mt-3 flex flex-wrap gap-x-5">
                  <Link href={`/councils/${p.council.slug}`} className="inline-flex min-h-11 items-center font-semibold underline decoration-laurel decoration-2 underline-offset-4">
                    {p.council.abbr} page
                  </Link>
                  {p.council.guideUrl && (
                    <a href={p.council.guideUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold underline decoration-laurel decoration-2 underline-offset-4">
                      Study guide
                    </a>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
