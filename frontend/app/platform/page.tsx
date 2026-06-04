"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authFetch, clearSession, getEmail, getToken } from "@/lib/auth";

interface Template {
  name: string;
  description: string;
  file_name: string;
}

interface SavedDocument {
  id: number;
  doc_name: string;
  title: string;
  updated_at: string;
}

/** Formats the SQLite "YYYY-MM-DD HH:MM:SS" UTC timestamp as a friendly date. */
function formatUpdated(ts: string): string {
  const date = new Date(`${ts.replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return ts;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Authenticated home: the user's saved documents on top, then the catalog of
 * templates to start a new draft. Redirects to sign-in when no token is present.
 */
export default function PlatformPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [documents, setDocuments] = useState<SavedDocument[]>([]);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    setReady(true);
    setEmail(getEmail() ?? "");
    fetch("/api/catalog")
      .then((res) => res.json())
      .then(setTemplates)
      .catch(() => setTemplates([]));
    authFetch("/api/documents")
      .then((res) => {
        if (res.status === 401) {
          // Token outlived the database (rebuilt on restart); sign back in.
          clearSession();
          router.replace("/");
          return [];
        }
        return res.ok ? res.json() : [];
      })
      .then(setDocuments)
      .catch(() => setDocuments([]));
  }, [router]);

  function handleLogout() {
    clearSession();
    router.replace("/");
  }

  if (!ready) return null;

  return (
    <div className="min-h-screen bg-[#f5f7fa]">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="text-xl font-bold tracking-tight text-navy">
            Pre<span className="text-brand-yellow">legal</span>
          </div>
          <div className="flex items-center gap-4">
            {email ? (
              <span className="hidden text-sm text-brand-gray sm:inline">{email}</span>
            ) : null}
            <button
              onClick={handleLogout}
              className="rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        {documents.length > 0 ? (
          <section className="mb-12">
            <h2 className="mb-1 text-lg font-bold text-navy">Your documents</h2>
            <p className="mb-5 text-sm text-brand-gray">
              Pick up where you left off, or download a saved draft.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {documents.map((doc) => (
                <Link
                  key={doc.id}
                  href={`/editor/?id=${doc.id}`}
                  className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-blue hover:shadow-[0_8px_24px_rgba(3,33,71,0.1)]"
                >
                  <h3 className="font-semibold text-navy group-hover:text-brand-blue">
                    {doc.title || doc.doc_name}
                  </h3>
                  <p className="mt-1 text-xs text-brand-gray">{doc.doc_name}</p>
                  <p className="mt-3 text-xs text-slate-400">
                    Updated {formatUpdated(doc.updated_at)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <h1 className="mb-1 text-2xl font-bold text-navy">Start a new document</h1>
          <p className="mb-6 text-sm text-brand-gray">
            Choose a template and the AI assistant will guide you through drafting it.
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <Link
                key={template.file_name}
                href={`/editor/?doc=${encodeURIComponent(template.file_name)}`}
                className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-blue hover:shadow-[0_8px_24px_rgba(3,33,71,0.1)]"
              >
                <h2 className="font-semibold text-navy group-hover:text-brand-blue">
                  {template.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-brand-gray">
                  {template.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
