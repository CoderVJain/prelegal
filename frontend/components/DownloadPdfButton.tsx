"use client";

import { useState } from "react";
import { documentFileName, type NdaFormData } from "@/lib/nda";

export default function DownloadPdfButton({ data }: { data: NdaFormData }) {
  const [busy, setBusy] = useState(false);

  async function handleDownload() {
    setBusy(true);
    try {
      // Loaded lazily so @react-pdf/renderer is never pulled into the server
      // bundle or the initial client payload — it only ships when needed.
      const [{ pdf }, { default: NdaPdfDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./NdaPdfDocument"),
      ]);
      const blob = await pdf(<NdaPdfDocument data={data} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = documentFileName(data);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={busy}
      className="inline-flex items-center gap-2 rounded-lg bg-brand-purple px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {busy ? "Preparing PDF…" : "Download PDF"}
    </button>
  );
}
