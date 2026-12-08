"use client";

import { useParams } from "next/navigation";
import { DemoPostEditor } from "./demo-admin";

export function DemoPostEditorRoute() {
  const { id } = useParams<{ id: string }>();
  return <DemoPostEditor id={id} />;
}
