import type { Metadata } from "next";
import Image from "next/image";
import { Container, PageHead } from "@/components/ui";
import { gallery, galleryDrive } from "@/content/gallery";

export const metadata: Metadata = { title: "Gallery" };

const tilts = [-2, 1.5, -1, 2.2, -1.6, 1];

function DriveButton() {
  return (
    <a
      href={galleryDrive}
      target="_blank"
      rel="noreferrer"
      className="group inline-flex h-12 items-center gap-2 rounded-full bg-laurel px-6 font-semibold text-paper shadow-[inset_0_-3px_0_rgb(0_0_0/.2)] transition-colors hover:bg-laurel-2"
    >
      See all the photos
      <span className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
    </a>
  );
}

export default function GalleryPage() {
  return (
    <>
      <PageHead
        clause="Gallery"
        title={
          <>
            From the <span className="text-laurel">floor.</span>
          </>
        }
        lede="A few favourites from NMMILE'26. Every photo from every council is in the press drive."
      />
      <Container>
        <div
          className="fade-up mb-14 flex flex-wrap items-center justify-between gap-6 rounded-2xl border-2 hairline bg-paper-2/60 p-5 sm:p-6"
          style={{ ["--d" as string]: "0.45s" }}
        >
          <p className="text-ink-2">
            <span className="font-semibold text-ink">NMMILE Press Drive.</span> Ceremonies, all 11 councils, food and more.
            Opens in Google Drive.
          </p>
          <DriveButton />
        </div>

        <div className="columns-1 gap-8 sm:columns-2 lg:columns-3">
          {gallery.map((g, i) => (
            <figure
              key={i}
              className="reveal mb-10 break-inside-avoid bg-[#fbf8f1] p-3 pb-4 shadow-[0_18px_30px_-20px_rgb(27_26_23/.5)]"
              style={{ transform: `rotate(${tilts[i % tilts.length]}deg)` }}
            >
              <Image
                src={g.src}
                alt={g.caption}
                width={g.w}
                height={g.h}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-auto w-full bg-paper-3"
              />
              <figcaption className="display mt-3 text-2xl">{g.caption}</figcaption>
            </figure>
          ))}
        </div>

        <div className="reveal mt-6 rounded-3xl bg-ink p-8 text-paper sm:p-12">
          <p className="display text-[clamp(2.4rem,6vw,4.5rem)] leading-none">
            That&rsquo;s just the <span className="text-gold">highlights.</span>
          </p>
          <p className="mt-4 max-w-xl text-lg text-paper/70">Find yourself in committee, at lunch or on stage. The full set is in the press drive.</p>
          <div className="mt-8">
            <DriveButton />
          </div>
        </div>
      </Container>
    </>
  );
}
