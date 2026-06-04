"use client";

/**
 * Downloads the document as a PDF via the browser's print dialog ("Save as
 * PDF"). Printing the live preview keeps a single, faithful rendering for every
 * document type. The document title seeds the default file name.
 */
export default function DownloadPdfButton({ docName }: { docName: string }) {
  function handleDownload() {
    const previousTitle = document.title;
    document.title = docName;
    window.print();
    document.title = previousTitle;
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="inline-flex items-center gap-2 rounded-lg bg-brand-purple px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
    >
      Download PDF
    </button>
  );
}
