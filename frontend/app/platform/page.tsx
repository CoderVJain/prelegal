"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Template {
  name: string;
  description: string;
  file_name: string;
}

/**
 * Authenticated landing for the V1 foundation: a catalog placeholder listing
 * the available document types. The cards are non-functional for now; drafting
 * and chat arrive in later tickets. Redirects to login when the session flag is
 * missing.
 */
export default function PlatformPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);

  useEffect(() => {
    if (sessionStorage.getItem("prelegal_signed_in") !== "true") {
      router.replace("/");
      return;
    }
    setReady(true);
    fetch("/api/catalog")
      .then((res) => res.json())
      .then(setTemplates)
      .catch(() => setTemplates([]));
  }, [router]);

  function handleLogout() {
    sessionStorage.removeItem("prelegal_signed_in");
    router.replace("/");
  }

  if (!ready) return null;

  return (
    <div className="platform">
      <header className="topbar">
        <div className="brand-sm">
          Pre<span>legal</span>
        </div>
        <button className="logout-sm" onClick={handleLogout}>
          Log out
        </button>
      </header>

      <main className="platform-body">
        <h1>Choose a document to draft</h1>
        <p className="lead">
          Select a template and the AI assistant will guide you through drafting it.
        </p>

        <div className="catalog-grid">
          {templates.map((template) => (
            <Link
              key={template.file_name}
              href={`/editor/?doc=${encodeURIComponent(template.file_name)}`}
              className="doc-card"
            >
              <h2>{template.name}</h2>
              <p>{template.description}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
