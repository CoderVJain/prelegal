"use client";

import { marked } from "marked";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import DownloadPdfButton from "@/components/DownloadPdfButton";
import NdaChat from "@/components/NdaChat";
import NdaPreview from "@/components/NdaPreview";
import { authFetch } from "@/lib/auth";
import { defaultFormData, type NdaFormData } from "@/lib/nda";

interface NdaCreatorProps {
  docFile: string;
  docName: string;
  /** Set when editing a previously saved document. */
  documentId?: number;
  initialData?: NdaFormData;
  initialTitle?: string;
}

type SaveState = "idle" | "saving" | "saved" | "error";

/** Drops a leading top-level heading so it does not duplicate the preview title. */
function stripLeadingHeading(markdown: string): string {
  return markdown.replace(/^\s*#\s.*\r?\n/, "");
}

/**
 * Document creator: a guided AI chat fills the shared Cover Page on the left
 * while the right panel previews the chosen document live. Drafts can be saved
 * to the user's account and reopened later. The same component serves every
 * catalog document; only the Standard Terms (loaded from the template) differ.
 */
export default function NdaCreator({
  docFile,
  docName,
  documentId,
  initialData,
  initialTitle,
}: NdaCreatorProps) {
  const [data, setData] = useState<NdaFormData>(initialData ?? defaultFormData);
  const [terms, setTerms] = useState("");
  const [title, setTitle] = useState(initialTitle ?? "");
  const [savedId, setSavedId] = useState<number | undefined>(documentId);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  useEffect(() => {
    fetch(`/api/templates/${encodeURIComponent(docFile)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((body) => setTerms(body.content))
      .catch(() => setTerms("Standard Terms are unavailable."));
  }, [docFile]);

  const termsHtml = useMemo(
    () => marked.parse(stripLeadingHeading(terms)) as string,
    [terms],
  );

  async function handleSave() {
    setSaveState("saving");
    const finalTitle = title.trim() || docName;
    const payload = {
      doc_file: docFile,
      doc_name: docName,
      title: finalTitle,
      data,
    };
    try {
      const res = savedId
        ? await authFetch(`/api/documents/${savedId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await authFetch("/api/documents", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      if (!res.ok) throw new Error();
      const body = await res.json();
      setSavedId(body.id);
      setTitle(finalTitle);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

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
              {docName} Creator
            </h1>
            <p className="text-sm text-brand-gray">
              Chat with the assistant, preview your agreement, and download it as
              a PDF.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setSaveState("idle");
              }}
              placeholder="Document name"
              className="w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy outline-none transition focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/25"
            />
            <button
              type="button"
              onClick={handleSave}
              disabled={saveState === "saving"}
              className="rounded-lg border border-brand-blue bg-white px-5 py-2.5 text-sm font-semibold text-brand-blue shadow-sm transition hover:bg-brand-blue hover:text-white disabled:opacity-60"
            >
              {saveState === "saving"
                ? "Saving…"
                : saveState === "saved"
                  ? "Saved ✓"
                  : savedId
                    ? "Update"
                    : "Save"}
            </button>
            <DownloadPdfButton docName={docName} />
          </div>
        </div>
        {saveState === "error" ? (
          <p className="px-8 pb-3 text-xs font-medium text-red-600">
            Could not save. Please try again.
          </p>
        ) : null}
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
          <NdaChat
            data={data}
            docName={docName}
            onChange={(next) => {
              setData(next);
              setSaveState("idle");
            }}
          />
        </section>

        {/* Right panel — live preview */}
        <section className="flex flex-col bg-slate-100 px-8 py-8 lg:overflow-y-auto">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold uppercase tracking-wide text-navy">
              Preview
            </h2>
            <span className="flex items-center gap-2 text-xs font-medium text-brand-gray">
              <span className="inline-block h-2 w-2 rounded-full bg-brand-blue" />
              Live — updates as you chat
            </span>
          </div>
          <NdaPreview data={data} docName={docName} standardTermsHtml={termsHtml} />
        </section>
      </main>
    </div>
  );
}
