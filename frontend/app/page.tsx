"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Fake login screen for the V1 foundation. There is no authentication yet:
 * submitting simply marks the session as signed in and routes to the platform.
 */
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    sessionStorage.setItem("prelegal_signed_in", "true");
    router.push("/platform");
  }

  return (
    <main className="center-screen">
      <form className="card" onSubmit={handleSubmit}>
        <div className="brand">
          Pre<span>legal</span>
        </div>
        <p className="subtitle">Draft common legal agreements from templates.</p>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <button type="submit">Continue</button>
        <p className="note">Demo login &mdash; no account or password needed.</p>
      </form>
    </main>
  );
}
