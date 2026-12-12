// Everything the marking page needs: talking to the database, keeping unsaved marks
// safe on the device, and working out the rankings.
//
// A tap is written to this device first and sent straight after. If the wifi drops or the
// page is refreshed, the unsent marks are still here and go out on the next chance.

import { awards, criteria, MAX_MARK, type Criterion } from "@/content/marking";

// The publishable key only identifies the project. The database itself checks who is asking.
const API = process.env.NEXT_PUBLIC_MARKS_URL ?? "https://zxqjqlaseoivhmbevfyb.supabase.co";
const KEY = "sb_publishable_-cPhi3wYgdvQLHEsybqP2g_pHH_2wJl";

export type Field = Criterion | "note";
export type Person = { id: string; name: string; council: string | null; role: "director" | "organiser"; hasCode: boolean };
export type Rep = { id: string; council: string; n: number; name: string; allocation: string; active: boolean };
export type AwardKey = "total" | Criterion;
export type Mark = { rep: string; person: string; note: string } & Record<Criterion, number | null>;
type Awards = {
  awards: { council: string; award: AwardKey; rep: string; person: string }[];
  finals: { council: string; person: string; at: number }[]; // councils that have confirmed
};
type Data = {
  now: number;
  me: { id: string; name: string; role: "director" | "organiser"; council: string | null };
  people: Person[];
  reps: Rep[];
  marks: Mark[];
} & Partial<Awards>; // data kept on a device from before there were final awards has none
type Edit = { rep: string; field: Field; value: number | string | null; at: number };
type Session = { token: string; id: string };
export type State = {
  ready: boolean;
  session: Session | null;
  data: Data | null;
  pending: Record<string, Edit>;
  status: "saved" | "saving" | "offline";
  notice: string | null;
};

const K = { session: "nmmile-marks-session", data: "nmmile-marks-data", pending: (id: string) => `nmmile-marks-unsent-${id}`, links: (id: string) => `nmmile-marks-links-${id}` };

const read = <T,>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
};
const write = (key: string, value: unknown) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked or full: marks still save as long as the page stays open
  }
};

/** The database answered and said no. Anything else that goes wrong is treated as bad wifi. */
export class Refused extends Error {}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${API}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (res.ok) return body as T;
  if (res.status === 400) throw new Refused(body?.message ?? "refused");
  throw new Error(`HTTP ${res.status}`);
}

// ─── store ───

const empty: State = { ready: false, session: null, data: null, pending: {}, status: "saved", notice: null };
let state: State = empty;
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let offset = 0; // server clock minus this device's clock
let saves = 0; // counts finished saves, so a slow load cannot bring back older marks
let sending = false;
let wait = 0;
let timer: number | undefined;
let poll: number | undefined;

const onWake = () => {
  if (document.visibilityState === "visible" && state.session) {
    void flush();
    void load();
  }
};
// another tab on this device changed something
const onStorage = (e: StorageEvent) => {
  if (state.session && e.key === K.pending(state.session.id)) set({ pending: read<Record<string, Edit>>(e.key) ?? {} });
  if (e.key === K.session) start();
};

// A personal link carries the code after the #, the part browsers never send to the web server.
export const codeInLink = () => window.location.hash.match(/^#([0-9a-z]{4}-?[0-9a-z]{4})$/i)?.[1] ?? null;
const tidyLink = () => codeInLink() && window.history.replaceState(null, "", window.location.pathname);
let opening = false;

async function open() {
  const code = codeInLink();
  if (!code) return start();
  if (opening) return;
  opening = true;
  set({ ready: false });
  const problem = await signIn(code);
  opening = false;
  if (!problem) return;
  start();
  // someone already signed in here just carries on
  if (!state.session) set({ notice: problem });
}

function start() {
  const session = read<Session>(K.session);
  const data = session ? read<Data>(K.data) : null;
  set({
    ready: true,
    session,
    data: data && data.me.id === session?.id ? data : null,
    pending: session ? (read<Record<string, Edit>>(K.pending(session.id)) ?? {}) : {},
  });
  if (session) {
    void flush();
    void load();
  }
}

export function subscribe(cb: () => void) {
  if (listeners.size === 0) {
    queueMicrotask(open);
    window.addEventListener("hashchange", open);
    window.addEventListener("online", onWake);
    window.addEventListener("focus", onWake);
    window.addEventListener("storage", onStorage);
    poll = window.setInterval(() => document.visibilityState === "visible" && state.session && void load(), 20_000);
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) {
      window.removeEventListener("hashchange", open);
      window.removeEventListener("online", onWake);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(poll);
    }
  };
}
export const getState = () => state;
export const getServerState = () => empty;

function signedOut(notice: string | null) {
  write(K.session, null);
  write(K.data, null);
  // unsent marks stay on the device under that person's id and go out when they sign in again
  set({ session: null, data: null, pending: {}, status: "saved", notice });
}

const isSignedOut = (e: unknown) => e instanceof Refused && e.message === "signed_out";
const SIGN_IN_AGAIN = "Your sign-in has ended. Tap your link again or enter your code. Any unsent marks are still on this device.";

export async function load() {
  const { session } = state;
  if (!session) return;
  const before = saves;
  try {
    const data = await rpc<Data>("marks_load", { token: session.token });
    if (state.session?.token !== session.token) return;
    offset = data.now - Date.now();
    if (saves !== before) return; // something saved meanwhile, the next load will have it
    write(K.data, data);
    set({ data });
    if (state.status === "offline") void flush();
  } catch (e) {
    if (state.session?.token !== session.token) return;
    if (isSignedOut(e)) signedOut(SIGN_IN_AGAIN);
    else if (!(e instanceof Refused)) set({ status: "offline" });
  }
}

export async function signIn(code: string): Promise<string | null> {
  try {
    const session = await rpc<Session>("marks_sign_in", { code });
    tidyLink();
    write(K.session, session);
    set({ notice: null });
    start();
    return null;
  } catch (e) {
    // on bad wifi the code stays in the link, so a refresh tries again
    if (e instanceof Refused) tidyLink();
    return e instanceof Refused
      ? "That code did not work. Check it and try again, or ask the secretariat for a new link."
      : "Could not reach the server. Check the wifi and try again.";
  }
}

export async function signOut() {
  const { session } = state;
  if (!session) return;
  await flush();
  if (state.session?.token !== session.token) return;
  const unsent = Object.keys(state.pending).length;
  if (unsent && !window.confirm(`${unsent} ${unsent === 1 ? "change has" : "changes have"} not been sent yet. Sign out and lose ${unsent === 1 ? "it" : "them"}?`)) return;
  write(K.pending(session.id), null);
  write(K.links(session.id), null);
  signedOut(null);
  rpc("marks_sign_out", { token: session.token }).catch(() => {});
}

/** Links the secretariat made on this device. Kept until they sign out, so closing the page loses nothing. */
export type Links = Record<string, { code: string; sent: boolean }>;
export const readLinks = (id: string) => read<Links>(K.links(id)) ?? {};
export const writeLinks = (id: string, links: Links) => write(K.links(id), links);

const keep = (id: string, change: (p: Record<string, Edit>) => void) => {
  // storage first: another tab may have added marks since
  const p = { ...state.pending, ...(read<Record<string, Edit>>(K.pending(id)) ?? {}) };
  change(p);
  write(K.pending(id), Object.keys(p).length ? p : null);
  return p;
};

export function edit(rep: string, field: Field, value: number | string | null) {
  const { session } = state;
  if (!session) return;
  const e: Edit = { rep, field, value, at: Date.now() + offset };
  set({ pending: keep(session.id, (p) => void (p[`${rep}:${field}`] = e)), status: state.status === "offline" ? "offline" : "saving" });
  // notes wait for a pause in typing, marks go almost at once
  schedule(field === "note" ? 900 : 250);
}

function schedule(ms: number) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void flush(), ms);
}

const applied = (data: Data, me: string, edits: Edit[]): Data => {
  const marks = new Map(data.marks.map((m) => [`${m.rep}:${m.person}`, m]));
  for (const e of edits) {
    const key = `${e.rep}:${me}`;
    const m = marks.get(key) ?? { rep: e.rep, person: me, note: "", leadership: null, speech: null, research: null, initiative: null };
    marks.set(key, { ...m, [e.field]: e.value });
  }
  return { ...data, marks: [...marks.values()] };
};

async function flush(): Promise<void> {
  const { session } = state;
  if (!session || sending) return;
  const batch = Object.entries(state.pending).slice(0, 200);
  if (batch.length === 0) {
    if (state.status !== "saved") set({ status: "saved" });
    return;
  }
  window.clearTimeout(timer);
  sending = true;
  const send = (edits: Edit[]) => rpc("marks_save", { token: session.token, edits });
  const done: [string, Edit][] = [];
  let refused = 0;
  try {
    try {
      await send(batch.map(([, e]) => e));
      done.push(...batch);
    } catch (e) {
      if (!(e instanceof Refused) || isSignedOut(e)) throw e;
      // one bad entry must not hold up the rest: send them one at a time
      for (const item of batch) {
        try {
          await send([item[1]]);
        } catch (err) {
          if (!(err instanceof Refused) || isSignedOut(err)) throw err;
          refused++;
        }
        done.push(item);
      }
    }
    wait = 0;
  } catch (e) {
    if (isSignedOut(e)) {
      sending = false;
      if (state.session?.token === session.token) signedOut(SIGN_IN_AGAIN);
      return;
    }
    wait = Math.min(wait ? wait * 2 : 2000, 20_000);
  }
  sending = false;
  if (state.session?.token !== session.token) return;
  if (done.length) {
    saves++;
    // keep anything that was changed again while this was on its way
    const pending = keep(session.id, (p) => {
      for (const [k, e] of done) if (p[k] && p[k].at === e.at && p[k].value === e.value) delete p[k];
    });
    const data = state.data && applied(state.data, session.id, done.map(([, e]) => e));
    if (data) write(K.data, data);
    set({ pending, data });
    if (refused) {
      set({ notice: `${refused} ${refused === 1 ? "change was" : "changes were"} refused by the server. Please check your marks.` });
      void load();
    }
  }
  if (wait) {
    set({ status: "offline" });
    schedule(wait);
  } else if (Object.keys(state.pending).length) {
    set({ status: "saving" });
    schedule(250);
  } else {
    set({ status: "saved" });
  }
}

const words: Record<string, string> = {
  not_allowed: "You can only change your own council.",
  name_needed: "A name is needed.",
  already_final: "Your co-director has just confirmed the awards. Press Change the awards if something is wrong.",
  awards_changed: "Your co-director has just changed a winner. Check the choices below, then confirm again.",
  awards_missing: "Choose a winner for all four awards first.",
};
const explain = (e: unknown) => (e instanceof Refused ? (words[e.message] ?? "That was refused. Refresh and try again.") : "Could not reach the server. Check the wifi and try again.");

/** Adds a representative (no id) or corrects one. Resolves to an error message, or null when done. */
export async function saveRep(r: { id: string | null; council: string; name: string; allocation: string; active: boolean }): Promise<string | null> {
  if (!state.session) return SIGN_IN_AGAIN;
  try {
    await rpc("marks_edit_rep", { token: state.session.token, rep_id: r.id, council_slug: r.council, rep_name: r.name, rep_allocation: r.allocation, rep_active: r.active });
    await load();
    return null;
  } catch (e) {
    return explain(e);
  }
}

export async function newCode(person: string): Promise<{ code?: string; error?: string }> {
  if (!state.session) return { error: SIGN_IN_AGAIN };
  try {
    return { code: await rpc<string>("marks_new_code", { token: state.session.token, person_id: person }) };
  } catch (e) {
    return { error: explain(e) };
  }
}

// ─── final awards ───

/** Runs one change to the awards and shows what the database now holds for this council. */
async function changeAwards(fn: string, args: Record<string, unknown>): Promise<string | null> {
  const { session } = state;
  if (!session) return SIGN_IN_AGAIN;
  try {
    const now = await rpc<Awards>(fn, { token: session.token, ...args });
    if (state.session?.token !== session.token || !state.data) return null;
    saves++; // a load that started before this must not bring the old choices back
    const data = { ...state.data, ...now };
    write(K.data, data);
    set({ data });
    return null;
  } catch (e) {
    if (isSignedOut(e)) {
      if (state.session?.token === session.token) signedOut(SIGN_IN_AGAIN);
      return SIGN_IN_AGAIN;
    }
    if (e instanceof Refused) await load();
    return explain(e);
  }
}

export const pickAward = (award: AwardKey, rep: string | null) => changeAwards("marks_pick_award", { award_key: award, rep_id: rep });
export const reopenAwards = () => changeAwards("marks_reopen_awards", {});
/** Sends the winners as shown on screen, so nobody confirms a choice they have not seen. */
export const confirmAwards = () =>
  changeAwards("marks_confirm_awards", { picks: Object.fromEntries((state.data?.awards ?? []).filter((a) => a.council === state.data?.me.council).map((a) => [a.award, a.rep])) });

export const finalFor = (s: State, council: string) => s.data?.finals?.find((f) => f.council === council) ?? null;
export const winner = (s: State, council: string, award: AwardKey): Rep | null => {
  const pick = s.data?.awards?.find((a) => a.council === council && a.award === award);
  return (pick && s.data?.reps.find((r) => r.id === pick.rep)) ?? null;
};

// ─── reading marks ───

/** The marks one director has given one representative, including taps not sent yet. */
export function myMark(s: State, rep: string): Mark {
  const me = s.session?.id ?? "";
  const base = s.data?.marks.find((m) => m.rep === rep && m.person === me);
  const m: Mark = base ? { ...base } : { rep, person: me, note: "", leadership: null, speech: null, research: null, initiative: null };
  for (const f of [...criteria.map((c) => c.key), "note"] as Field[]) {
    const e = s.pending[`${rep}:${f}`];
    if (e) Object.assign(m, { [f]: e.value });
  }
  return m;
}

export const markCount = (m: Mark) => criteria.filter((c) => m[c.key] !== null).length;
export const markTotal = (m: Mark) => criteria.reduce((sum, c) => sum + (m[c.key] ?? 0), 0);
export const FULL = criteria.length * MAX_MARK;

const round = (n: number) => Math.round(n * 100) / 100;
export const show = (n: number | null) => (n === null ? "" : String(round(n)));

export type Standing = {
  rep: Rep;
  avg: Record<Criterion, number | null>;
  total: number | null; // null until all four criteria have at least one mark
  given: (Mark & { by: string })[];
  finishedBy: number; // directors who have filled in all four
};

/** Averages the directors' marks for each active representative in a council. */
export function standings(s: State, council: string): Standing[] {
  if (!s.data) return [];
  const directors = s.data.people.filter((p) => p.role === "director" && p.council === council);
  return s.data.reps
    .filter((r) => r.council === council && r.active)
    .map((rep) => {
      const given = directors
        .map((d) => ({ ...(d.id === s.session?.id ? myMark(s, rep.id) : s.data!.marks.find((m) => m.rep === rep.id && m.person === d.id)), by: d.name }))
        .filter((m): m is Mark & { by: string } => m.rep !== undefined && (markCount(m as Mark) > 0 || !!m.note));
      const avg = Object.fromEntries(
        criteria.map((c) => {
          const v = given.map((m) => m[c.key]).filter((x): x is number => x !== null);
          return [c.key, v.length ? v.reduce((a, b) => a + b, 0) / v.length : null];
        }),
      ) as Record<Criterion, number | null>;
      const all = criteria.map((c) => avg[c.key]);
      return {
        rep,
        avg,
        given,
        total: all.includes(null) ? null : round(all.reduce<number>((a, b) => a + (b ?? 0), 0)),
        finishedBy: given.filter((m) => markCount(m) === criteria.length).length,
      };
    });
}

export const valueFor = (x: Standing, by: "total" | Criterion) => {
  const v = by === "total" ? x.total : x.avg[by];
  return v === null ? null : round(v);
};

/** Highest first, equal marks share a place. Anyone without that mark is left out. */
export function ranked(list: Standing[], by: "total" | Criterion): { place: number; value: number; x: Standing }[] {
  const rows = list.flatMap((x) => {
    const value = valueFor(x, by);
    return value === null ? [] : [{ x, value }];
  });
  rows.sort((a, b) => b.value - a.value || a.x.rep.n - b.x.rep.n);
  return rows.map((r) => ({ ...r, place: rows.findIndex((o) => o.value === r.value) + 1 }));
}

/** Everyone in finishing order, then those still missing marks. */
export function inOrder(list: Standing[]): { x: Standing; place: number | null }[] {
  return [...ranked(list, "total"), ...list.filter((x) => x.total === null).map((x) => ({ x, place: null }))];
}

// ─── spreadsheet export ───

// quoted, and anything a spreadsheet could read as a formula is made plain text
const cell = (v: string | number | null) => {
  if (v === null) return "";
  if (typeof v === "number") return String(v);
  return `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
};
const csv = (rows: (string | number | null)[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");

export function resultsCsv(s: State, councils: { slug: string; abbr: string }[]) {
  const rows: (string | number | null)[][] = [
    ["Council", "Place", "Representative", "Allocation", ...criteria.map((c) => `${c.label} (average /${MAX_MARK})`), `Total (/${FULL})`, "Directors finished", "Notes"],
  ];
  for (const c of councils) {
    for (const { x, place } of inOrder(standings(s, c.slug))) {
      rows.push([c.abbr, place, x.rep.name, x.rep.allocation, ...criteria.map((k) => valueFor(x, k.key)), x.total, x.finishedBy, x.given.filter((m) => m.note).map((m) => `${m.by}: ${m.note}`).join(" | ")]);
    }
  }
  return csv(rows);
}

export function awardsCsv(s: State, councils: { slug: string; abbr: string }[]) {
  const rows: (string | number | null)[][] = [["Council", "Award", "Place", "Representative", "Allocation", "Mark"]];
  for (const c of councils) {
    const list = standings(s, c.slug);
    for (const a of awards) for (const r of ranked(list, a.by).filter((o) => o.place <= 3)) rows.push([c.abbr, a.name, r.place, r.x.rep.name, r.x.rep.allocation, r.value]);
  }
  return csv(rows);
}

export function finalCsv(s: State, councils: { slug: string; abbr: string }[]) {
  const rows: (string | number | null)[][] = [["Council", "Award", "Winner", "Allocation", "Status", "Points", "Highest on points"]];
  for (const c of councils) {
    const list = standings(s, c.slug);
    const status = finalFor(s, c.slug) ? "Confirmed" : "Not confirmed yet";
    for (const a of awards) {
      const rep = winner(s, c.slug, a.by);
      const x = list.find((o) => o.rep.id === rep?.id);
      const top = ranked(list, a.by).filter((r) => r.place === 1);
      rows.push([c.abbr, a.name, rep?.name ?? "", rep?.allocation ?? "", status, x ? valueFor(x, a.by) : null, top.map((r) => r.x.rep.name).join(", ")]);
    }
  }
  return csv(rows);
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
