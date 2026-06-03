"use client";

import { useState } from "react";
import Link from "next/link";
import DownloadPdfButton from "@/components/DownloadPdfButton";
import NdaChat from "@/components/NdaChat";
import NdaPreview from "@/components/NdaPreview";
import { defaultFormData, type NdaFormData } from "@/lib/nda";

/**
 * Mutual NDA Creator (from PL-3): fill in the key terms, preview the agreement
 * live, and download it as a PDF.
 */
export default function NdaCreator() {
  const [data, setData] = useState<NdaFormData>(defaultFormData);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fa] text-navy lg:h-screen lg:min-h-0">
      <header className="sticky top-0 z-10 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-4 px-8 py-4">
          <div className="flex flex-col gap-1">
            <Link
              href="/platform/"
              className="text-xs font-semibold text-brand-blue hover:underline"
            >
              &larr; Back to documents
            </Link>
            <h1 className="text-xl font-bold tracking-tight text-navy">
              Mutual NDA Creator
            </h1>
            <p className="text-sm text-brand-gray">
              Fill in the key terms, preview your agreement, and download it as a PDF.
            </p>
          </div>
          <DownloadPdfButton data={data} />
        </div>
      </header>

      <main className="grid grid-cols-1 lg:min-h-0 lg:flex-1 lg:grid-cols-[42%_58%] lg:overflow-hidden">
        {/* Left panel — AI chat */}
        <section className="flex min-h-0 flex-col border-slate-200 bg-white px-8 py-8 lg:border-r">
          <h2 className="text-base font-bold uppercase tracking-wide text-navy">
            Chat with the assistant
          </h2>
          <p className="mb-6 text-sm text-brand-gray">
            Answer a few questions and your agreement fills in on the right.
          </p>
          <NdaChat data={data} onChange={setData} />
        </section>

        {/* Right panel — live preview */}
        <section className="flex flex-col bg-slate-100 px-8 py-8 lg:overflow-y-auto">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold uppercase tracking-wide text-navy">
              Preview
            </h2>
            <span className="flex items-center gap-2 text-xs font-medium text-brand-gray">
              <span className="inline-block h-2 w-2 rounded-full bg-brand-blue" />
              Live — updates as you type
            </span>
          </div>
          <NdaPreview data={data} />
        </section>
      </main>
    </div>
  );
}
