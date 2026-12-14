"use client";

import { useEffect, useRef, useState } from "react";

// Congratulations pop-up when EFN says a certified coach can become a freelancer ("ready").
// The card on the dashboard stays the permanent way in; this makes the moment obvious.
// "Not now" hides it for this browser session only, so it returns on a later visit until the
// coach starts onboarding (EFN then reports in_progress and the server stops rendering it).
const KEY = "eccp-freelancer-ready-dismissed";

export function FreelancerReadyWelcome({ firstName }: { firstName: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(KEY) !== "1") ref.current?.showModal();
  }, []);

  function notNow() {
    sessionStorage.setItem(KEY, "1");
    ref.current?.close();
  }

  return <dialog ref={ref} onCancel={notNow} aria-labelledby="freelancer-ready-title"
    className="m-auto w-[min(92vw,30rem)] rounded-2xl border border-border bg-card p-6 text-ink shadow-xl backdrop:bg-ink/50">
    <p className="text-xs font-black uppercase tracking-widest text-red-dark">You&apos;re certified</p>
    <h2 id="freelancer-ready-title" className="mt-2 text-xl font-bold tracking-tight">Congratulations, {firstName}!</h2>
    <p className="mt-3 text-sm text-muted">You&apos;ve completed your ECCP training. You can now become an Empowr freelancer, so you can accept paid shifts. It takes about five minutes.</p>
    <p className="mt-2 text-sm text-muted">If you&apos;re under 18, a parent or guardian gives their consent as part of it.</p>
    <form action="/api/onboarding/start" method="post" onSubmit={() => setStarting(true)} className="mt-6 flex flex-wrap gap-3">
      <button type="submit" disabled={starting}
        className="inline-flex min-h-11 items-center rounded-xl bg-blue px-4 py-2 text-sm font-bold text-white hover:bg-blue-dark disabled:opacity-60">
        {starting ? "Opening…" : "Start freelancer onboarding"}
      </button>
      <button type="button" onClick={notNow}
        className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 py-2 text-sm font-bold text-muted hover:bg-cream">
        Not now
      </button>
    </form>
  </dialog>;
}
