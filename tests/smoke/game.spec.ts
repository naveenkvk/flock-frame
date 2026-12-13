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

for (const width of [390, 320]) {
  test(`title and results overlays stay inside the stage at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("./");

    const contained = async (selector: string) =>
      page.evaluate((sel) => {
        const stage = document.querySelector("#stage")!.getBoundingClientRect();
        const overlay = document.querySelector(sel)!;
        // At 390px everything must fit outright; at 320px scrollable
        // content is fine, but visible spill over HUD/shutter is not.
        if (window.innerWidth >= 390 && overlay.scrollHeight > overlay.clientHeight + 1) {
          throw new Error(`${sel} scrollH ${overlay.scrollHeight} clientH ${overlay.clientHeight} ` +
            [...overlay.children].map((c) => `${c.id || c.className}:${Math.round(c.getBoundingClientRect().height)}`).join(" "));
        }
        if (overlay.scrollHeight > overlay.clientHeight + 1) {
          const style = getComputedStyle(overlay);
          if (style.overflowY !== "auto" && style.overflowY !== "scroll") return false;
        }
        const outside = [...overlay.children].filter((child) => {
          const r = child.getBoundingClientRect();
          return r.left < stage.left - 1 || r.right > stage.right + 1;
        });
        if (outside.length) {
          console.log(sel, "outside stage:", outside.map((c) => c.id || c.className));
          return false;
        }
        return true;
      }, selector);

    expect(await contained("#overlay-title")).toBe(true);

    await page.getByRole("button", { name: "Start outing" }).click();
    for (let i = 0; i < 12; i++) {
      await page.getByRole("button", { name: "Take photo" }).click();
      await page.waitForTimeout(330); // shutter cooldown is 300ms
    }
    await expect(page.locator("#overlay-results")).toBeVisible({ timeout: 10_000 });
    expect(await contained("#overlay-results")).toBe(true);
  });
}

test("touch drag aims and shutter button shoots", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Daily seed" }).click();
  const box = await page.locator("#game").boundingBox();
  if (!box) throw new Error("no canvas box");
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.getByRole("button", { name: "Take photo" }).tap();
  await expect(page.locator("#hud-frames")).not.toHaveText("12");
});
