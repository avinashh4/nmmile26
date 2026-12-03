/** A PDF shown inside the page, with Download and Open in new tab buttons above it. */
export function PdfViewer({ src, fileName, label }: { src: string; fileName: string; label: string }) {
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <a
          href={src}
          download={fileName}
          className="group inline-flex h-12 items-center gap-2 rounded-full bg-laurel px-6 font-semibold text-paper shadow-[inset_0_-3px_0_rgb(0_0_0/.2)] transition-colors hover:bg-laurel-2"
        >
          Download PDF
          <span className="transition-transform group-hover:translate-y-0.5">↓</span>
        </a>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-12 items-center rounded-full border-2 border-ink px-6 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
        >
          Open in new tab
        </a>
      </div>

      {/* in-page viewer; phones get the buttons above instead, as most mobile browsers cannot show a PDF inside a page */}
      <div className="mt-8 hidden overflow-hidden rounded-2xl border-2 hairline bg-paper-2 md:block">
        <object data={`${src}#toolbar=0&navpanes=0&view=FitH`} type="application/pdf" className="h-[85vh] w-full" aria-label={label}>
          <div className="p-10">
            <p className="display text-3xl">Your browser can&rsquo;t show the PDF here.</p>
            <p className="mt-3 text-lg text-ink-2">Use Download PDF or Open in new tab above.</p>
          </div>
        </object>
      </div>
      <p className="mt-6 text-ink-2 md:hidden">On a phone, tap Open in new tab to view the allocations, or Download PDF to save them.</p>
    </>
  );
}
