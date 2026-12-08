"use client";

import { useEffect, useState } from "react";
import { Announcement } from "./announcement";

/** Demo: Hinweis aus der Demo-Verwaltung (localStorage) auf der Website zeigen, nur in diesem Browser. */
export function DemoAnnouncement() {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("liwa-demo-admin-v1") ?? "null") as {
        announcement?: { text: string; active: boolean };
      } | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Wert liegt im Browser
      if (s?.announcement?.active && s.announcement.text) setText(s.announcement.text);
    } catch {}
  }, []);
  return text ? <Announcement text={text} /> : null;
}
