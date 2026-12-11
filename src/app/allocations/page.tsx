import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FindMe } from "@/components/find-me";
import { PdfViewer } from "@/components/pdf-viewer";
import { Container, PageHead } from "@/components/ui";
import { councils } from "@/content/councils";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Allocations" };

/** Every council's allocations in one PDF, plus a shortcut to each council's own PDF. */
export default function AllocationsPage() {
  const pdf = site.allocations;
  const released = councils.filter((c) => c.allocations);

  return (
    <>
      <PageHead
        clause="Allocations"
        title={
          <>
            Who&rsquo;s in <span className="text-laurel">the room.</span>
          </>
        }
        lede={pdf ? "Type your name to see where you sit, or open the full list below." : undefined}
      />

      <Container>
        {released.length > 0 && (
          <div className="fade-up mb-14" style={{ ["--d" as string]: "0.35s" }}>
            <FindMe councils={released.map(({ slug, abbr, name, color, logo, guideUrl }) => ({ slug, abbr, name, color, logo, guideUrl }))} />
          </div>
        )}

        {released.length > 0 && (
          <div className="fade-up mb-14" style={{ ["--d" as string]: "0.45s" }}>
            <p className="text-sm font-semibold text-ink-3">Just your council</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {released.map((c) => (
                <Link
                  key={c.slug}
                  href={`/councils/${c.slug}/allocations`}
                  className="group inline-flex h-12 items-center gap-2.5 rounded-full py-1 pr-5 pl-1 font-semibold text-paper transition-transform hover:-translate-y-0.5"
                  style={{ background: c.color }}
                >
                  {c.logo ? (
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-paper/90">
                      <Image src={c.logo} alt="" fill sizes="40px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="w-3" />
                  )}
                  {c.abbr}
                </Link>
              ))}
            </div>
          </div>
        )}

        {pdf ? (
          <div className="fade-up" style={{ ["--d" as string]: "0.6s" }}>
            <PdfViewer src={pdf} fileName={`${site.shortName}${site.edition.replace("'", "")}-allocations.pdf`} label="All council allocations PDF" />
          </div>
        ) : (
          <div className="fade-up rounded-2xl border-2 border-dashed hairline p-10" style={{ ["--d" as string]: "0.6s" }}>
            <span className="stamp text-laurel">Not yet released</span>
            <p className="display mt-6 text-4xl sm:text-5xl">Allocations will be published here.</p>
            <p className="mt-4 text-lg text-ink-2">
              Follow{" "}
              <a href={site.instagram} target="_blank" rel="noreferrer" className="font-semibold text-ink underline decoration-laurel decoration-2 underline-offset-4">
                @nmmile.bh
              </a>{" "}
              on Instagram to hear the moment they&rsquo;re out.
            </p>
          </div>
        )}

        <p className="mt-16 text-ink-2">
          Question about your allocation?{" "}
          <Link href="/contact" className="font-semibold text-ink underline decoration-laurel decoration-2 underline-offset-4">
            Contact the secretariat
          </Link>
          .
        </p>
      </Container>
    </>
  );
}
