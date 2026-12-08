import { expect, test } from "@playwright/test";

test("Termin in drei Schritten buchen (Demo-Modus)", async ({ page }) => {
  await page.goto("/");
  const widget = page.locator("#termin");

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
});

test("Zurück-Navigation behält den Ablauf", async ({ page }) => {
  await page.goto("/");
  const widget = page.locator("#termin");
  await widget.getByRole("button", { name: /Damen/ }).click();
  await expect(widget.getByRole("heading", { name: "Wann passt es Ihnen?" })).toBeVisible();
  await widget.getByRole("button", { name: "Zurück" }).click();
  await expect(widget.getByRole("button", { name: /Balayage/ })).toBeVisible();
});

test("Verfügbarkeit-API validiert Eingaben", async ({ request }) => {
  expect((await request.get("/api/availability?date=xx&service=herren")).status()).toBe(400);
  expect((await request.get("/api/availability?date=2026-12-14&service=braut")).status()).toBe(400);
});

test("SEO: LocalBusiness-Markup mit korrekter Adresse", async ({ page }) => {
  await page.goto("/");
  const json = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(json["@type"]).toBe("HairSalon");
  expect(json.address.streetAddress).toBe("Zähringer Str. 36");
  expect(json.telephone).toBe("+49 761 48981193");
});
