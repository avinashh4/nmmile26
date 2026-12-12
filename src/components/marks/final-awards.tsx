"use client";

import { useState } from "react";
import { awards, criteria, MAX_MARK } from "@/content/marking";
import { confirmAwards, finalFor, FULL, markCount, pickAward, ranked, reopenAwards, show, standings, valueFor, winner, type AwardKey, type Rep, type State } from "@/lib/marks";

/** The last step: the directors choose who gets each award, whatever the points say, and confirm. */
export function FinalAwards({ s, council }: { s: State; council: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (job: () => Promise<string | null>) => {
    setBusy(true);
    setError(await job());
    setBusy(false);
  };

  const final = finalFor(s, council);
  const list = standings(s, council);
  const reps = list.map((x) => x.rep);
  const directors = s.data!.people.filter((p) => p.role === "director" && p.council === council);
  const unfinished = list.some((x) => x.finishedBy < directors.length);
  const chosen = awards.map((a) => ({ ...a, rep: winner(s, council, a.by) }));
  const missing = chosen.filter((a) => !a.rep?.active).length;

  const problem = error && (
    <p role="alert" className="mt-6 rounded-xl border-2 border-[#a3281b] p-4 font-semibold text-[#a3281b]">
      {error}
    </p>
  );

  if (final)
    return (
      <div className="pt-6 pb-10">
        <ConfirmedAwards s={s} council={council} />
        {problem}
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (window.confirm("Unlock these awards to change a winner? You will need to confirm again afterwards.")) void run(reopenAwards);
          }}
          className="mt-6 h-12 rounded-full border-2 border-ink/25 px-5 font-semibold hover:border-ink disabled:opacity-50"
        >
          {busy ? "Unlocking..." : "Change the awards"}
        </button>
      </div>
    );

  return (
    <div className="pt-6 pb-10">
      <p className="max-w-3xl text-lg">
        Choose who gets each award, then confirm. The points are there to help, but the decision is yours. Your co-director sees the same choices, and either of you can confirm.
      </p>
      {unfinished && (
        <p className="mt-4 max-w-3xl rounded-xl border-2 border-gold bg-paper-2 p-4">
          <span className="font-semibold">Some marks are still missing.</span> You can confirm anyway, but the points may change once everyone is marked by both directors.
        </p>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {chosen.map((a) => {
          const top = ranked(list, a.by).filter((r) => r.place <= 3);
          const other = a.rep && !top.some((r) => r.x.rep.id === a.rep!.id) ? a.rep.id : "";
          const also = a.rep ? chosen.filter((o) => o.by !== a.by && o.rep?.id === a.rep!.id).map((o) => o.name) : [];
          const choose = (id: string | null) => void run(() => pickAward(a.by, id));
          return (
            <section key={a.by} className={`rounded-2xl border-2 bg-white/50 p-4 sm:p-5 ${a.rep ? "border-laurel" : "hairline"}`}>
              <h2 className="display text-3xl">{a.name}</h2>
              <p className="mt-1 text-ink-2">{a.by === "total" ? `Points: all four criteria, out of ${FULL}` : `Points: ${label(a.by)}, out of ${MAX_MARK}`}</p>
              <div role="group" aria-label={`Winner of ${a.name}`} className="mt-4 space-y-2">
                {top.map((r) => {
                  const on = a.rep?.id === r.x.rep.id;
                  return (
                    <button
                      key={r.x.rep.id}
                      type="button"
                      disabled={busy}
                      aria-pressed={on}
                      onClick={() => choose(on ? null : r.x.rep.id)}
                      className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left ${on ? "border-laurel bg-laurel text-paper" : "border-ink/15 bg-white/60 hover:border-laurel"}`}
                    >
                      <span className={`display w-6 shrink-0 text-xl ${on ? "" : "text-ink-2"}`}>{r.place}</span>
                      <span className="min-w-0 flex-1 leading-snug">
                        <span className="block font-semibold">{r.x.rep.name}</span>
                        <span className={`block text-[0.95rem] ${on ? "text-paper/85" : "text-ink-2"}`}>{r.x.rep.allocation}</span>
                      </span>
                      <span className="shrink-0 text-right leading-snug">
                        {on && <span className="block text-sm font-semibold">Winner</span>}
                        <span className="font-semibold tabular-nums">{show(r.value)}</span>
                      </span>
                    </button>
                  );
                })}
                {top.length === 0 && <p className="text-ink-2">Nobody has points for this yet.</p>}
              </div>
              <label className="mt-4 block font-semibold">
                Or choose someone else
                <select
                  value={other}
                  disabled={busy}
                  onChange={(e) => choose(e.target.value || null)}
                  className={`mt-1 block h-12 w-full rounded-xl border-2 px-3 text-base font-medium focus:border-laurel focus:outline-none ${other ? "border-laurel bg-laurel/15" : "border-ink/20 bg-white/70"}`}
                >
                  <option value="">{a.rep && !other ? "Chosen above" : "Nobody else"}</option>
                  {a.rep && !a.rep.active && <option value={a.rep.id}>{a.rep.name} (not attending)</option>}
                  {reps
                    .filter((r) => !top.some((t) => t.x.rep.id === r.id))
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                        {r.allocation && `, ${r.allocation}`}
                      </option>
                    ))}
                </select>
              </label>
              {a.rep && !a.rep.active && <p className="mt-3 font-semibold text-[#a3281b]">{a.rep.name} is marked as not attending. Choose someone else.</p>}
              {also.length > 0 && <p className="mt-3 text-ink-2">Also chosen for {also.join(" and ")}.</p>}
            </section>
          );
        })}
      </div>

      {problem}
      <div className="mt-8 rounded-2xl border-2 border-ink p-4 sm:p-6">
        <h2 className="display text-4xl">Final confirmation</h2>
        <ul className="mt-4 space-y-2">
          {chosen.map((a) => (
            <li key={a.by} className="flex flex-wrap justify-between gap-x-6 border-b-2 hairline pb-2">
              <span className="text-ink-2">{a.name}</span>
              <span className="font-semibold">{a.rep?.active ? a.rep.name : "Not chosen yet"}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          disabled={busy || missing > 0}
          onClick={() => void run(confirmAwards)}
          className="mt-5 h-14 w-full rounded-full bg-laurel px-8 text-lg font-semibold text-paper hover:bg-laurel-2 disabled:opacity-50 sm:w-auto"
        >
          {missing > 0 ? `${missing} ${missing === 1 ? "award" : "awards"} left to choose` : busy ? "Saving..." : "Confirm final awards"}
        </button>
      </div>
    </div>
  );
}

const label = (by: AwardKey) => criteria.find((c) => c.key === by)?.label ?? "Total";

/** The locked result. The secretariat sees this too. */
export function ConfirmedAwards({ s, council }: { s: State; council: string }) {
  const final = finalFor(s, council);
  if (!final) return null;
  const list = standings(s, council);
  const by = s.data!.people.find((p) => p.id === final.person)?.name;
  const when = new Date(final.at).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return (
    <section className="rounded-2xl border-2 border-laurel bg-white/50 p-4 sm:p-6">
      <h2 className="display text-4xl text-laurel">Final awards confirmed</h2>
      <p className="mt-1 text-ink-2">
        {by ? `By ${by}, ` : ""}
        {when}
      </p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {awards.map((a) => {
          const rep = winner(s, council, a.by);
          return (
            <li key={a.by} className="rounded-xl border-2 hairline bg-white/60 p-4">
              <p className="text-ink-2">{a.name}</p>
              <p className="mt-1 text-xl leading-snug font-semibold">{rep?.name ?? "Nobody"}</p>
              {rep?.allocation && <p className="text-ink-2">{rep.allocation}</p>}
              {rep && <p className="mt-2 text-[0.95rem] text-ink-2">{pointsNote(list, a.by, rep)}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Where the winner stood on points, so a different decision is plain to see. */
function pointsNote(list: ReturnType<typeof standings>, by: AwardKey, rep: Rep) {
  const x = list.find((o) => o.rep.id === rep.id);
  if (!x) return "Marked as not attending";
  const value = valueFor(x, by);
  if (value === null) return x.given.some((m) => markCount(m) > 0) ? "Not fully marked" : "No points given";
  const place = ranked(list, by).find((r) => r.x.rep.id === rep.id)?.place;
  return place === 1 ? `Highest points: ${show(value)}` : `${show(value)} points, place ${place}`;
}
