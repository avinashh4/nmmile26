import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PdfViewer } from "@/components/pdf-viewer";
import { Container } from "@/components/ui";
import { councils, getCouncil } from "@/content/councils";
import { site } from "@/content/site";

// one viewer page per council, prerendered at build time
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return councils.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/councils/[slug]/allocations">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCouncil(slug);
  return c ? { title: `${c.abbr} allocations` } : {};
}

/** A council's allocations PDF shown in the page, with download and open buttons. */
export default async function CouncilAllocationsPage({ params }: PageProps<"/councils/[slug]/allocations">) {
  const { slug } = await params;
  const c = getCouncil(slug);
  if (!c) notFound();
  const pdf = c.allocations;

  return (
    <>
      <section className="relative overflow-hidden text-paper" style={{ background: c.color }}>
        <Container className="relative pt-14 pb-16 sm:pt-20 sm:pb-20">
          <Link href={`/councils/${c.slug}`} className="text-sm font-medium text-paper/70 hover:text-paper">
            ← Back to {c.abbr}
          </Link>
          <div className="mt-8 flex items-center gap-6">
            {c.logo && (
              <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-full ring-4 ring-paper/90 sm:w-28">
                <Image src={c.logo} alt={`${c.abbr} logo`} fill sizes="112px" className="object-cover" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-medium text-paper/70">Allocations</p>
              <h1 className="display mt-1 text-[clamp(3rem,9vw,7rem)] break-words">{c.abbr}</h1>
            </div>
          </div>
        </Container>
      </section>
      <div className="perforated -mt-2" style={{ background: c.color }} />

      <Container className="py-16">
        {pdf ? (
          <>
            <PdfViewer src={pdf} fileName={`${c.abbr}-allocations.pdf`} label={`${c.abbr} allocations PDF`} />
            {site.allocations && (
              <p className="mt-10 text-ink-2">
                Looking for another council?{" "}
                <Link href="/allocations" className="font-semibold text-ink underline decoration-laurel decoration-2 underline-offset-4">
                  See every council&rsquo;s allocations
                </Link>
                .
              </p>
            )}
          </>
        ) : (
          <div className="rounded-2xl border-2 border-dashed hairline p-10">
            <span className="stamp text-laurel">Not yet released</span>
            <p className="display mt-6 text-4xl sm:text-5xl">{c.abbr} allocations will be published here.</p>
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
