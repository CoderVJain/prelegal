"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import NdaCreator from "@/components/NdaCreator";
import { authFetch, getToken } from "@/lib/auth";
import { defaultFormData, type NdaFormData } from "@/lib/nda";

interface Template {
  name: string;
  file_name: string;
}

/** Trims the NDA's "(Standard Terms)" / "(Cover Page)" suffix for a clean title. */
function displayName(name: string): string {
  return name.replace(/\s*\((Standard Terms|Cover Page)\)$/, "");
}

interface LoadedDoc {
  docFile: string;
  docName: string;
  documentId?: number;
  initialData: NdaFormData;
  initialTitle: string;
}

/**
 * Document creator entry point. Opens a new draft from a `doc` query param
 * (template file name) or reloads a saved one from an `id` query param. Both
 * routes feed the same guided AI-chat creator.
 */
function Editor() {
  const router = useRouter();
  const params = useSearchParams();
  const doc = params.get("doc") ?? "";
  const id = params.get("id") ?? "";

  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState<LoadedDoc | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!ready) return;

    if (id) {
      authFetch(`/api/documents/${id}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((body) =>
          setLoaded({
            docFile: body.doc_file,
            docName: body.doc_name,
            documentId: body.id,
            initialData: body.data as NdaFormData,
            initialTitle: body.title,
          }),
        )
        .catch(() => setNotFound(true));
      return;
    }

    if (doc) {
      fetch("/api/catalog")
        .then((res) => res.json())
        .then((templates: Template[]) => {
          const match = templates.find((t) => t.file_name === doc);
          if (!match) {
            setNotFound(true);
            return;
          }
          setLoaded({
            docFile: doc,
            docName: displayName(match.name),
            initialData: defaultFormData,
            initialTitle: "",
          });
        })
        .catch(() => setNotFound(true));
      return;
    }

    setNotFound(true);
  }, [ready, doc, id]);

  if (!ready) return null;

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#f5f7fa]">
        <header className="border-b border-slate-200 bg-white px-6 py-4">
          <Link
            href="/platform/"
            className="text-sm font-semibold text-brand-blue hover:underline"
          >
            &larr; Back to documents
          </Link>
        </header>
        <main className="mx-auto max-w-3xl px-6 py-16 text-center">
          <h1 className="text-2xl font-bold text-navy">Document not found</h1>
          <p className="mt-2 text-sm text-brand-gray">
            Pick a document from the catalog to get started.
          </p>
        </main>
      </div>
    );
  }

  if (!loaded) return null;

  return (
    <NdaCreator
      docFile={loaded.docFile}
      docName={loaded.docName}
      documentId={loaded.documentId}
      initialData={loaded.initialData}
      initialTitle={loaded.initialTitle}
    />
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={null}>
      <Editor />
    </Suspense>
  );
}
