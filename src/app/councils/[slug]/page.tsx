import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { registerLink } from "@/lib/registration";
import { Letters } from "@/components/motion";
import { Clause, Container } from "@/components/ui";
import { councils, getCouncil } from "@/content/councils";
import { resources, site } from "@/content/site";

// every council is known at build time, so each page is fully prerendered
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return councils.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/councils/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCouncil(slug);
  return c ? { title: c.name ? `${c.abbr}: ${c.name}` : c.abbr, description: c.blurb ?? c.name } : {};
}

export default async function CouncilPage({ params }: PageProps<"/councils/[slug]">) {
  const { slug } = await params;
  const c = getCouncil(slug);
  if (!c) notFound();
  const i = councils.indexOf(c);
  const prev = councils[(i - 1 + councils.length) % councils.length];
  const next = councils[(i + 1) % councils.length];

  return (
    <>
      <section className="relative overflow-hidden text-paper" style={{ background: c.color }}>
        <div
          className="pointer-events-none absolute -right-[8vw] -bottom-[6vw] display text-[38vw] leading-none text-paper/10 select-none"
          aria-hidden
        >
          {c.abbr}
        </div>
        <Container className="relative pt-14 pb-24 sm:pt-20 sm:pb-32">
          <Link href="/councils" className="text-sm font-medium text-paper/70 hover:text-paper">
            ← All councils
          </Link>
          <div className="mt-10 grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <p className="font-medium text-paper/70">
                Council {String(i + 1).padStart(2, "0")} of {councils.length}
                {c.level && <span className="ml-3 rounded-full bg-paper px-3 py-1 text-sm font-semibold text-ink">{c.level} council</span>}
              </p>
              <h1 className="display mt-3 text-[clamp(4rem,13vw,11rem)] break-words">
                <Letters text={c.abbr} />
              </h1>
              {c.name && c.name !== c.abbr && (
                <p className="display fade-up mt-4 max-w-3xl text-[clamp(1.8rem,3.6vw,3rem)] leading-[1.02] text-paper/90" style={{ ["--d" as string]: "0.7s" }}>
                  {c.name}
                </p>
              )}
              {c.blurb && <p className="mt-6 max-w-xl text-xl text-paper/85">{c.blurb}</p>}
              {c.allocations && (
                <Link
                  href={`/councils/${c.slug}/allocations`}
                  className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-paper px-6 font-semibold text-ink shadow-[inset_0_-3px_0_rgb(0_0_0/.12)] transition-transform hover:-translate-y-0.5"
                >
                  View allocations
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
              )}
            </div>
            {c.logo && (
              <div className="relative order-first aspect-square w-40 overflow-hidden rounded-full ring-8 ring-paper/90 shadow-[0_30px_60px_-30px_rgb(0_0_0/.6)] sm:w-56 md:order-none md:w-72 lg:w-80">
                <Image src={c.logo} alt={`${c.abbr} logo`} fill priority sizes="(min-width: 1024px) 320px, (min-width: 768px) 288px, 224px" className="object-cover" />
              </div>
            )}
          </div>
        </Container>
      </section>
      <div className="perforated -mt-2" style={{ background: c.color }} />

      <Container className="grid gap-16 py-20 lg:grid-cols-[1.3fr_0.7fr]">
        <div>
          <Clause n="1">{c.agendaKind === "scenario" ? "Scenario" : "Agenda"}</Clause>
          {c.agenda.length ? (
            <ol className="mt-8 space-y-8">
              {c.agenda.map((a, k) => (
                <li key={a} className="border-b-2 hairline pb-8">
                  <span className="text-sm font-semibold" style={{ color: c.color }}>
                    {c.agendaKind === "scenario" ? "The scenario" : `Agenda ${k + 1}`}
                  </span>
                  <p className="display mt-2 text-[clamp(1.8rem,3.2vw,2.6rem)] leading-[1.05] text-balance">{a}</p>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-8 rounded-2xl border-2 border-dashed hairline p-10">
              <span className="stamp text-laurel">Under embargo</span>
              <p className="display mt-6 text-4xl sm:text-5xl">Topics will be released with the study guide.</p>
              <p className="mt-4 text-lg text-ink-2">
                Follow{" "}
                <a href={site.instagram} target="_blank" rel="noreferrer" className="font-semibold text-ink underline decoration-laurel decoration-2 underline-offset-4">
                  @nmmile.bh
                </a>{" "}
                on Instagram to hear first.
              </p>
            </div>
          )}

          <div className="mt-16">
            <Clause n="2">Study guide</Clause>
            {c.guideUrl ? (
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={c.guideUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-paper hover:bg-laurel"
                >
                  View study guide
                </a>
                <a
                  href={c.guideUrl}
                  download={`${c.abbr}-study-guide.pdf`}
                  className="inline-flex h-12 items-center rounded-full border-2 border-ink px-6 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
                >
                  Download PDF
                </a>
              </div>
            ) : (
              <p className="mt-6 text-lg text-ink-2">Not yet published.</p>
            )}
          </div>

          <div className="mt-16">
            <Clause n="3">Allocations</Clause>
            {c.allocations ? (
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/councils/${c.slug}/allocations`}
                  className="inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-paper hover:bg-laurel"
                >
                  View allocations
                </Link>
                <a
                  href={c.allocations}
                  download={`${c.abbr}-allocations.pdf`}
                  className="inline-flex h-12 items-center rounded-full border-2 border-ink px-6 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
                >
                  Download PDF
                </a>
              </div>
            ) : (
              <p className="mt-6 text-lg text-ink-2">Allocations coming soon.</p>
            )}
          </div>

          {(resources.rulesOfProcedure || resources.codeOfConduct) && (
            <div className="mt-16">
              <Clause n="4">Before you arrive</Clause>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl bg-ink p-5 text-paper sm:p-6">
                <p className="min-w-[14rem] flex-1 text-lg leading-snug">
                  Read the rules of procedure and code of conduct. They apply in every council.
                </p>
                <div className="flex flex-wrap gap-3">
                  {resources.rulesOfProcedure && (
                    <a
                      href={resources.rulesOfProcedure}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center rounded-full bg-[#d9b56a] px-5 font-semibold whitespace-nowrap text-ink transition-colors hover:bg-paper"
                    >
                      Rules of procedure
                    </a>
                  )}
                  {resources.codeOfConduct && (
                    <a
                      href={resources.codeOfConduct}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center rounded-full border-2 border-paper px-5 font-semibold whitespace-nowrap text-paper transition-colors hover:bg-paper hover:text-ink"
                    >
                      Code of conduct
                    </a>
                  )}
                </div>
              </div>
              <Link href="/resources" className="mt-3 inline-block text-sm font-semibold text-ink-2 underline decoration-laurel decoration-2 underline-offset-4 hover:text-ink">
                All delegate resources →
              </Link>
            </div>
          )}
        </div>

        <aside>
          <Clause n="5">Your chairs</Clause>
          <div className="mt-8 space-y-4">
            {(c.chairs.length ? c.chairs : [{ name: "To be announced", role: "Chair" }, { name: "To be announced", role: "Co-chair" }]).map(
              (ch, k) => (
                <div key={k} className="flex items-center gap-4 rounded-2xl bg-paper-2/70 p-4">
                  <div className="display grid h-14 w-14 place-items-center rounded-full text-2xl text-paper" style={{ background: c.color }}>
                    {ch.name === "To be announced" ? "?" : ch.name[0]}
                  </div>
                  <div>
                    <p className="font-semibold">{ch.name}</p>
                    <p className="text-sm text-ink-2">{ch.role}</p>
                  </div>
                </div>
              ),
            )}
          </div>
          {(() => {
            const link = registerLink("delegate");
            return (
              <a
                href={link.href}
                target={link.external ? "_blank" : undefined}
                rel="noreferrer"
                className="group mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-laurel px-6 font-semibold text-paper shadow-[inset_0_-3px_0_rgb(0_0_0/.2)] transition-colors hover:bg-laurel-2"
              >
                {link.open ? `Register for ${c.abbr}` : `Notify me when ${c.abbr} opens`}
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </a>
            );
          })()}
        </aside>
      </Container>

      <Container>
        <div className="grid gap-4 border-t-2 hairline pt-8 sm:grid-cols-2">
          <Link href={`/councils/${prev.slug}`} className="group">
            <p className="text-sm text-ink-3">Previous council</p>
            <p className="display text-4xl transition-colors group-hover:text-laurel">← {prev.abbr}</p>
          </Link>
          <Link href={`/councils/${next.slug}`} className="group sm:text-right">
            <p className="text-sm text-ink-3">Next council</p>
            <p className="display text-4xl transition-colors group-hover:text-laurel">{next.abbr} →</p>
          </Link>
        </div>
      </Container>
    </>
  );
}
