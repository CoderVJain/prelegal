"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import NdaCreator from "@/components/NdaCreator";

interface Template {
  name: string;
  file_name: string;
}

/** Trims the NDA's "(Standard Terms)" / "(Cover Page)" suffix for a clean title. */
function displayName(name: string): string {
  return name.replace(/\s*\((Standard Terms|Cover Page)\)$/, "");
}

/**
 * Document creator entry point. The template to draft is passed as a `doc`
 * query param (e.g. /editor/?doc=CSA.md), which avoids dynamic routes under the
 * static export. Every catalog document opens the same guided AI-chat creator.
 */
function Editor() {
  const router = useRouter();
  const params = useSearchParams();
  const doc = params.get("doc") ?? "";

  const [ready, setReady] = useState(false);
  const [docName, setDocName] = useState<string | null>(null);

  useEffect(() => {
    if (sessionStorage.getItem("prelegal_signed_in") !== "true") {
      router.replace("/");
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!ready || !doc) return;
    fetch("/api/catalog")
      .then((res) => res.json())
      .then((templates: Template[]) => {
        const match = templates.find((t) => t.file_name === doc);
        setDocName(match ? displayName(match.name) : "");
      })
      .catch(() => setDocName(""));
  }, [ready, doc]);

  if (!ready || docName === null) return null;

  if (!docName) {
    return (
      <div className="platform">
        <header className="topbar">
          <Link href="/platform/" className="back-link">
            &larr; Back to documents
          </Link>
        </header>
        <main className="platform-body">
          <h1>Document not found</h1>
          <p className="lead">Pick a document from the catalog to get started.</p>
        </main>
      </div>
    );
  }

  return <NdaCreator docFile={doc} docName={docName} />;
}

export default function EditorPage() {
  return (
    <Suspense fallback={null}>
      <Editor />
    </Suspense>
  );
}
