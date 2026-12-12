"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { criteria, MAX_MARK } from "@/content/marking";
import { edit, FULL, markCount, markTotal, myMark, saveRep, type Mark, type Rep, type State } from "@/lib/marks";

const plain = (t: string) => t.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** The council's representatives: tap one, tap four marks, go to the next. */
export function ScoreSheet({ s, council }: { s: State; council: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [find, setFind] = useState("");
  const [todo, setTodo] = useState(false);
  const [adding, setAdding] = useState(false);
  const list = useRef<HTMLOListElement>(null);

  const all = s.data!.reps.filter((r) => r.council === council);
  const active = all.filter((r) => r.active);
  const away = all.filter((r) => !r.active);
  const finished = (r: Rep) => markCount(myMark(s, r.id)) === criteria.length;
  const q = plain(find.trim());
  const shown = active.filter((r) => (!q || plain(`${r.name} ${r.allocation} ${r.n}`).includes(q)) && (!todo || r.id === openId || !finished(r)));

  const open = (id: string) => {
    setOpenId(id);
    requestAnimationFrame(() => {
      const el = list.current?.querySelector<HTMLElement>(`[data-rep="${id}"]`);
      el?.scrollIntoView({ block: "start", behavior: "instant" });
      el?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    });
  };

  return (
    <div className="pt-6 pb-10">
      <details className="mb-6 rounded-2xl border-2 hairline bg-white/50 px-4 sm:px-5">
        <summary className="cursor-pointer py-3 font-semibold">How marking works</summary>
        <ol className="max-w-3xl list-decimal space-y-1.5 pb-4 pl-7">
          <li>Tap a representative, then tap a mark out of {MAX_MARK} for each criterion. Tap the same mark again to clear it.</li>
          <li>There is no save button. The bar at the bottom says when everything is saved. If the wifi drops, marks wait on this device and send themselves later.</li>
          <li>You can change any mark at any time, so start early and adjust as the sessions go on.</li>
          <li>Mark everyone. Your marks are averaged with your co-director&rsquo;s, and Ranking shows who leads each award.</li>
          <li>When marking is done, open Final awards, choose the four winners and confirm.</li>
        </ol>
      </details>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="text-lg">
          <span className="display text-4xl text-laurel">{active.filter(finished).length}</span> of {active.length} fully marked by you
        </p>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-medium">
          <input type="checkbox" checked={todo} onChange={(e) => setTodo(e.target.checked)} className="size-5 accent-laurel" />
          Only show unfinished
        </label>
      </div>
      <input
        type="search"
        value={find}
        onChange={(e) => setFind(e.target.value)}
        placeholder="Find by allocation or name"
        aria-label="Find by allocation or name"
        className="mt-3 h-12 w-full rounded-full border-2 border-ink/20 bg-white/60 px-5 text-lg placeholder:text-ink-2/70 focus:border-laurel focus:outline-none"
      />

      <ol ref={list} className="mt-5 space-y-2.5">
        {shown.map((r, i) => (
          <RepCard
            key={r.id}
            rep={r}
            mark={myMark(s, r.id)}
            open={openId === r.id}
            onToggle={() => setOpenId(openId === r.id ? null : r.id)}
            onNext={shown[i + 1] ? () => open(shown[i + 1].id) : null}
          />
        ))}
      </ol>
      {shown.length === 0 && <p className="mt-8 text-lg text-ink-2">{q ? "Nobody matches that." : "Everyone is fully marked."}</p>}

      {away.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer py-2 font-semibold">Not attending ({away.length})</summary>
          <ul className="mt-2 space-y-2">
            {away.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 rounded-2xl border-2 border-dashed hairline px-4 py-3">
                <span>
                  <span className="font-semibold">{r.allocation || r.name}</span>
                  {r.allocation && <span className="block text-ink-2">{r.name}</span>}
                </span>
                <BringBack rep={r} />
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-8">
        {adding ? (
          <div className="rounded-2xl border-2 hairline p-4 sm:p-6">
            <p className="display mb-4 text-3xl">Add a representative</p>
            <RepForm rep={null} council={council} onDone={() => setAdding(false)} />
          </div>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="h-12 rounded-full border-2 border-ink/25 px-5 font-semibold hover:border-ink">
            Add someone missing from the list
          </button>
        )}
      </div>
    </div>
  );
}

function RepCard({ rep, mark, open, onToggle, onNext }: { rep: Rep; mark: Mark; open: boolean; onToggle: () => void; onNext: (() => void) | null }) {
  const [fixing, setFixing] = useState(false);
  const count = markCount(mark);
  const full = count === criteria.length;
  return (
    <li data-rep={rep.id} className={`scroll-mt-20 rounded-2xl border-2 bg-white/50 ${open ? "border-laurel" : "hairline"}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left sm:px-5">
        <span className="display w-7 shrink-0 text-xl text-ink-2">{rep.n}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg leading-snug font-semibold">{rep.allocation || rep.name}</span>
          {rep.allocation && <span className="block leading-snug text-ink-2">{rep.name}</span>}
        </span>
        <span className="shrink-0 text-right">
          {count === 0 ? (
            <span className="text-ink-2">Not marked</span>
          ) : (
            <>
              <span className={`display block text-3xl ${full ? "text-laurel" : "text-ink-2"}`}>{markTotal(mark)}</span>
              <span className="block text-sm text-ink-2">{full ? `of ${FULL}` : `${count} of ${criteria.length} marks`}</span>
            </>
          )}
        </span>
      </button>

      {open && (
        <div className="border-t-2 hairline px-3 pt-4 pb-4 sm:px-5">
          <div className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
            {criteria.map((c) => (
              <MarkRow key={c.key} label={c.label} hint={c.hint} value={mark[c.key]} onChange={(v) => edit(rep.id, c.key, v)} />
            ))}
          </div>
          <label className="mt-5 block">
            <span className="font-semibold">Notes</span>
            <span className="text-ink-2"> (only your council&rsquo;s directors and the secretariat see these)</span>
            <textarea
              value={mark.note}
              onChange={(e) => edit(rep.id, "note", e.target.value)}
              maxLength={4000}
              rows={3}
              className="mt-2 block w-full rounded-xl border-2 border-ink/20 bg-white/70 p-3 text-base focus:border-laurel focus:outline-none"
            />
          </label>
          {fixing ? (
            <div className="mt-4 rounded-xl border-2 border-dashed hairline p-4">
              <RepForm rep={rep} council={rep.council} onDone={() => setFixing(false)} />
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setFixing(true)} className="min-h-11 font-semibold underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-laurel">
                Fix name or mark as absent
              </button>
              <button type="button" onClick={onNext ?? onToggle} className="h-12 rounded-full bg-laurel px-6 font-semibold text-paper hover:bg-laurel-2">
                {onNext ? "Next representative" : "Done"}
              </button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** Ten buttons. Tap to set, tap the same one to clear. On a keyboard: 1 to 9, 0 for ten, arrows, backspace. */
function MarkRow({ label, hint, value, onChange }: { label: string; hint: string; value: number | null; onChange: (v: number | null) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    let v: number | null | undefined;
    if (/^[0-9]$/.test(e.key)) v = e.key === "0" ? MAX_MARK : Number(e.key);
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") v = Math.min(MAX_MARK, (value ?? 0) + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") v = Math.max(1, (value ?? 2) - 1);
    else if (e.key === "Backspace" || e.key === "Delete") v = null;
    if (v === undefined) return;
    e.preventDefault();
    onChange(v);
    row.current?.querySelectorAll<HTMLElement>("button")[(v ?? 1) - 1]?.focus();
  };
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">{label}</p>
        <p className="display text-2xl text-laurel tabular-nums">{value ?? ""}</p>
      </div>
      <p className="text-[0.95rem] leading-snug text-ink-2">{hint}</p>
      <div ref={row} role="group" aria-label={`${label}, out of ${MAX_MARK}`} onKeyDown={keys} className="mt-2 grid grid-cols-10 gap-[3px] sm:gap-1.5">
        {Array.from({ length: MAX_MARK }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            tabIndex={n === (value ?? 1) ? 0 : -1}
            aria-pressed={value === n}
            aria-label={`${label} ${n}`}
            onClick={() => onChange(value === n ? null : n)}
            className={`h-12 touch-manipulation rounded-lg border-2 text-lg font-semibold tabular-nums ${
              value === n ? "border-laurel bg-laurel text-paper" : value !== null && n < value ? "border-laurel/25 bg-laurel/15" : "border-ink/15 bg-white/60 hover:border-laurel"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

function BringBack({ rep }: { rep: Rep }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const error = await saveRep({ ...rep, active: true });
    if (error) window.alert(error);
    setBusy(false);
  };
  return (
    <button type="button" disabled={busy} onClick={go} className="h-11 shrink-0 rounded-full border-2 border-ink/25 px-4 font-semibold hover:border-ink disabled:opacity-50">
      Bring back
    </button>
  );
}

function RepForm({ rep, council, onDone }: { rep: Rep | null; council: string; onDone: () => void }) {
  const [name, setName] = useState(rep?.name ?? "");
  const [allocation, setAllocation] = useState(rep?.allocation ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (active: boolean) => {
    setBusy(true);
    const problem = await saveRep({ id: rep?.id ?? null, council, name, allocation, active });
    setBusy(false);
    setError(problem);
    if (!problem) onDone();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save(true);
  };
  const box = "mt-1 block h-12 w-full rounded-xl border-2 border-ink/20 bg-white/70 px-3 text-lg focus:border-laurel focus:outline-none";
  return (
    <form onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="font-semibold">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required className={box} />
        </label>
        <label className="font-semibold">
          Allocation
          <input value={allocation} onChange={(e) => setAllocation(e.target.value)} maxLength={160} className={box} />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-3 font-semibold text-[#a3281b]">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button disabled={busy} className="h-11 rounded-full bg-laurel px-5 font-semibold text-paper hover:bg-laurel-2 disabled:opacity-50">
          {rep ? "Save" : "Add"}
        </button>
        {rep && (
          <button type="button" disabled={busy} onClick={() => void save(false)} className="h-11 rounded-full border-2 border-ink/25 px-5 font-semibold hover:border-ink disabled:opacity-50">
            Not attending
          </button>
        )}
        <button type="button" onClick={onDone} className="h-11 px-3 font-semibold text-ink-2 hover:text-ink">
          Cancel
        </button>
      </div>
    </form>
  );
}
