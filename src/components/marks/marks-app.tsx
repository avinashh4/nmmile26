"use client";

import Image from "next/image";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Container } from "@/components/ui";
import { codeInLink, getServerState, getState, signIn, signOut, subscribe, type State } from "@/lib/marks";
import { FinalAwards } from "./final-awards";
import { Organiser } from "./organiser";
import { Ranking } from "./ranking";
import { ScoreSheet } from "./score-sheet";
import { Tabs } from "./tabs";

export type CouncilLook = { slug: string; abbr: string; color: string; logo?: string };

/** Sign-in, then the marking sheet for a director or the results for the secretariat. */
export function MarksApp({ councils }: { councils: CouncilLook[] }) {
  const s = useSyncExternalStore(subscribe, getState, getServerState);

  if (!s.ready)
    return (
      <Container className="min-h-[70vh] pt-16">
        <p className="text-ink-2">Opening...</p>
      </Container>
    );
  if (!s.session) return <SignIn notice={s.notice} />;
  if (!s.data)
    return (
      <Container className="min-h-[70vh] pt-16">
        <p className="display text-5xl">{s.status === "offline" ? "No connection." : "Opening your council..."}</p>
        {s.status === "offline" && <p className="mt-4 text-lg text-ink-2">Check the wifi. This page keeps trying by itself.</p>}
        <button type="button" onClick={() => void signOut()} className="mt-8 font-semibold underline decoration-laurel decoration-2 underline-offset-4">
          Use a different code
        </button>
      </Container>
    );
  return s.data.me.role === "organiser" ? <Organiser s={s} councils={councils} /> : <Director s={s} councils={councils} />;
}

function SignIn({ notice }: { notice: string | null }) {
  const [code, setCode] = useState(() => codeInLink() ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setError(await signIn(code));
    setBusy(false);
  };

  return (
    <Container className="min-h-[70vh] pt-10 pb-16 sm:pt-20">
      <div className="max-w-xl">
        <h1 className="display text-[clamp(3.2rem,12vw,7rem)]">
          Directors&rsquo; <span className="text-laurel">desk.</span>
        </h1>
        <p className="mt-5 text-lg text-ink-2">Mark the representatives in your council. Tap the link the secretariat sent you, or type your code here.</p>
        {notice && (
          <p role="status" className="mt-6 rounded-xl border-2 border-gold bg-paper-2 p-4 font-medium">
            {notice}
          </p>
        )}
        <form onSubmit={go} className="mt-8">
          <label htmlFor="code" className="font-semibold">
            Your code
          </label>
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="XXXX-XXXX"
            aria-describedby={error ? "code-error" : undefined}
            aria-invalid={!!error}
            className="display mt-2 block h-20 w-full rounded-2xl border-2 border-ink/25 bg-white/60 px-5 text-4xl tracking-wider uppercase placeholder:text-ink/25 focus:border-laurel focus:outline-none"
          />
          {error && (
            <p id="code-error" role="alert" className="mt-3 font-semibold text-[#a3281b]">
              {error}
            </p>
          )}
          <button
            disabled={busy || code.trim().length < 4}
            className="mt-5 h-14 w-full rounded-full bg-laurel px-8 text-lg font-semibold text-paper transition-colors hover:bg-laurel-2 disabled:opacity-50 sm:w-auto"
          >
            {busy ? "Checking..." : "Open my council"}
          </button>
        </form>
      </div>
    </Container>
  );
}

function Director({ s, councils }: { s: State; councils: CouncilLook[] }) {
  const [tab, setTab] = useState<"mark" | "ranking" | "awards">("mark");
  const me = s.data!.me;
  const council = councils.find((c) => c.slug === me.council) ?? { slug: me.council ?? "", abbr: (me.council ?? "").toUpperCase(), color: "#4e6634" };

  return (
    <>
      <div className="text-paper" style={{ background: council.color }}>
        <Container className="flex items-center gap-4 py-5">
          {council.logo && (
            <span className="relative size-14 shrink-0 overflow-hidden rounded-full ring-2 ring-paper/90">
              <Image src={council.logo} alt="" fill sizes="56px" className="object-cover" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="display text-4xl sm:text-5xl">{council.abbr}</h1>
            <p className="mt-1 truncate text-paper/85">{me.name}, Director</p>
          </div>
          <button type="button" onClick={() => void signOut()} className="h-11 shrink-0 rounded-full border-2 border-paper/40 px-4 font-semibold hover:bg-paper hover:text-ink">
            Sign out
          </button>
        </Container>
      </div>
      <Container className="min-h-[70vh] pt-6">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: "mark", label: "Mark" },
            { key: "ranking", label: "Ranking" },
            { key: "awards", label: "Final awards" },
          ]}
        />
        {tab === "mark" ? (
          <ScoreSheet s={s} council={council.slug} />
        ) : tab === "awards" ? (
          <FinalAwards s={s} council={council.slug} />
        ) : (
          <div className="pt-6 pb-10">
            <Ranking s={s} council={council.slug} />
          </div>
        )}
      </Container>
      <SaveBar s={s} council={council.slug} />
    </>
  );
}

function SaveBar({ s, council }: { s: State; council: string }) {
  const reps = s.data!.reps.filter((r) => r.council === council && r.active);
  const unsent = Object.keys(s.pending).length;
  const changes = `${unsent} ${unsent === 1 ? "change" : "changes"}`;
  const text =
    s.status === "offline"
      ? unsent
        ? `No connection. ${changes} kept on this device, sending soon.`
        : "No connection. Marks will be kept on this device."
      : unsent
        ? "Saving..."
        : "All marks saved";
  return (
    <div className="sticky bottom-0 z-40 border-t-2 hairline bg-paper/95 backdrop-blur-sm">
      {s.notice && (
        <p role="alert" className="bg-gold px-4 py-2 text-center font-semibold">
          {s.notice}
        </p>
      )}
      <Container className="flex min-h-12 items-center gap-3 py-2 text-[0.95rem] font-medium">
        <span className={`size-2.5 shrink-0 rounded-full ${s.status === "offline" ? "bg-[#a3281b]" : unsent ? "bg-gold" : "bg-laurel"}`} aria-hidden />
        <span role="status">{text}</span>
        <span className="ml-auto shrink-0 text-ink-2 tabular-nums">{reps.length} in council</span>
      </Container>
    </div>
  );
}
