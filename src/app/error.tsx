"use client";

import { useEffect } from "react";
import { LogoMark } from "@/components/logo";
import { SALON } from "@/lib/site";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="container-page flex min-h-dvh flex-col items-center justify-center py-24 text-center">
      <LogoMark size={56} />
      <h1 className="text-h2 mt-10">
        Da ist etwas <em>schiefgegangen.</em>
      </h1>
      <p className="text-muted mt-6 max-w-[26rem]">
        Bitte versuchen Sie es noch einmal. Oder rufen Sie uns einfach an, wir helfen gern.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-gold">
          Erneut versuchen
        </button>
        <a href={SALON.phoneHref} className="btn btn-ghost">
          {SALON.phone}
        </a>
      </div>
    </main>
  );
}
