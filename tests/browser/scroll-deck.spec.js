import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.__scrollDeckErrors = errors;
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "ScrollDeck", exact: true })).toBeVisible();
});

test.afterEach(async ({ page }) => {
  expect(page.__scrollDeckErrors).toEqual([]);
});

test("fragment children share a horizontal row and preserve the configured gap", async ({
  page,
}) => {
  const geometry = await page.locator("#demo-scroll-row").evaluate((row) => {
    const [first, second] = [...row.children].map((item) => item.getBoundingClientRect());
    return {
      firstY: first.y,
      secondY: second.y,
      gap: second.x - first.right,
      count: row.children.length,
    };
  });
  expect(geometry.count).toBe(12);
  expect(geometry.secondY).toBe(geometry.firstY);
  expect(geometry.gap).toBeCloseTo(12, 0);
});

test("mouse dragging protects clicks and a fresh click still selects a filter", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Mouse-specific behavior is exercised in desktop browsers");
  const row = page.locator("#demo-scroll-row");
  const rect = await row.boundingBox();
  await page.mouse.move(rect.x + 150, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + 35, rect.y + rect.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => row.evaluate((element) => element.scrollLeft)).toBeGreaterThan(50);
  await expect(page.getByRole("status")).toHaveText("Selected: All");
  await page.getByRole("button", { name: "Return to start" }).click();
  await row.getByRole("button", { name: "Open", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Selected: Open");
});

test("clickable scroll controls reveal content without dragging", async ({ page }) => {
  const row = page.locator("#demo-scroll-row");
  await page.getByRole("button", { name: "Scroll right", exact: true }).click();
  await expect.poll(() => row.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Scroll left", exact: true }).click();
  await expect.poll(() => row.evaluate((element) => element.scrollLeft)).toBe(0);
});

test("keyboard boundaries and edge fades follow LTR and RTL scroll positions", async ({ page }) => {
  const row = page.locator("#demo-scroll-row");
  await expect(row).toHaveAttribute("tabindex", "0");
  await expect(row.locator("..")).toHaveClass(/after:opacity-100/);
  await row.focus();
  await page.keyboard.press("End");
  await expect
    .poll(() =>
      row.evaluate((element) =>
        Math.abs(element.scrollLeft - (element.scrollWidth - element.clientWidth))
      )
    )
    .toBeLessThanOrEqual(1);
  await expect(row.locator("..")).toHaveClass(/after:opacity-0/);
  await page.getByLabel("RTL", { exact: true }).check();
  await row.focus();
  await page.keyboard.press("Home");
  await expect.poll(() => row.evaluate((element) => Math.abs(element.scrollLeft))).toBe(0);
  await page.keyboard.press("End");
  await expect
    .poll(() =>
      row.evaluate((element) =>
        Math.abs(element.scrollLeft + element.scrollWidth - element.clientWidth)
      )
    )
    .toBeLessThanOrEqual(1);
  await expect(row.locator("..")).toHaveClass(/before:opacity-0/);
});

test("editable inputs retain text selection, editing, and their own keys", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Search example items" });
  await input.fill("Editable search");
  await input.press("Home");
  await input.press("Shift+End");
  expect(await input.evaluate((element) => element.selectionEnd - element.selectionStart)).toBe(15);
  await input.fill("Updated search");
  await expect(page.getByRole("status")).toContainText("Updated search");
});

test("adding items and resizing refresh overflow without overflowing the page", async ({
  page,
}) => {
  const row = page.locator("#demo-scroll-row");
  const before = await row.evaluate((element) => element.scrollWidth);
  await page.getByRole("button", { name: "Add item", exact: true }).click();
  await expect.poll(() => row.evaluate((element) => element.scrollWidth)).toBeGreaterThan(before);
  await page.setViewportSize({ width: 420, height: 820 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(420);
  await expect(row).toHaveAttribute("tabindex", "0");
});

test("reduced motion removes fade transitions and native scrollbars can be retained", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const row = page.locator("#demo-scroll-row");
  expect(
    await row
      .locator("..")
      .evaluate((element) => getComputedStyle(element, "::after").transitionProperty)
  ).toBe("none");
  expect(await row.evaluate((element) => getComputedStyle(element).scrollbarWidth)).toBe("none");
  // Headless Firefox may hide native scrollbars globally, even with inline auto.
  // Retaining native behavior should match the browser's unstyled default.
  const nativeScrollbarWidth = await page.evaluate(() => {
    const element = document.createElement("div");
    element.style.overflow = "auto";
    document.body.append(element);
    const width = getComputedStyle(element).scrollbarWidth;
    element.remove();
    return width;
  });
  await page.getByLabel("Hide scrollbar", { exact: true }).uncheck();
  await expect(row).not.toHaveClass(/\[scrollbar-width:none\]/);
  await expect
    .poll(() => row.evaluate((element) => getComputedStyle(element).scrollbarWidth))
    .toBe(nativeScrollbarWidth);
});
