import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function openForm(page: Page) {
  await page.getByRole("button", { name: "Get a reality check" }).click();
  await expect(page.getByRole("heading", { name: /professionals around the world/i })).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: /meaningful questions/i })).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: /industry sentiments/i })).toBeVisible();
  await page.getByRole("button", { name: "Get started" }).click();
}

test("completes the assessment with keyboard input, feedback and a summary", async ({ page }) => {
  const homeAnimation = page.waitForResponse((response) =>
    response.url().endsWith("/reality-check.json") && response.ok());
  await page.goto("/");
  await homeAnimation;
  await expect(page.locator(".artwork--home canvas")).toBeVisible();
  await openForm(page);

  const name = page.getByRole("textbox", { name: "First name" });
  await page.getByRole("button", { name: "Submit first name" }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toHaveAccessibleDescription("Enter your first name.");
  await name.fill("Ayu");
  await name.press("Enter");

  const email = page.getByRole("textbox", { name: "Email address" });
  await email.fill("ayu@");
  await email.press("Enter");
  await expect(email).toHaveAccessibleDescription("Enter a valid email address.");
  await email.fill("ayu@example.com");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(name).toHaveValue("Ayu");
  await name.press("Enter");
  await expect(email).toHaveValue("ayu@example.com");
  await email.press("Enter");

  await expect(page.getByRole("heading", { name: /thanks, ayu/i })).toBeFocused();
  await expect(page.locator(".artwork--result canvas")).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your details" })).toBeFocused();
  await expect(page.getByText("ayu@example.com", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByRole("button", { name: "Get a reality check" })).toBeVisible();
  await openForm(page);
  await expect(name).toHaveValue("");
});

test("reuses the Lottie asset and caps canvas resolution on high-density screens", async ({ page }) => {
  let animationRequests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/reality-check.json")) animationRequests++;
  });
  await page.goto("/");

  const canvas = page.locator(".artwork--home canvas");
  await expect(canvas).toBeVisible();
  const resolution = await canvas.evaluate((element) => ({
    width: (element as HTMLCanvasElement).width,
    cssWidth: element.clientWidth,
  }));
  expect(resolution.width).toBeLessThanOrEqual(resolution.cssWidth * 2);

  await openForm(page);
  await page.getByRole("textbox", { name: "First name" }).fill("Ayu");
  await page.getByRole("button", { name: "Submit first name" }).click();
  await page.getByRole("textbox", { name: "Email address" }).fill("ayu@example.com");
  await page.getByRole("button", { name: "Submit email address" }).click();
  await expect(page.locator(".artwork--result .lottie-accent[data-finished]")).toBeAttached();
  expect(animationRequests).toBe(1);
});

test("supports slide pagination, back navigation and reset", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Get a reality check" }).click();
  await page.getByRole("button", { name: "Slide 3 of 3" }).click();
  await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Slide 2 of 3" })).toHaveAttribute("aria-current", "step");
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(page.getByRole("button", { name: "Get a reality check" })).toBeVisible();
});

test("focuses the form field with a single visible border", async ({ page }) => {
  await page.goto("/");
  await openForm(page);

  const name = page.getByRole("textbox", { name: "First name" });
  await name.click();
  await expect(name).toBeFocused();
  const field = page.locator(".field-shell");
  await expect(name).toHaveCSS("outline-style", "none");
  await expect(field).toHaveCSS("outline-style", "none");
  await expect(field).toHaveCSS("border-top-width", "1px");
  await expect(field).toHaveCSS("border-top-color", "rgb(196, 168, 242)");

  await name.press("Tab");
  const submit = page.getByRole("button", { name: "Submit first name" });
  await expect(submit).toBeFocused();
  await expect(submit).toHaveCSS("outline-style", "solid");
});

test("advances the Swiper carousel with a horizontal drag", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Get a reality check" }).click();
  const carousel = page.getByRole("region", { name: "Walkthrough" });
  const slide = carousel.locator(".swiper-slide-active");
  await expect(slide).toBeVisible();
  const box = await slide.boundingBox();
  if (!box) throw new Error("Walkthrough slide is not visible");

  const x = Math.round(box.x + box.width * 0.9);
  const y = Math.round(box.y + box.height * 0.5);
  const distance = Math.round(box.width * 0.8);
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let segment = 1; segment <= 6; segment++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x - Math.round(distance * segment / 6), y }],
        });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } finally {
      await cdp.detach();
    }
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - distance, y, { steps: 6 });
    await page.mouse.up();
  }
  await expect(carousel.getByRole("heading", { name: /meaningful questions/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Slide 2 of 3" })).toHaveAttribute("aria-current", "step");
});

test("aligns the mobile walkthrough with the Figma content viewport", async ({ page }) => {
  // The 390 px Figma frame includes system and browser chrome outside the page.
  await page.setViewportSize({ width: 390, height: 664 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Get a reality check" }).click();

  const orb = page.locator(".swiper-slide-active .orb");
  const firstDot = page.getByRole("button", { name: "Slide 1 of 3" });
  const continueButton = page.getByRole("button", { name: "Continue", exact: true });
  await expect(orb).toBeVisible();
  for (const [locator, designTop, tolerance] of [
    [orb, 136, 8],
    [firstDot, 529, 6],
    [continueButton, 583, 4],
  ] as const) {
    const bounds = await locator.boundingBox();
    expect(bounds).not.toBeNull();
    expect(Math.abs(bounds!.y - designTop)).toBeLessThanOrEqual(tolerance);
  }
});

test("passes automated accessibility checks across the flow with reduced motion", async ({ page }) => {
  let animationRequests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/reality-check.json")) animationRequests++;
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  async function checkAccessibility() {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  }

  await checkAccessibility();
  await expect(page.locator(".artwork--home canvas")).toHaveCount(0);
  await page.getByRole("button", { name: "Get a reality check" }).click();
  await checkAccessibility();
  await page.getByRole("button", { name: "Slide 3 of 3" }).click();
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Submit first name" }).click();
  await checkAccessibility();
  await page.getByRole("textbox", { name: "First name" }).fill("Ayu");
  await page.getByRole("button", { name: "Submit first name" }).click();
  await checkAccessibility();
  await page.getByRole("textbox", { name: "Email address" }).fill("ayu@example.com");
  await page.getByRole("button", { name: "Submit email address" }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await checkAccessibility();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  expect(animationRequests).toBe(0);
});
