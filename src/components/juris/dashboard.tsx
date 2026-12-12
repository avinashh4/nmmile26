"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Clause, Container } from "@/components/ui";
import { councils } from "@/content/councils";
import {
  jurisBands,
  jurisBoardBelow,
  jurisBankruptBelow,
  jurisCompanies,
  jurisPasswordHash,
  jurisPasswordSalt,
  jurisStart,
  jurisWeights,
} from "@/content/juris";

// ─── saved state (this browser only) ───

type Row = { cash: number; public: number; legal: number; acquiredBy: string | null };
type Saved = { rows: Record<string, Row>; log: { at: number; text: string }[]; undo: { rows: Record<string, Row>; log: { at: number; text: string }[] }[] };
const KEY = "nmmile-juris-dashboard-v1";
const UNLOCK = "nmmile-juris-unlocked";

const fresh = (): Saved => ({
  rows: Object.fromEntries(jurisCompanies.map((c) => [c.id, { cash: c.cash, public: jurisStart.public, legal: jurisStart.legal, acquiredBy: null }])),
  log: [],
  undo: [],
});
const load = (): Saved => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    if (!s?.rows) return fresh();
    // companies added to the list later start fresh; removed ones are dropped
    const base = fresh();
    for (const id of Object.keys(base.rows)) if (s.rows[id]) base.rows[id] = s.rows[id];
    return { rows: base.rows, log: s.log ?? [], undo: s.undo ?? [] };
  } catch {
    return fresh();
  }
};
const save = (s: Saved) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // storage blocked or full: the dashboard still works while the page stays open
  }
};

// ─── maths ───

const start = Object.fromEntries(jurisCompanies.map((c) => [c.id, c.cash]));
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const financial = (id: string, r: Row) => clamp(Math.round((r.cash / start[id]) * 100));
const cmi = (id: string, r: Row) =>
  Math.round(jurisWeights.public * r.public + jurisWeights.financial * financial(id, r) + jurisWeights.legal * r.legal);
type Band = "excellent" | "good" | "bad";
const band = (n: number): Band => (n >= jurisBands.excellent ? "excellent" : n >= jurisBands.good ? "good" : "bad");
// band colours from the site palette: laurel, gold, SPIDERVERSE red
const bandStyle: Record<Band, { label: string; text: string; bar: string }> = {
  excellent: { label: "Excellent", text: "text-laurel", bar: "bg-laurel" },
  good: { label: "Good", text: "text-[#8a6a2c]", bar: "bg-gold" },
  bad: { label: "Bad", text: "text-[#B3261E]", bar: "bg-[#B3261E]" },
};
// cash can never go above a company's maximum (its starting liability cash)
const capCash = (id: string, m: number) => Math.max(0, Math.min(start[id], Math.round(m)));
const money = (m: number) => {
  const neg = m < 0 ? "−" : "";
  const a = Math.abs(m);
  if (a >= 1000) return `${neg}$${(a / 1000).toFixed(a % 100 === 0 ? 1 : 2).replace(/\.?0+$/, "")}B`;
  return `${neg}$${Math.round(a)}M`;
};
const isBankrupt = (id: string, r: Row) => !r.acquiredBy && r.cash < start[id] * jurisBankruptBelow;
const nameOf = (id: string) => jurisCompanies.find((c) => c.id === id)?.company ?? id;

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

// ─── component ───

const juris = councils.find((c) => c.slug === "juris");
const btnOutline =
  "inline-flex h-11 items-center rounded-full border-2 border-ink px-5 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-35";
const btnDark = "inline-flex h-11 items-center rounded-full bg-ink px-5 font-semibold text-paper transition-colors hover:bg-laurel";
const btnLaurel =
  "inline-flex h-11 items-center justify-center rounded-full bg-laurel px-5 font-semibold text-paper shadow-[inset_0_-3px_0_rgb(0_0_0/.2)] transition-colors hover:bg-laurel-2";
const field = "h-11 w-full min-w-0 rounded-full border-2 hairline bg-paper px-4 text-ink outline-none focus:border-laurel";

export function JurisDashboard() {
  const [mounted, setMounted] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [s, setS] = useState<Saved>(fresh);
  const [present, setPresent] = useState(false);
  const [filter, setFilter] = useState<"all" | Band>("all");
  const [sort, setSort] = useState<"cmi" | "cash" | "name">("cmi");

  useEffect(() => {
    setS(load());
    try {
      setUnlocked(localStorage.getItem(UNLOCK) === jurisPasswordHash);
    } catch {
      // storage blocked: ask for the password each visit
    }
    setMounted(true);
  }, []);

  // every change goes through here: saved straight away, with undo kept
  const change = (text: string, fn: (rows: Record<string, Row>) => void) => {
    setS((prev) => {
      const rows: Record<string, Row> = JSON.parse(JSON.stringify(prev.rows));
      fn(rows);
      const next: Saved = {
        rows,
        log: [{ at: Date.now(), text }, ...prev.log].slice(0, 200),
        undo: [{ rows: prev.rows, log: prev.log }, ...prev.undo].slice(0, 30),
      };
      save(next);
      return next;
    });
  };
  const undo = () =>
    setS((prev) => {
      const [last, ...rest] = prev.undo;
      if (!last) return prev;
      const next = { rows: last.rows, log: last.log, undo: rest };
      save(next);
      return next;
    });

  const list = useMemo(() => {
    const all = jurisCompanies.map((c) => {
      const r = s.rows[c.id];
      const score = cmi(c.id, r);
      return { ...c, r, score, fin: financial(c.id, r), band: band(score) };
    });
    const active = all.filter((x) => !x.r.acquiredBy);
    const gone = all.filter((x) => x.r.acquiredBy);
    const shown = active
      .filter((x) => filter === "all" || x.band === filter)
      .sort((a, b) => (sort === "cmi" ? b.score - a.score : sort === "cash" ? b.r.cash - a.r.cash : a.company.localeCompare(b.company)));
    return { all, active, gone, shown };
  }, [s, filter, sort]);

  return (
    <>
      <Hero />
      <Container className="pt-10 pb-24">
        {!mounted ? null : !unlocked ? (
          <Gate onUnlock={() => setUnlocked(true)} />
        ) : (
          <Board
            s={s}
            list={list}
            present={present}
            setPresent={setPresent}
            filter={filter}
            setFilter={setFilter}
            sort={sort}
            setSort={setSort}
            change={change}
            undo={undo}
            restore={(next) => {
              save(next);
              setS(next);
            }}
            lock={() => {
              try {
                localStorage.removeItem(UNLOCK);
              } catch {}
              setUnlocked(false);
            }}
          />
        )}
      </Container>
    </>
  );
}

// the JURIS header, the same as the council pages
function Hero() {
  const color = juris?.color ?? "#1B1A17";
  return (
    <>
      <section className="relative overflow-hidden text-paper" style={{ background: color }}>
        <div
          className="pointer-events-none absolute -right-[6vw] -bottom-[min(4.25vw,82px)] display text-[min(27vw,520px)] leading-none text-paper/10 select-none"
          aria-hidden
        >
          JURIS
        </div>
        <Container className="relative pt-14 pb-16 sm:pt-20 sm:pb-20">
          <Link href="/councils/juris" className="fade-up inline-block text-sm font-medium text-paper/70 hover:text-paper">
            ← Back to JURIS
          </Link>
          <div className="mt-8 flex items-center gap-6">
            {juris?.logo && (
              <div className="fade-up relative aspect-square w-20 shrink-0 overflow-hidden rounded-full ring-4 ring-paper/90 sm:w-28" style={{ ["--d" as string]: "0.1s" }}>
                <Image src={juris.logo} alt="JURIS logo" fill sizes="112px" className="object-cover" />
              </div>
            )}
            <div className="min-w-0">
              <p className="fade-up font-medium text-paper/70" style={{ ["--d" as string]: "0.15s" }}>
                JURIS · Live dashboard
              </p>
              <h1 className="display fade-up mt-1 text-[clamp(2.8rem,7vw,6.5rem)]" style={{ ["--d" as string]: "0.25s" }}>
                Corporate Morale Index
              </h1>
            </div>
          </div>
        </Container>
      </section>
      <div className="perforated -mt-2" style={{ background: color }} />
    </>
  );
}

// ─── password ───

function Gate({ onUnlock }: { onUnlock: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw.trim()) return setErr("Enter the chairs' password.");
    if (!globalThis.crypto?.subtle) return setErr("This page needs a secure (https) connection to check the password.");
    setBusy(true);
    const h = await sha256(`${jurisPasswordSalt}:${pw.trim()}`);
    setBusy(false);
    if (h !== jurisPasswordHash) return setErr("That password isn't right.");
    try {
      localStorage.setItem(UNLOCK, h);
    } catch {}
    onUnlock();
  };
  return (
    <form onSubmit={submit} className="fade-up mx-auto max-w-lg rounded-3xl border-2 hairline bg-paper-2/60 p-8 sm:p-10" style={{ ["--d" as string]: "0.35s" }}>
      <span className="stamp text-laurel">Chairs only</span>
      <h2 className="display mt-5 text-5xl">Enter the password.</h2>
      <p className="mt-3 text-lg text-ink-2">The dashboard opens on this device and stays open until someone presses Lock.</p>
      <input
        type="password"
        autoFocus
        autoComplete="off"
        value={pw}
        onChange={(e) => {
          setPw(e.target.value);
          setErr(null);
        }}
        className={`${field} mt-6 h-12 text-lg`}
        aria-label="Password"
      />
      {err && <p className="mt-2 font-medium text-[#B3261E]">{err}</p>}
      <button disabled={busy} className={`${btnLaurel} mt-5 h-12 w-full disabled:opacity-60`}>
        {busy ? "Checking…" : "Open dashboard"}
      </button>
    </form>
  );
}

// ─── the board ───

type Item = { id: string; company: string; ceo: string; cash: number; r: Row; score: number; fin: number; band: Band };
type BoardProps = {
  s: Saved;
  list: { all: Item[]; active: Item[]; gone: Item[]; shown: Item[] };
  present: boolean;
  setPresent: (v: boolean) => void;
  filter: "all" | Band;
  setFilter: (v: "all" | Band) => void;
  sort: "cmi" | "cash" | "name";
  setSort: (v: "cmi" | "cash" | "name") => void;
  change: (text: string, fn: (rows: Record<string, Row>) => void) => void;
  undo: () => void;
  restore: (s: Saved) => void;
  lock: () => void;
};

function Board(p: BoardProps) {
  const { s, list, present } = p;
  const avg = list.active.length ? Math.round(list.active.reduce((a, x) => a + x.score, 0) / list.active.length) : 0;
  const top = [...list.active].sort((a, b) => b.score - a.score)[0];
  const critical = list.active.filter((x) => x.score < jurisBoardBelow);
  const bankrupt = list.active.filter((x) => isBankrupt(x.id, x.r));
  let n = 0;
  const next = () => String(++n);

  return (
    <div className="fade-up" style={{ ["--d" as string]: "0.35s" }}>
      {/* toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-ink-2">{present ? "Presenting. Controls are hidden." : "Editing. Changes save on this device straight away."}</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => p.setPresent(!present)} className={present ? btnOutline : btnDark}>
            {present ? "Edit" : "Present"}
          </button>
          {!present && (
            <>
              <button onClick={p.undo} disabled={!s.undo.length} className={btnOutline}>
                Undo
              </button>
              <Backup s={s} restore={p.restore} />
              <button
                onClick={() => {
                  if (confirm("Reset every company to its starting cash and scores? The event log is cleared too. Export a backup first if unsure.")) p.restore(fresh());
                }}
                className={btnOutline}
              >
                Reset
              </button>
              <button onClick={p.lock} className={btnOutline}>
                Lock
              </button>
            </>
          )}
        </div>
      </div>

      {/* alerts */}
      {(critical.length > 0 || bankrupt.length > 0) && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {critical.map((x) => (
            <div key={`c-${x.id}`} className="rounded-2xl bg-[#B3261E] p-5 text-paper sm:p-6">
              {/* the site stamp multiplies onto paper; on this red card it needs normal blending to show */}
              <span className="stamp text-paper" style={{ mixBlendMode: "normal" }}>
                ⚠ Board intervention
              </span>
              <p className="display mt-3 text-4xl">
                {x.company} · CMI {x.score}
              </p>
              <p className="mt-2 text-paper/85">CMI is below {jurisBoardBelow}. The board of directors may now remove {x.ceo}.</p>
            </div>
          ))}
          {bankrupt.map((x) => (
            <div key={`b-${x.id}`} className="rounded-2xl bg-gold p-5 text-ink sm:p-6">
              <span className="stamp text-ink">Bankruptcy</span>
              <p className="display mt-3 text-4xl">
                {x.company} · {money(x.r.cash)} left
              </p>
              <p className="mt-2 text-ink/80">
                Liability cash is under {Math.round(jurisBankruptBelow * 100)}% of its start. The company must file for bankruptcy and can be acquired.
              </p>
            </div>
          ))}
        </div>
      )}

      {/* overview */}
      <div className="mt-14">
        <Clause n={next()}>Overview</Clause>
        <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Average CMI" value={`${avg}`} sub="out of 100" />
            <Stat label="Companies" value={`${list.active.length}`} sub={list.gone.length ? `${list.gone.length} acquired` : "in the council"} />
            <Stat label="Highest CMI" value={top ? `${top.score}` : "–"} sub={top?.company ?? ""} />
            <Stat label={`Below ${jurisBoardBelow}`} value={`${critical.length}`} sub="board can act" danger={critical.length > 0} />
          </div>
          <div className="rounded-2xl border-2 hairline bg-paper-2/60 p-5 sm:p-6">
            <p className="text-sm font-semibold text-ink-3">How the CMI is made</p>
            {(
              [
                ["Public perception", jurisWeights.public, "bg-[#3F6FB0]"],
                ["Financial health", jurisWeights.financial, "bg-laurel"],
                ["Legal integrity", jurisWeights.legal, "bg-gold"],
              ] as const
            ).map(([label, w, c]) => (
              <div key={label} className="mt-4">
                <div className="flex justify-between font-medium">
                  <span>{label}</span>
                  <span className="display text-xl tabular-nums">{Math.round(w * 100)}%</span>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-ink/10">
                  <div className={`h-2.5 rounded-full ${c}`} style={{ width: `${w * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* chair tools */}
      {!present && (
        <div className="mt-14">
          <Clause n={next()}>Chair tools</Clause>
          <Tools list={list} change={p.change} />
        </div>
      )}

      {/* companies */}
      <div className="mt-14">
        <Clause n={next()}>Companies</Clause>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(["all", "excellent", "good", "bad"] as const).map((f) => (
              <button
                key={f}
                onClick={() => p.setFilter(f)}
                className={`h-10 rounded-full px-4 text-sm font-semibold transition-colors ${p.filter === f ? "bg-ink text-paper" : "border-2 hairline text-ink-2 hover:border-ink hover:text-ink"}`}
              >
                {f === "all" ? `All (${list.active.length})` : `${bandStyle[f].label} (${list.active.filter((x) => x.band === f).length})`}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-ink-2">
            Sort by
            <select value={p.sort} onChange={(e) => p.setSort(e.target.value as "cmi" | "cash" | "name")} className="h-10 rounded-full border-2 hairline bg-paper px-3 text-ink">
              <option value="cmi">Highest CMI</option>
              <option value="cash">Most cash</option>
              <option value="name">Name</option>
            </select>
          </label>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.shown.map((x) => (
            <Card key={x.id} x={x} present={present} change={p.change} />
          ))}
          {list.shown.length === 0 && <p className="text-ink-3">No companies in this band.</p>}
        </div>
        {list.gone.length > 0 && (
          <div className="mt-8">
            <p className="text-sm font-semibold text-ink-3">Acquired</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {list.gone.map((x) => (
                <span key={x.id} className="rounded-full border-2 hairline px-4 py-2 text-sm font-medium text-ink-2">
                  {x.company} → {nameOf(x.r.acquiredBy!)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* log */}
      {s.log.length > 0 && (
        <div className="mt-14">
          <Clause n={next()}>{present ? "Latest rulings" : "Event log"}</Clause>
          <ol className="relative mt-6 ml-3 border-l-2 border-dashed border-ink/20">
            {s.log.slice(0, present ? 5 : 40).map((e, i) => (
              <li key={i} className="relative py-2.5 pl-7">
                <span className={`absolute top-[1.05rem] -left-[7px] h-3 w-3 rounded-full ring-4 ring-paper ${i === 0 ? "bg-laurel" : "bg-ink/30"}`} />
                <span className="mr-3 text-sm font-semibold tabular-nums text-ink-3">
                  {new Date(e.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
                <span className={i === 0 ? "font-semibold" : "text-ink-2"}>{e.text}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <p className="mt-14 text-sm text-ink-3">
        Saved in this browser only. Press Export now and then to keep a backup file. {formula}
      </p>
    </div>
  );
}

// how the CMI is worked out, in words
const formula = `CMI = weighted average of public perception (${Math.round(jurisWeights.public * 100)}%), financial health (${Math.round(jurisWeights.financial * 100)}%, liability cash as a share of the maximum) and legal integrity (${Math.round(jurisWeights.legal * 100)}%).`;

function Stat({ label, value, sub, danger }: { label: string; value: string; sub: string; danger?: boolean }) {
  return (
    <div className="rounded-2xl border-2 hairline bg-paper-2/60 p-5">
      <p className="text-sm font-semibold text-ink-3">{label}</p>
      <p className={`display mt-2 text-6xl tabular-nums ${danger ? "text-[#B3261E]" : ""}`}>{value}</p>
      <p className="mt-1 truncate text-sm text-ink-2">{sub}</p>
    </div>
  );
}

function Card({ x, present, change }: { x: Item; present: boolean; change: BoardProps["change"] }) {
  const b = bandStyle[x.band];
  const broke = isBankrupt(x.id, x.r);
  const max = start[x.id];
  const names = { public: "public perception", legal: "legal integrity", financial: "financial health" } as const;
  type F = keyof typeof names;
  // financial health is cash as a share of the fixed maximum, so editing it edits the cash
  const step = (field: F, d: number) => {
    if (field === "financial") {
      const cash = capCash(x.id, x.r.cash + (d / 100) * max);
      return change(`${x.company}: financial health ${d > 0 ? "+" : ""}${d}% → liability cash ${money(cash)}`, (rows) => {
        rows[x.id].cash = cash;
      });
    }
    change(`${x.company}: ${names[field]} ${d > 0 ? "+" : ""}${d} → ${clamp(x.r[field] + d)}`, (rows) => {
      rows[x.id][field] = clamp(rows[x.id][field] + d);
    });
  };
  const setTo = (field: F) => {
    const v = prompt(`${x.company}: set ${names[field]} (0 to 100${field === "financial" ? "%" : ""})`, String(field === "financial" ? x.fin : x.r[field]));
    if (v === null) return;
    const n = Number(v.replace("%", ""));
    if (!Number.isFinite(n)) return alert("Enter a number from 0 to 100.");
    if (field === "financial") {
      const cash = capCash(x.id, (clamp(n) / 100) * max);
      return change(`${x.company}: financial health set to ${clamp(Math.round(n))}% → liability cash ${money(cash)}`, (rows) => {
        rows[x.id].cash = cash;
      });
    }
    change(`${x.company}: ${names[field]} set to ${clamp(Math.round(n))}`, (rows) => {
      rows[x.id][field] = clamp(Math.round(n));
    });
  };
  const setCash = () => {
    const v = prompt(`${x.company}: set liability cash in millions (0 to ${max}). Maximum is ${money(max)}.`, String(x.r.cash));
    if (v === null) return;
    const n = Number(v.replace(/[$,m]/gi, ""));
    if (!Number.isFinite(n) || n < 0) return alert(`Enter an amount in millions from 0 to ${max}.`);
    const cash = capCash(x.id, n);
    change(`${x.company}: liability cash set to ${money(cash)}${n > max ? " (the maximum)" : ""}`, (rows) => {
      rows[x.id].cash = cash;
    });
  };
  return (
    <div className={`rounded-3xl border-2 bg-paper-2/60 p-5 sm:p-6 ${x.band === "bad" ? "border-[#B3261E]" : "hairline"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="display truncate text-3xl">{x.company}</p>
          <p className="text-ink-2">{x.ceo}</p>
        </div>
        <div className="text-right">
          <p className={`display text-6xl leading-none tabular-nums ${b.text}`}>{x.score}</p>
          <p className="mt-1 text-xs font-semibold text-ink-3">CMI / 100</p>
        </div>
      </div>
      <div className="mt-4 h-2.5 rounded-full bg-ink/10">
        <div className={`h-2.5 rounded-full transition-[width] duration-500 ${b.bar}`} style={{ width: `${x.score}%` }} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {(
          [
            ["Public", x.r.public, "public"],
            ["Financial", x.fin, "financial"],
            ["Legal", x.r.legal, "legal"],
          ] as const
        ).map(([label, v, field]) => {
          const shown = field === "financial" ? `${v}%` : `${v}`;
          return (
            <div key={label} className="rounded-xl bg-paper px-2 py-2.5">
              <p className="text-xs font-semibold text-ink-3">{label}</p>
              {!present ? (
                <button onClick={() => setTo(field)} className="display text-3xl tabular-nums hover:text-laurel" title="Click to type a value">
                  {shown}
                </button>
              ) : (
                <p className="display text-3xl tabular-nums">{shown}</p>
              )}
              {!present && (
                <div className="mt-1.5 flex justify-center gap-1">
                  {[-5, 5].map((d) => (
                    <button
                      key={d}
                      onClick={() => step(field, d)}
                      className="h-8 w-10 rounded-full border-2 hairline text-sm font-semibold transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                      aria-label={`${label} ${d < 0 ? "minus" : "plus"} 5`}
                    >
                      {d < 0 ? "−5" : "+5"}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-ink-2">
          Liability cash{" "}
          {!present ? (
            <button onClick={setCash} className="font-semibold text-ink tabular-nums underline decoration-laurel decoration-2 underline-offset-4 hover:text-laurel" title="Click to type an amount">
              {money(x.r.cash)}
            </button>
          ) : (
            <span className="font-semibold text-ink tabular-nums">{money(x.r.cash)}</span>
          )}
          <span className="text-ink-3"> of {money(max)} max</span>
        </p>
        <span className={`stamp shrink-0 text-xs ${broke ? "text-[#8a6a2c]" : b.text}`}>{broke ? "Bankrupt" : b.label}</span>
      </div>
    </div>
  );
}

// ─── chair tools: settlements and acquisitions ───

function Tools({ list, change }: { list: BoardProps["list"]; change: BoardProps["change"] }) {
  const active = [...list.active].sort((a, b) => a.company.localeCompare(b.company));
  const [payer, setPayer] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [buyer, setBuyer] = useState("");
  const [target, setTarget] = useState("");
  const [price, setPrice] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const cashOf = (id: string) => list.all.find((x) => x.id === id)?.r.cash ?? 0;

  const settle = () => {
    const n = Number(amount);
    if (!payer) return setMsg({ ok: false, text: "Choose who pays." });
    if (!Number.isFinite(n) || n <= 0) return setMsg({ ok: false, text: "Enter an amount in millions, for example 150." });
    if (to === payer) return setMsg({ ok: false, text: "A company can't pay itself." });
    if (n > cashOf(payer)) return setMsg({ ok: false, text: `${nameOf(payer)} only has ${money(cashOf(payer))} of liability cash.` });
    const over = to ? Math.max(0, cashOf(to) + n - start[to]) : 0;
    change(
      `Settlement: ${nameOf(payer)} pays ${money(n)}${to ? ` to ${nameOf(to)}` : " (to the court)"}${over ? ` (${nameOf(to)} is at its ${money(start[to])} maximum)` : ""}`,
      (rows) => {
        rows[payer].cash -= n;
        if (to) rows[to].cash = capCash(to, rows[to].cash + n);
      },
    );
    setAmount("");
    setMsg({ ok: true, text: `Done: ${nameOf(payer)} paid ${money(n)}${to ? ` to ${nameOf(to)}` : ""}.` });
  };

  const acquire = () => {
    const n = Number(price || "0");
    if (!buyer || !target) return setMsg({ ok: false, text: "Choose the buyer and the company being bought." });
    if (buyer === target) return setMsg({ ok: false, text: "A company can't buy itself." });
    if (!Number.isFinite(n) || n < 0) return setMsg({ ok: false, text: "Enter the price in millions (0 if none)." });
    if (n > cashOf(buyer)) return setMsg({ ok: false, text: `${nameOf(buyer)} can't afford ${money(n)}; it has ${money(cashOf(buyer))}.` });
    if (!confirm(`${nameOf(buyer)} acquires ${nameOf(target)} for ${money(n)}? ${nameOf(target)}'s remaining cash moves to ${nameOf(buyer)}.`)) return;
    change(`Acquisition: ${nameOf(buyer)} buys ${nameOf(target)} for ${money(n)}`, (rows) => {
      rows[buyer].cash = capCash(buyer, rows[buyer].cash + rows[target].cash - n);
      rows[target].cash = 0;
      rows[target].acquiredBy = buyer;
    });
    setTarget("");
    setPrice("");
    setMsg({ ok: true, text: `${nameOf(buyer)} now owns ${nameOf(target)}.` });
  };

  const panel = "rounded-2xl border-2 hairline bg-paper-2/60 p-5 sm:p-6";
  const grid = "mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_auto]";
  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <div className={panel}>
        <p className="display text-3xl">Settlement or fine</p>
        <p className="mt-1 text-sm text-ink-2">Moves liability cash from one company to another, or to the court. No company can go above its maximum.</p>
        <div className={grid}>
          <select value={payer} onChange={(e) => setPayer(e.target.value)} className={field} aria-label="Who pays">
            <option value="">Who pays…</option>
            {active.map((x) => (
              <option key={x.id} value={x.id}>
                {x.company} ({money(x.r.cash)})
              </option>
            ))}
          </select>
          <select value={to} onChange={(e) => setTo(e.target.value)} className={field} aria-label="Paid to">
            <option value="">To the court (no one)</option>
            {active.map((x) => (
              <option key={x.id} value={x.id}>
                To {x.company}
              </option>
            ))}
          </select>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="$M" className={field} aria-label="Amount in millions" />
          <button onClick={settle} className={btnLaurel}>
            Apply
          </button>
        </div>
      </div>
      <div className={panel}>
        <p className="display text-3xl">Acquisition</p>
        <p className="mt-1 text-sm text-ink-2">The buyer pays the price and takes over the company&rsquo;s remaining cash, up to its own maximum.</p>
        <div className={grid}>
          <select value={buyer} onChange={(e) => setBuyer(e.target.value)} className={field} aria-label="Buyer">
            <option value="">Buyer…</option>
            {active.map((x) => (
              <option key={x.id} value={x.id}>
                {x.company} ({money(x.r.cash)})
              </option>
            ))}
          </select>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className={field} aria-label="Company bought">
            <option value="">Buys…</option>
            {active.map((x) => (
              <option key={x.id} value={x.id}>
                {x.company}
                {isBankrupt(x.id, x.r) ? " (bankrupt)" : ""}
              </option>
            ))}
          </select>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Price $M" className={field} aria-label="Price in millions" />
          <button onClick={acquire} className={btnDark}>
            Acquire
          </button>
        </div>
      </div>
      {msg && <p className={`font-medium lg:col-span-2 ${msg.ok ? "text-laurel" : "text-[#B3261E]"}`}>{msg.text}</p>}
    </div>
  );
}

// ─── backup ───

function Backup({ s, restore }: { s: Saved; restore: (s: Saved) => void }) {
  const exportIt = () => {
    const blob = new Blob([JSON.stringify({ rows: s.rows, log: s.log }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `juris-dashboard-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importIt = (file: File) => {
    file
      .text()
      .then((t) => {
        const d = JSON.parse(t) as Partial<Saved>;
        if (!d.rows || !jurisCompanies.every((c) => d.rows![c.id])) throw new Error("bad");
        if (confirm("Replace everything on this dashboard with the backup?")) restore({ rows: d.rows, log: d.log ?? [], undo: [] });
      })
      .catch(() => alert("That file isn't a JURIS dashboard backup."));
  };
  return (
    <>
      <button onClick={exportIt} className={btnOutline}>
        Export
      </button>
      <label className={`${btnOutline} cursor-pointer`}>
        Import
        <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && importIt(e.target.files[0])} />
      </label>
    </>
  );
}
