import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";
import { NotConnected } from "../not-connected";

export const metadata: Metadata = { title: "Anmelden" };

export default function LoginPage() {
  if (!isSupabaseConfigured) return <NotConnected />;
  return (
    <div className="mx-auto max-w-[24rem] pt-10">
      <h1 className="text-h2">Anmelden</h1>
      <p className="text-muted mt-4">Termine, Preise, Neuigkeiten: alles an einem Ort.</p>
      <LoginForm />
    </div>
  );
}
