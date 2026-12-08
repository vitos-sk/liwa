import { expect, test, type Page } from "@playwright/test";

async function openWidget(page: Page) {
  await page.goto("/");
  const widget = page.locator("#termin");
  await widget.getByRole("button", { name: /Termin wählen/ }).click();
  await expect(widget.getByRole("heading", { name: "Was darf es sein?" })).toBeVisible();
  return widget;
}

test("Widget startet zugeklappt und zeigt den nächsten freien Termin", async ({ page }) => {
  await page.goto("/");
  const widget = page.locator("#termin");
  await expect(widget.getByRole("button", { name: /Termin wählen/ })).toBeVisible();
  await expect(widget.getByText(/frei/)).toBeVisible();
  const api = await (await page.request.get("/api/availability")).json();
  expect(api.next).toMatchObject({ date: expect.any(String), time: expect.stringMatching(/^\d\d:\d\d$/) });
});

test("Termin in drei Schritten buchen (Demo-Modus) und verschieben", async ({ page }) => {
  const widget = await openWidget(page);

  await widget.getByRole("button", { name: /Herren/ }).click();
  const times = widget.getByRole("radiogroup", { name: "Uhrzeit" }).getByRole("radio");
  await expect(times.first()).toBeVisible();
  await times.first().click();

  await widget.getByLabel("Vor- und Nachname").fill("Max Muster");
  await widget.getByLabel("Telefon").fill("0761 123456");
  await page.waitForTimeout(2100); // Zeitfalle gegen Bots
  await widget.getByRole("button", { name: /Termin buchen ·/ }).click();

  await expect(widget.getByRole("heading", { name: /Bis bald, Max/ })).toBeVisible();
  await expect(widget.getByText("Design-Entwurf")).toBeVisible();

  // Verschieben über den Link
  await widget.getByRole("link", { name: "Verschieben oder stornieren" }).click();
  await expect(page.getByRole("heading", { name: "Ihr Termin" })).toBeVisible();
  await page.getByRole("button", { name: "Termin verschieben" }).click();
  await page.getByRole("radiogroup", { name: "Uhrzeit" }).getByRole("radio").first().click();
  await page.getByRole("button", { name: /Uhr verschieben$/ }).click();
  await expect(page.getByText("Verschoben.")).toBeVisible();
});

test("Zurück-Navigation behält den Ablauf", async ({ page }) => {
  const widget = await openWidget(page);
  await widget.getByRole("button", { name: /Damen/ }).click();
  await expect(widget.getByRole("heading", { name: "Wann passt es Ihnen?" })).toBeVisible();
  await widget.getByRole("button", { name: "Zurück" }).click();
  await expect(widget.getByRole("button", { name: /Balayage/ })).toBeVisible();
});

test("Warteliste: Eintragen mit E-Mail", async ({ page }) => {
  const widget = await openWidget(page);
  await widget.getByRole("button", { name: /Damen/ }).click();
  await widget.getByRole("button", { name: /Benachrichtigen lassen/ }).click();
  await widget.getByLabel("E-Mail").fill("test@example.com");
  await page.waitForTimeout(2100);
  await widget.getByRole("button", { name: "Benachrichtigen", exact: true }).click();
  await expect(widget.getByText(/Sie stehen auf der Warteliste/)).toBeVisible();
});

test("Preisliste öffnet das Widget mit der Leistung", async ({ page }) => {
  await page.goto("/");
  await page
    .locator("#leistungen")
    .getByRole("button", { name: /Balayage/ })
    .click();
  await expect(page.locator("#termin").getByText(/Balayage · 3 Std\./)).toBeVisible();
});

test("Telefonnummer wird kopiert", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.locator("#anfahrt a[href^='tel:']").first().click();
  await expect(page.getByRole("status").getByText("Nummer kopiert")).toBeVisible();
});

test("Verfügbarkeit-API validiert Eingaben", async ({ request }) => {
  expect((await request.get("/api/availability?date=xx&service=herren")).status()).toBe(400);
  expect((await request.get("/api/availability?date=2026-12-14&service=braut")).status()).toBe(400);
});

test("Erinnerungs-Cron ist ohne Secret gesperrt", async ({ request }) => {
  expect((await request.get("/api/cron/reminders")).status()).toBe(401);
});

test("SEO: LocalBusiness-Markup mit korrekter Adresse", async ({ page }) => {
  await page.goto("/");
  const json = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(json["@type"]).toBe("HairSalon");
  expect(json.address.streetAddress).toBe("Zähringer Str. 36");
  expect(json.telephone).toBe("+49 761 48981193");
});

test("Demo-Verwaltung: Anmelden, Website-Buchung erscheint, Preis ändern", async ({ page }) => {
  // Buchung auf der Website
  await page.goto("/");
  const widget = page.locator("#termin");
  await widget.getByRole("button", { name: /Termin wählen/ }).click();
  await widget.getByRole("button", { name: /Herren/ }).click();
  await widget.getByRole("radiogroup", { name: "Uhrzeit" }).getByRole("radio").first().click();
  await widget.getByLabel("Vor- und Nachname").fill("Erika Demo");
  await widget.getByLabel("Telefon").fill("0761 999999");
  await page.waitForTimeout(2100);
  await widget.getByRole("button", { name: /Termin buchen ·/ }).click();
  await expect(widget.getByRole("heading", { name: /Bis bald, Erika/ })).toBeVisible();

  // Verwaltung
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.getByLabel("Passwort").fill("demo");
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page.getByText("Demo-Verwaltung.")).toBeVisible();
  await expect(page.getByText("Erika Demo")).toBeVisible();

  await page.goto("/admin/leistungen");
  const row = page.locator("li", { hasText: "Waschen, Schneiden, Föhnen" });
  await row.getByLabel("Preis ab (€)").fill("49");
  await row.getByRole("button", { name: "Speichern" }).click();
  await expect(page.locator("section", { hasText: "Vorschau Preisliste" }).getByText("ab 49 €")).toBeVisible();
});

test("Bewertung schreiben: Validierung und Danke", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#bewertungen");
  await section.getByRole("button", { name: "Bewertung schreiben" }).click();
  await section.getByRole("button", { name: "Bewertung senden" }).click();
  await expect(section.getByText("Bitte Sterne wählen.")).toBeVisible();
  await section.getByRole("radio", { name: /5 Sterne/ }).click();
  await section.getByLabel("Ihr Vorname").fill("Ina");
  await section.getByLabel("E-Mail").fill("ina@example.com");
  await section.getByLabel("Wie war Ihr Besuch?").fill("Sehr freundlich und ein toller Schnitt.");
  await section.getByRole("button", { name: "Bewertung senden" }).click();
  await expect(section.getByText("Danke, Ina!")).toBeVisible();
  await expect(section.getByRole("link", { name: /Auf Google bewerten/ })).toBeVisible();
});

test("Menü öffnen blendet die untere Termin-Leiste aus", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.getElementById("leistungen")!.offsetTop));
  const cta = page.locator(".mobile-cta");
  await expect(cta).toBeVisible();
  await page.getByRole("button", { name: "Menü öffnen" }).click();
  await expect(cta).toBeHidden();
  await page.getByRole("button", { name: "Menü schließen" }).click();
  await expect(cta).toBeVisible();
});
