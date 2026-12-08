import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";
import { NotConnected } from "../not-connected";

export default function LoginPage() {
  if (!isSupabaseConfigured) return <NotConnected />;
  return (
    <div className="mx-auto max-w-[24rem] pt-16">
      <h1 className="text-h2">Anmelden</h1>
      <p className="text-muted mt-4">Wir schicken Ihnen einen Link per E-Mail. Kein Passwort nötig.</p>
      <LoginForm />
    </div>
  );
}
