export function NotConnected() {
  return (
    <div className="pt-16">
      <h1 className="text-h2">Noch nicht verbunden</h1>
      <p className="text-muted mt-4 max-w-[32rem]">
        Die Terminverwaltung wird aktiv, sobald die Datenbank (Supabase) verbunden ist. Bis dahin läuft die
        Online-Buchung im Demo-Modus und speichert nichts.
      </p>
    </div>
  );
}
