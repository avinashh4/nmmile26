import type { Metadata } from "next";
import { ScheduleSoon } from "@/components/schedule-soon";
import { Container, PageHead } from "@/components/ui";
import { itineraryPdf, schedule, site, type ScheduleKind } from "@/content/site";

export const metadata: Metadata = { title: "Schedule" };

// how each kind of slot looks on the timeline
const look: Record<ScheduleKind, { dot: string; title: string; label: string }> = {
  ceremony: { dot: "bg-laurel", title: "display text-4xl sm:text-5xl text-paper", label: "Ceremony" },
  session: { dot: "bg-laurel", title: "display text-3xl sm:text-4xl", label: "Council session" },
  meal: { dot: "bg-gold", title: "display text-2xl sm:text-3xl text-ink-2", label: "Meal" },
  break: { dot: "border-2 border-ink-3 bg-paper", title: "text-lg font-semibold text-ink-3", label: "Break" },
  logistics: { dot: "bg-ink", title: "display text-2xl sm:text-3xl", label: "Arrivals and departures" },
};
const legend: ScheduleKind[] = ["ceremony", "session", "meal", "break"];

export default function SchedulePage() {
  return (
    <>
      <PageHead
        clause="Schedule"
        title={
          <>
            Order <span className="text-laurel">of the day.</span>
          </>
        }
        lede={schedule.length ? "Two days, eleven councils, one gavel. Here is how both days run, from registration to the closing ceremony." : undefined}
      />

      {schedule.length === 0 && (
        <Container>
          <ScheduleSoon card="bg-paper-2/70" notch="bg-paper" />
        </Container>
      )}

      {schedule.length > 0 && (
        <Container className="pb-24">
          {/* download + key */}
          <div className="fade-up flex flex-wrap items-center justify-between gap-6 rounded-2xl border-2 hairline bg-paper-2/60 p-5 sm:p-6" style={{ ["--d" as string]: "0.45s" }}>
            {itineraryPdf ? (
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={itineraryPdf}
                  download={`${site.shortName}26-itinerary.pdf`}
                  className="group inline-flex h-12 items-center gap-2 rounded-full bg-laurel px-6 font-semibold text-paper shadow-[inset_0_-3px_0_rgb(0_0_0/.2)] transition-colors hover:bg-laurel-2"
                >
                  Download itinerary
                  <span className="transition-transform group-hover:translate-y-0.5">↓</span>
                </a>
                <a
                  href={itineraryPdf}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center rounded-full border-2 border-ink px-6 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
                >
                  View PDF
                </a>
              </div>
            ) : (
              <span />
            )}
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-2">
              {legend.map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <span className={k === "ceremony" ? "h-3 w-5 rounded-[4px] bg-laurel" : `h-3 w-3 rounded-full ${look[k].dot}`} />
                  {look[k].label}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-16 grid gap-16 lg:grid-cols-2 lg:gap-12">
            {schedule.map((d, di) => (
              <section key={d.day} className="reveal">
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b-2 hairline pb-5">
                  <div className="flex items-baseline gap-4">
                    <span className="display text-7xl text-laurel">{String(di + 1).padStart(2, "0")}</span>
                    <h2 className="display text-5xl">{d.day}</h2>
                  </div>
                  <span className="mb-2 rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-paper">{d.date}</span>
                </div>

                <ol className="relative mt-8 ml-3 border-l-2 border-dashed border-ink/20">
                  {d.items.map((it) => {
                    const l = look[it.kind];
                    const isCeremony = it.kind === "ceremony";
                    return (
                      <li key={it.time + it.what} className={`relative pl-8 ${it.kind === "break" ? "py-3" : "py-5"}`}>
                        <span
                          className={`absolute -left-[9px] h-4 w-4 rounded-full ring-4 ring-paper ${l.dot} ${isCeremony ? "top-12" : it.kind === "break" ? "top-5" : "top-7"}`}
                        />
                        {isCeremony ? (
                          <div className="rounded-2xl bg-laurel px-6 py-5 text-paper shadow-[inset_0_-4px_0_rgb(0_0_0/.18)]">
                            <div className="flex items-center justify-between gap-4">
                              <p className="text-sm font-semibold tabular-nums text-paper/75">{it.time}</p>
                              <span className="rounded-full bg-paper/15 px-3 py-0.5 text-xs font-semibold tracking-wider uppercase">Ceremony</span>
                            </div>
                            <p className={`mt-1 ${l.title}`}>{it.what}</p>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm font-semibold tabular-nums text-ink-3">{it.time}</p>
                            <p className={`mt-1 ${l.title}`}>{it.what}</p>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>

          <p className="mt-16 text-ink-2">
            Lunch runs in two batches each day. Your chairs will tell you which batch your council is in.
          </p>
        </Container>
      )}
    </>
  );
}
