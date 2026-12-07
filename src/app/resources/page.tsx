import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container, PageHead } from "@/components/ui";
import { councils } from "@/content/councils";
import { resources, site } from "@/content/site";

export const metadata: Metadata = { title: "Resources" };

/** Every delegate document in one place: the two rulebooks, then shortcuts to study guides and allocations. */
export default function ResourcesPage() {
  const guides = councils.filter((c) => c.guideUrl);
  const noGuide = councils.filter((c) => !c.guideUrl);

  return (
    <>
      <PageHead
        clause="Delegate resources"
        title={
          <>
            Know the <span className="text-laurel">rules.</span>
          </>
        }
        lede="Everything you need before the gavel drops. Read the rules of procedure and code of conduct before the conference; they apply in every council."
      />

      <Container className="pb-24">
        <div className="grid gap-5 md:grid-cols-2">
          <Box n="01" tag="All councils" title="Rules of procedure" delay="0.45s">
            <p className="text-ink-2">Points, motions, voting and how debate runs in committee, including crisis procedure.</p>
            <DocButtons src={resources.rulesOfProcedure} fileName={`${site.shortName}26-rules-of-procedure.pdf`} />
          </Box>

          <Box n="02" tag="Everyone attending" title="Code of conduct" delay="0.55s">
            <p className="text-ink-2">How every delegate, chair and guest is expected to behave, and what happens if the rules are broken.</p>
            <DocButtons src={resources.codeOfConduct} fileName={`${site.shortName}26-code-of-conduct.pdf`} />
          </Box>

          <Box n="03" tag="Per council" title="Study guides" delay="0.65s">
            <p className="text-ink-2">Each council&rsquo;s background guide. Pick yours to open it.</p>
            {guides.length > 0 ? (
              <div className="mt-6 flex flex-wrap gap-2.5">
                {guides.map((c) => (
                  <a
                    key={c.slug}
                    href={c.guideUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-full py-1 pr-4 pl-1 text-sm font-semibold text-paper transition-transform hover:-translate-y-0.5"
                    style={{ background: c.color }}
                  >
                    {c.logo ? (
                      <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full ring-2 ring-paper/90">
                        <Image src={c.logo} alt="" fill sizes="32px" className="object-cover" />
                      </span>
                    ) : (
                      <span className="w-2" />
                    )}
                    {c.abbr}
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-6 font-semibold text-ink-3">Coming soon.</p>
            )}
            {guides.length > 0 && noGuide.length > 0 && (
              <p className="mt-4 text-sm text-ink-3">Coming soon: {noGuide.map((c) => c.abbr).join(", ")}.</p>
            )}
          </Box>

          <Box n="04" tag="Per council" title="Allocations" delay="0.75s">
            <p className="text-ink-2">Every council and the company each delegate represents, in one document or just yours.</p>
            <div className="mt-6">
              <Link
                href="/allocations"
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-semibold text-paper transition-colors hover:bg-laurel"
              >
                View allocations
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </Link>
            </div>
          </Box>
        </div>

        <p className="mt-16 text-ink-2">
          Question about the rules?{" "}
          <Link href="/contact" className="font-semibold text-ink underline decoration-laurel decoration-2 underline-offset-4">
            Contact the secretariat
          </Link>
          .
        </p>
      </Container>
    </>
  );
}

function Box({ n, tag, title, delay, children }: { n: string; tag: string; title: string; delay: string; children: ReactNode }) {
  return (
    <section className="fade-up flex flex-col rounded-3xl border-2 hairline bg-paper-2/60 p-6 sm:p-8" style={{ ["--d" as string]: delay }}>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-xs font-semibold tracking-wider text-laurel uppercase">{tag}</span>
        <span className="display text-3xl text-ink/15">{n}</span>
      </div>
      <h2 className="display mt-3 text-[clamp(2.2rem,4vw,3rem)]">{title}</h2>
      <div className="mt-3 flex flex-1 flex-col">{children}</div>
    </section>
  );
}

function DocButtons({ src, fileName }: { src: string | null; fileName: string }) {
  if (!src) return <p className="mt-6 font-semibold text-ink-3">Coming soon.</p>;
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-paper transition-colors hover:bg-laurel"
      >
        View
      </a>
      <a
        href={src}
        download={fileName}
        className="inline-flex h-12 items-center rounded-full border-2 border-ink px-6 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
      >
        Download PDF
      </a>
    </div>
  );
}
