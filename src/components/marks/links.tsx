"use client";

import { useState } from "react";
import { newCode, readLinks, writeLinks, type Links, type Person } from "@/lib/marks";
import type { CouncilLook } from "./marks-app";

/** One personal link per director: make them all, then press send next to each name. */
export function SendLinks({ me, people, councils }: { me: string; people: Person[]; councils: CouncilLook[] }) {
  const [links, setLinks] = useState<Links>(() => readLinks(me));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const directors = people.filter((p) => p.role === "director");
  const without = directors.filter((p) => !p.hasCode && !links[p.id]);
  const made = directors.filter((p) => links[p.id]);
  const sent = made.filter((p) => links[p.id].sent).length;

  const abbr = (p: Person) => councils.find((c) => c.slug === p.council)?.abbr;
  const url = (p: Person) => `${window.location.origin}/directors#${links[p.id].code}`;
  const message = (p: Person) =>
    `Hi ${p.name}, this is your personal link to mark ${abbr(p)} at NMMILE'26:\n${url(p)}\nTap it and your council opens. Marks save by themselves. Please don't share it.`;

  const keep = (id: string, link: Links[string]) => {
    // the stored copy first, so links made in another tab are not dropped
    const next = { ...readLinks(me), [id]: link };
    writeLinks(me, next);
    setLinks((shown) => ({ ...shown, ...next }));
  };
  const make = async (list: Person[]) => {
    setBusy(true);
    setError(null);
    setCopied(null);
    for (const p of list) {
      const r = await newCode(p.id);
      if (!r.code) {
        setError(`${r.error ?? "That did not work."} Links made so far are kept.`);
        break;
      }
      keep(p.id, { code: r.code, sent: false });
    }
    setBusy(false);
  };
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      window.prompt("Copy this:", text);
    }
    setCopied(id);
  };
  const markSent = (p: Person) => keep(p.id, { ...links[p.id], sent: true });

  return (
    <div className="mt-8">
      <ol className="max-w-2xl list-decimal space-y-1.5 pl-7 text-lg">
        <li>Make the links. Every director gets their own.</li>
        <li>Press WhatsApp next to a name and pick that person, or copy the message and send it any other way.</li>
        <li>They tap the link and their council opens. Nothing to type.</li>
      </ol>
      {error && (
        <p role="alert" className="mt-4 font-semibold text-[#a3281b]">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {(busy || without.length > 0) && (
          <button type="button" disabled={busy} onClick={() => void make(without)} className="h-14 rounded-full bg-laurel px-7 text-lg font-semibold text-paper hover:bg-laurel-2 disabled:opacity-50">
            {busy ? "Making links..." : `Make ${without.length} ${without.length === 1 ? "link" : "links"}`}
          </button>
        )}
        {made.length > 0 && !busy && (
          <>
            <p className="text-lg" role="status">
              <span className="display text-4xl text-laurel">{sent}</span> of {made.length} sent
            </p>
            <button
              type="button"
              onClick={() => void copy("all", made.map((p) => `${abbr(p)}, ${p.name}: ${url(p)}`).join("\n"))}
              className="h-11 rounded-full border-2 border-ink/25 px-5 font-semibold hover:border-ink"
            >
              {copied === "all" ? "Copied" : "Copy the whole list"}
            </button>
          </>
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
                  const link = links[p.id];
                  const has = p.hasCode || !!link;
                  return (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <span>
                        <span className="block font-semibold">{p.name}</span>
                        <span className={link?.sent ? "font-medium text-laurel" : "text-ink-2"}>
                          {link ? (link.sent ? "Sent" : "Ready to send") : has ? "Link made on another device" : "No link yet"}
                        </span>
                      </span>
                      <span className="flex flex-wrap gap-2">
                        {link && (
                          <>
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent(message(p))}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => markSent(p)}
                              className="inline-flex h-11 items-center rounded-full bg-laurel px-4 font-semibold text-paper hover:bg-laurel-2"
                            >
                              WhatsApp
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                void copy(p.id, message(p));
                                markSent(p);
                              }}
                              className="h-11 rounded-full border-2 border-ink/25 px-4 font-semibold hover:border-ink"
                            >
                              {copied === p.id ? "Copied" : "Copy"}
                            </button>
                          </>
                        )}
                        {has && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              if (window.confirm(`Make a new link for ${p.name}? Their current link stops working. Their marks are kept.`)) void make([p]);
                            }}
                            className="h-11 px-2 font-semibold underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink disabled:opacity-50"
                          >
                            New link
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-6 max-w-2xl text-ink-2">
        The links stay on this device until you sign out. If a director loses theirs, press New link: the old one stops working and no marks are lost.
      </p>
    </div>
  );
}
