"use client";

import { useState } from "react";
import { Container } from "@/components/ui";
import { awards, criteria } from "@/content/marking";
import { awardsCsv, download, finalCsv, finalFor, markCount, ranked, readLinks, resultsCsv, signOut, standings, winner, type State } from "@/lib/marks";
import { ConfirmedAwards } from "./final-awards";
import { SendLinks } from "./links";
import type { CouncilLook } from "./marks-app";
import { Ranking } from "./ranking";
import { Tabs } from "./tabs";

/** The secretariat: every council's progress and results, downloads, and directors' links. */
export function Organiser({ s, councils }: { s: State; councils: CouncilLook[] }) {
  const data = s.data!;
  // until every director has been sent a link, that is the job to do
  const [tab, setTab] = useState<"links" | "results">(() => {
    const links = readLinks(data.me.id);
    const waiting = data.people.some((p) => p.role === "director" && (links[p.id] ? !links[p.id].sent : !p.hasCode));
    return waiting ? "links" : "results";
  });
  const [pick, setPick] = useState<string | null>(null);
  const mine = councils.filter((c) => data.people.some((p) => p.council === c.slug));
  const council = mine.find((c) => c.slug === pick);
  const confirmed = mine.filter((c) => finalFor(s, c.slug)).length;

  return (
    <Container className="min-h-[70vh] pt-8 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-[clamp(2.8rem,8vw,5rem)]">
          Secretariat <span className="text-laurel">desk.</span>
        </h1>
        <button type="button" onClick={() => void signOut()} className="h-11 rounded-full border-2 border-ink/25 px-4 font-semibold hover:border-ink">
          Sign out
        </button>
      </div>
      {s.status === "offline" && (
        <p role="status" className="mt-4 rounded-xl border-2 border-gold bg-paper-2 p-3 font-semibold">
          No connection. Showing the last marks this device received.
        </p>
      )}
      <div className="mt-6">
        <Tabs
          value={tab}
          onChange={(t) => {
            setTab(t);
            setPick(null);
          }}
          items={[
            { key: "links", label: "Send links" },
            { key: "results", label: "Results" },
          ]}
        />
      </div>

      {tab === "links" ? (
        <SendLinks me={data.me.id} people={data.people} councils={mine} />
      ) : council ? (
        <div className="mt-8">
          <button type="button" onClick={() => setPick(null)} className="min-h-11 font-semibold underline decoration-laurel decoration-2 underline-offset-4">
            Back to all councils
          </button>
          <h2 className="display mt-2 mb-6 text-5xl" style={{ color: council.color }}>
            {council.abbr}
          </h2>
          {finalFor(s, council.slug) && (
            <div className="mb-8">
              <ConfirmedAwards s={s} council={council.slug} />
            </div>
          )}
          <Ranking s={s} council={council.slug} />
        </div>
      ) : (
        <>
          <p className="mt-8 text-lg" role="status">
            <span className="display text-4xl text-laurel">{confirmed}</span> of {mine.length} councils have confirmed their final awards
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => download("NMMILE26-final-awards.csv", finalCsv(s, mine))} className="h-12 rounded-full bg-laurel px-6 font-semibold text-paper hover:bg-laurel-2">
              Download final awards
            </button>
            <button type="button" onClick={() => download("NMMILE26-points-leaders.csv", awardsCsv(s, mine))} className="h-12 rounded-full border-2 border-ink px-6 font-semibold hover:bg-ink hover:text-paper">
              Download points leaders
            </button>
            <button type="button" onClick={() => download("NMMILE26-all-marks.csv", resultsCsv(s, mine))} className="h-12 rounded-full border-2 border-ink px-6 font-semibold hover:bg-ink hover:text-paper">
              Download all marks
            </button>
          </div>
          <p className="mt-3 max-w-2xl text-ink-2">They open in Excel or Google Sheets. The bars show how many representatives each director has finished. This page updates by itself every 20 seconds.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {mine.map((c) => (
              <CouncilCard
                key={c.slug}
                s={s}
                c={c}
                onOpen={() => {
                  setPick(c.slug);
                  window.scrollTo({ top: 0, behavior: "instant" });
                }}
              />
            ))}
          </div>
        </>
      )}
    </Container>
  );
}

function CouncilCard({ s, c, onOpen }: { s: State; c: CouncilLook; onOpen: () => void }) {
  const list = standings(s, c.slug);
  const directors = s.data!.people.filter((p) => p.council === c.slug);
  const final = !!finalFor(s, c.slug);
  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border-2 hairline bg-white/50">
      <h2 className="display px-5 py-3 text-3xl text-paper" style={{ background: c.color }}>
        {c.abbr}
      </h2>
      <div className="flex-1 space-y-2 px-5 pt-4">
        {directors.map((d) => {
          const done = list.filter((x) => x.given.some((m) => m.person === d.id && markCount(m) === criteria.length)).length;
          return (
            <div key={d.id}>
              <p className="flex justify-between gap-3">
                <span className="truncate">{d.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {done} of {list.length}
                </span>
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10">
                <div className="h-full bg-laurel" style={{ width: `${list.length ? (done / list.length) * 100 : 0}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className={`mt-4 border-t-2 hairline px-5 pt-4 font-semibold ${final ? "text-laurel" : "text-ink-2"}`}>{final ? "Final awards confirmed" : "Not confirmed, leading on points:"}</p>
      <dl className="space-y-2 px-5 pt-2 text-[0.95rem]">
        {awards.map((a) => {
          const first = ranked(list, a.by).filter((r) => r.place === 1);
          return (
            <div key={a.name}>
              <dt className="text-ink-2">{a.name}</dt>
              <dd className="font-semibold">{final ? winner(s, c.slug, a.by)?.name : first.length === 0 ? "No marks yet" : first.length > 1 ? `Tie between ${first.length}` : first[0].x.rep.name}</dd>
            </div>
          );
        })}
      </dl>
      <button type="button" onClick={onOpen} className="m-5 h-11 rounded-full border-2 border-ink/25 font-semibold hover:border-ink">
        Open {c.abbr} ranking
      </button>
    </section>
  );
}
