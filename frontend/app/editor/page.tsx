"use client";

import { marked } from "marked";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import NdaCreator from "@/components/NdaCreator";

/** Documents that have a dedicated structured editor instead of raw markdown. */
const NDA_DOC = "Mutual-NDA.md";

/**
 * Markdown editor with live preview. The template to open is passed as a `doc`
 * query param (e.g. /editor/?doc=psa.md), which avoids dynamic routes under the
 * static export. Editing is local-only for now; saving arrives in a later
 * ticket.
 */
function Editor() {
  const router = useRouter();
  const params = useSearchParams();
  const doc = params.get("doc") ?? "";

  const [ready, setReady] = useState(false);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionStorage.getItem("prelegal_signed_in") !== "true") {
      router.replace("/");
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!ready || !doc) return;
    setLoading(true);
    fetch(`/api/templates/${encodeURIComponent(doc)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((body) => setContent(body.content))
      .catch(() => setContent("# Template not found"))
      .finally(() => setLoading(false));
  }, [ready, doc]);

  const previewHtml = useMemo(() => marked.parse(content) as string, [content]);

  if (!ready) return null;

  if (doc === NDA_DOC) return <NdaCreator />;

  return (
    <div className="platform">
      <header className="topbar">
        <Link href="/platform/" className="back-link">
          &larr; Back to documents
        </Link>
        <span className="editor-doc">{doc}</span>
      </header>

      <div className="editor-split">
        <textarea
          className="editor-input"
          value={loading ? "Loading..." : content}
          onChange={(e) => setContent(e.target.value)}
          spellCheck={false}
        />
        <div
          className="editor-preview"
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />
      </div>
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={null}>
      <Editor />
    </Suspense>
  );
}
