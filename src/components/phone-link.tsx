"use client";

import { SALON } from "@/lib/site";
import { toast } from "./toast";

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback für ältere Browser / unsichere Kontexte
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

type Props = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> & {
  children?: React.ReactNode;
};

/**
 * Telefonnummer: Klick kopiert sie und zeigt "Nummer kopiert" mit einem Knopf "Anrufen".
 * Ohne JavaScript (oder mit Strg/Cmd-Klick) bleibt es ein normaler tel:-Link.
 */
export function PhoneLink({ children, ...rest }: Props) {
  return (
    <a
      href={SALON.phoneHref}
      title="Klicken zum Kopieren"
      aria-label={`${SALON.phone}, Nummer kopieren`}
      {...rest}
      onClick={async (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const ok = await copy(SALON.phone);
        toast(
          ok
            ? { title: "Nummer kopiert", detail: SALON.phone, action: { label: "Anrufen", href: SALON.phoneHref } }
            : { title: SALON.phone, detail: "Zum Anrufen tippen", action: { label: "Anrufen", href: SALON.phoneHref } },
        );
      }}
    >
      {children ?? SALON.phone}
    </a>
  );
}
