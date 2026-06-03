"use client";

import { useState } from "react";
import DownloadPdfButton from "@/components/DownloadPdfButton";
import NdaForm from "@/components/NdaForm";
import NdaPreview from "@/components/NdaPreview";
import { defaultFormData, type NdaFormData } from "@/lib/nda";

export default function Home() {
  const [data, setData] = useState<NdaFormData>(defaultFormData);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <h1 className="text-lg font-bold">Mutual NDA Creator</h1>
            <p className="text-xs text-slate-500">
              Fill in the key terms, preview your agreement, and download it as a PDF.
            </p>
          </div>
          <DownloadPdfButton data={data} />
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-base font-semibold">Key information</h2>
          <NdaForm data={data} onChange={setData} />
        </section>

        <section className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Preview</h2>
            <span className="text-xs text-slate-500">Live — updates as you type</span>
          </div>
          <div className="max-h-[calc(100vh-12rem)] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
            <NdaPreview data={data} />
          </div>
        </section>
      </main>
    </div>
  );
}
