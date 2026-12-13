import { expect, test } from "@playwright/test";

test("loads, starts, shoots with keyboard, and pauses", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Flock Frame" })).toBeVisible();

  await page.getByRole("button", { name: "Start outing" }).click();
  await expect(page.locator("#overlay-title")).toBeHidden();

  // Aim with keyboard and shoot.
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(250);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("Space");
  await expect(page.locator("#hud-frames")).toHaveText("11");

  // Pause and resume.
  await page.keyboard.press("Escape");
  await expect(page.locator("#overlay-pause")).toBeVisible();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.locator("#overlay-pause")).toBeHidden();

  expect(errors).toEqual([]);
});

test("touch drag aims and shutter button shoots", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Daily seed" }).click();
  const box = await page.locator("#game").boundingBox();
  if (!box) throw new Error("no canvas box");
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.getByRole("button", { name: "Take photo" }).tap();
  await expect(page.locator("#hud-frames")).not.toHaveText("12");
});
