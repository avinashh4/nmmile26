"use client";

import { useState } from "react";
import { Container } from "@/components/ui";
import { awards, criteria } from "@/content/marking";
import { awardsCsv, download, markCount, newCode, ranked, resultsCsv, signOut, standings, type Person, type State } from "@/lib/marks";
import type { CouncilLook } from "./marks-app";
import { Ranking } from "./ranking";
import { Tabs } from "./tabs";

type CodeBook = Record<string, string>;

/** The secretariat: every council's progress and results, downloads, and directors' codes. */
export function Organiser({ s, councils }: { s: State; councils: CouncilLook[] }) {
  const [tab, setTab] = useState<"results" | "codes">("results");
  const [pick, setPick] = useState<string | null>(null);
  // codes are only ever shown once, so they stay on screen here until you leave the page
  const [codes, setCodes] = useState<CodeBook>({});
  const data = s.data!;
  const mine = councils.filter((c) => data.people.some((p) => p.council === c.slug));
  const council = mine.find((c) => c.slug === pick);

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
            { key: "results", label: "Results" },
            { key: "codes", label: "Directors' codes" },
          ]}
        />
      </div>

      {tab === "codes" ? (
        <Codes people={data.people} councils={mine} codes={codes} setCodes={setCodes} />
      ) : council ? (
        <div className="mt-8">
          <button type="button" onClick={() => setPick(null)} className="min-h-11 font-semibold underline decoration-laurel decoration-2 underline-offset-4">
            Back to all councils
          </button>
          <h2 className="display mt-2 mb-6 text-5xl" style={{ color: council.color }}>
            {council.abbr}
          </h2>
          <Ranking s={s} council={council.slug} />
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => download("NMMILE26-award-leaders.csv", awardsCsv(s, mine))} className="h-12 rounded-full bg-laurel px-6 font-semibold text-paper hover:bg-laurel-2">
              Download award leaders
            </button>
            <button type="button" onClick={() => download("NMMILE26-all-marks.csv", resultsCsv(s, mine))} className="h-12 rounded-full border-2 border-ink px-6 font-semibold hover:bg-ink hover:text-paper">
              Download all marks
            </button>
          </div>
          <p className="mt-3 text-ink-2">Both open in Excel or Google Sheets. This page updates by itself every 20 seconds.</p>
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
      <dl className="mt-4 space-y-2 border-t-2 hairline px-5 pt-4 text-[0.95rem]">
        {awards.map((a) => {
          const first = ranked(list, a.by).filter((r) => r.place === 1);
          return (
            <div key={a.name}>
              <dt className="text-ink-2">{a.name}</dt>
              <dd className="font-semibold">{first.length === 0 ? "No marks yet" : first.length > 1 ? `Tie between ${first.length}` : first[0].x.rep.name}</dd>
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

const pageUrl = () => `${window.location.origin}/directors`;

function Codes({ people, councils, codes, setCodes }: { people: Person[]; councils: CouncilLook[]; codes: CodeBook; setCodes: (fn: (c: CodeBook) => CodeBook) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const directors = people.filter((p) => p.role === "director");
  const without = directors.filter((p) => !p.hasCode && !codes[p.id]);
  const made = directors.filter((p) => codes[p.id]);
  const abbr = (p: Person) => councils.find((c) => c.slug === p.council)?.abbr;

  const make = async (list: Person[]) => {
    setBusy(true);
    setError(null);
    setCopied(null);
    for (const p of list) {
      const r = await newCode(p.id);
      if (!r.code) {
        setError(r.error ?? "That did not work.");
        break;
      }
      const code = r.code;
      setCodes((c) => ({ ...c, [p.id]: code }));
    }
    setBusy(false);
  };
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      window.prompt("Copy this:", text);
    }
  };
  const message = (p: Person) => `NMMILE'26 marking for ${abbr(p)}. Hi ${p.name}, open ${pageUrl()} and enter your code: ${codes[p.id]}. Please keep it to yourself.`;

  return (
    <div className="mt-8">
      <p className="max-w-2xl text-lg">
        Each director has their own code. A code is shown once, right after you make it, so send it before leaving this page. If one gets lost, make a new one: the old one stops working and no marks are lost.
      </p>
      {error && (
        <p role="alert" className="mt-4 font-semibold text-[#a3281b]">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {(busy || without.length > 0) && (
          <button type="button" disabled={busy} onClick={() => void make(without)} className="h-12 rounded-full bg-laurel px-6 font-semibold text-paper hover:bg-laurel-2 disabled:opacity-50">
            {busy ? "Making codes..." : `Make codes for ${without.length} ${without.length === 1 ? "director" : "directors"} without one`}
          </button>
        )}
        {made.length > 1 && !busy && (
          <button
            type="button"
            onClick={() => void copy("all", [`NMMILE'26 marking: ${pageUrl()}`, ...made.map((p) => `${abbr(p)}\t${p.name}\t${codes[p.id]}`)].join("\n"))}
            className="h-12 rounded-full border-2 border-ink px-6 font-semibold hover:bg-ink hover:text-paper"
          >
            {copied === "all" ? "Copied" : "Copy the whole list"}
          </button>
        )}
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        {councils.map((c) => (
          <section key={c.slug} className="rounded-2xl border-2 hairline bg-white/50 p-4 sm:p-5">
            <h2 className="display text-3xl" style={{ color: c.color }}>
              {c.abbr}
            </h2>
            <ul className="mt-3 space-y-4">
              {directors
                .filter((p) => p.council === c.slug)
                .map((p) => {
                  const has = p.hasCode || !!codes[p.id];
                  return (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <span>
                        <span className="block font-semibold">{p.name}</span>
                        {codes[p.id] ? <span className="display text-3xl tracking-wider text-laurel">{codes[p.id]}</span> : <span className="text-ink-2">{has ? "Has a code" : "No code yet"}</span>}
                      </span>
                      <span className="flex gap-2">
                        {codes[p.id] && (
                          <button type="button" onClick={() => void copy(p.id, message(p))} className="h-11 rounded-full bg-laurel px-4 font-semibold text-paper hover:bg-laurel-2">
                            {copied === p.id ? "Copied" : "Copy message"}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (!has || window.confirm(`Make a new code for ${p.name}? Their current code stops working. Their marks are kept.`)) void make([p]);
                          }}
                          className="h-11 rounded-full border-2 border-ink/25 px-4 font-semibold hover:border-ink disabled:opacity-50"
                        >
                          {has ? "New code" : "Make code"}
                        </button>
                      </span>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
