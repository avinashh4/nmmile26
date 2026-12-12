"use client";

import { awards, criteria, MAX_MARK } from "@/content/marking";
import { FULL, inOrder, markCount, ranked, show, standings, valueFor, type State } from "@/lib/marks";

/** One council: who leads each award, then everyone in order with what each director gave. */
export function Ranking({ s, council }: { s: State; council: string }) {
  const list = standings(s, council);
  const directors = s.data!.people.filter((p) => p.role === "director" && p.council === council);
  const unfinished = list.some((x) => x.finishedBy < directors.length);

  if (!list.some((x) => x.given.some((m) => markCount(m) > 0))) return <p className="text-lg text-ink-2">No marks yet. The ranking appears as soon as marking starts.</p>;

  return (
    <div>
      {unfinished && (
        <p className="mb-6 rounded-xl border-2 border-gold bg-paper-2 p-4">
          <span className="font-semibold">Not final yet.</span> Marks are averaged between directors, so the ranking is only fair once every director has marked everyone.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {awards.map((a) => {
          const top = ranked(list, a.by).filter((r) => r.place <= 3);
          const tied = top.filter((r) => r.place === 1).length > 1;
          return (
            <div key={a.name} className="rounded-2xl border-2 hairline bg-white/50 p-4">
              <p className="leading-snug font-semibold">{a.name}</p>
              {tied && <p className="mt-1 font-semibold text-[#a3281b]">Tie for first, directors decide in Final awards</p>}
              <ol className="mt-3 space-y-2">
                {top.map((r) => (
                  <li key={r.x.rep.id} className="flex items-baseline gap-2.5">
                    <span className={`display text-xl ${r.place === 1 ? "text-laurel" : "text-ink-2"}`}>{r.place}</span>
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className={r.place === 1 ? "font-semibold" : ""}>{r.x.rep.name}</span>
                      <span className="block text-[0.95rem] text-ink-2">{r.x.rep.allocation}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{show(r.value)}</span>
                  </li>
                ))}
                {top.length === 0 && <li className="text-ink-2">Waiting for marks</li>}
              </ol>
              <p className="mt-3 text-sm text-ink-2">{a.by === "total" ? `All four criteria, out of ${FULL}` : `Out of ${MAX_MARK}`}</p>
            </div>
          );
        })}
      </div>

      <h2 className="display mt-10 text-4xl">Full ranking</h2>
      <p className="mt-2 text-ink-2">Tap a name to see each director&rsquo;s marks and notes.</p>
      <div className="mt-4 space-y-2">
        {inOrder(list).map(({ x, place }) => (
          <details key={x.rep.id} className="rounded-2xl border-2 hairline bg-white/50">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-3 sm:px-5 [&::-webkit-details-marker]:hidden">
              <span className="display w-8 shrink-0 text-2xl text-laurel">{place ?? ""}</span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block font-semibold">{x.rep.name}</span>
                <span className="block text-ink-2">{x.rep.allocation}</span>
              </span>
              <span className="hidden gap-5 text-right md:flex">
                {criteria.map((c) => (
                  <span key={c.key} className="w-20">
                    <span className="block text-sm text-ink-2">{c.label}</span>
                    <span className="font-semibold tabular-nums">{show(valueFor(x, c.key)) || "None"}</span>
                  </span>
                ))}
              </span>
              <span className="w-20 shrink-0 text-right">
                {x.total === null ? <span className="text-sm text-ink-2">Not fully marked</span> : <span className="display text-3xl">{show(x.total)}</span>}
              </span>
            </summary>
            <div className="border-t-2 hairline px-3 py-4 sm:px-5">
              {x.given.length === 0 && <p className="text-ink-2">No marks yet.</p>}
              <ul className="space-y-4">
                {x.given.map((m) => (
                  <li key={m.person}>
                    <p className="font-semibold">{m.by}</p>
                    <p className="mt-0.5 flex flex-wrap gap-x-4 text-ink-2">
                      {criteria.map((c) => (
                        <span key={c.key}>
                          {c.label} <span className="font-semibold text-ink tabular-nums">{m[c.key] ?? "none"}</span>
                        </span>
                      ))}
                    </p>
                    {m.note && <p className="mt-1.5 break-words whitespace-pre-wrap">{m.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
