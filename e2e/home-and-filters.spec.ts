import { expect, test } from "@playwright/test";
import { createGame, playToFinish, registerAccount, seedGroup } from "./helpers";

test("Nastavi partiju prati stvaranje i završetak partije odmah", async ({ page }) => {
  await registerAccount(page);
  const seeded = await seedGroup(page);
  await page.goto("/");
  await expect(page.getByRole("link", { name: /nastavi partiju/i })).toHaveCount(0);

  const gameId = await createGame(page, seeded);
  await page.goto("/");
  await expect(page.getByRole("link", { name: /nastavi partiju/i })).toBeVisible();

  await playToFinish(page, gameId, seeded);
  await page.goto("/");
  await expect(page.getByRole("link", { name: /nastavi partiju/i })).toHaveCount(0);
  // Ista partija se odmah vidi u statistici (bez zastarjelog cachea).
  await expect(page.getByText(seeded.players[0].username).first()).toBeVisible();
});

test("polja za unos imaju bar 16px, da iOS ne zumira ekran", async ({ page }) => {
  const expectNoZoom = async () => {
    const sizes = await page
      .locator("input, select, textarea")
      .evaluateAll((fields) => fields.map((field) => parseFloat(getComputedStyle(field).fontSize)));
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16);
  };
  await page.goto("/login");
  await expectNoZoom();
  await registerAccount(page);
  const seeded = await seedGroup(page);
  await page.goto("/history");
  await page.getByRole("button", { name: /filteri/i }).click();
  await expectNoZoom();
  await page.goto("/new-game");
  await page.getByText(/^Ekipa /).first().click();
  await expect(page.getByPlaceholder("Traži ili dodaj igrača")).toBeVisible();
  await expectNoZoom();
  await page.screenshot({ path: test.info().outputPath("new-game.png") });
  const gameId = await createGame(page, seeded);
  await page.goto(`/game/${gameId}/new-round`);
  await expect(page.getByText("Rezultat partije: Tim A 0 : 0 Tim B")).toBeInViewport();
});

test("stranica se ne zumira prstima, a skrolanje radi", async ({ page, browserName }) => {
  await registerAccount(page);
  await page.goto("/upute");
  // Pinch se može izvesti samo preko CDP-a (Chromium); za WebKit ostaje provjera pravila.
  if (browserName === "chromium") {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.synthesizePinchGesture", { x: 200, y: 400, scaleFactor: 2.5 });
    expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);
    await cdp.send("Input.synthesizeScrollGesture", { x: 200, y: 400, yDistance: -250 });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  }
  const touchAction = await page.evaluate(() => getComputedStyle(document.documentElement).touchAction);
  expect(touchAction).toBe("pan-x pan-y");
});

test("polja za datum u filteru ne preklapaju se i iste su visine kao izbornici", async ({ page }) => {
  await registerAccount(page);
  await page.goto("/history");
  await page.getByRole("button", { name: /filteri/i }).click();
  const from = await page.getByLabel("Od datuma").boundingBox();
  const to = await page.getByLabel("Do datuma").boundingBox();
  const player = await page.getByLabel("Igrač").boundingBox();
  expect(from && to && player).toBeTruthy();
  expect(from!.x + from!.width).toBeLessThanOrEqual(to!.x);
  expect(Math.round(from!.width)).toBe(Math.round(player!.width));
  expect(Math.round(from!.height)).toBe(Math.round(player!.height));
  await page.screenshot({ path: test.info().outputPath("filters.png") });
});
