import { expect, test } from "@playwright/test";

const pages = [
  ["/", /Prixa Media/],
  ["/services", /Services/],
  ["/services/personal-branding", /Personal Branding/],
  ["/services/digital-marketing", /Digital Marketing/],
  ["/services/web-development", /Web Development/],
  ["/services/business-automation", /Automation/],
  ["/about", /About/],
  ["/enquiry", /Consultation|Enquiry/i],
  ["/insights", /Insights/],
  ["/privacy-policy", /Privacy/],
  ["/terms", /Terms/],
] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("prixa-analytics-consent", "denied"));
});

for (const [path, heading] of pages) {
  test(`${path} renders with one h1 and no horizontal scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(heading);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("unknown pages return the custom 404", async ({ page }) => {
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("link", { name: /home/i }).first()).toBeVisible();
});

test("every consultation CTA points to /enquiry", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.getByRole("link", { name: /consultation/i }).evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const h of hrefs) expect(h).toMatch(/^\/enquiry/);
});

test("no prices or guarantees appear on public pages", async ({ page }) => {
  for (const [path] of pages) {
    await page.goto(path);
    const text = await page.locator("main").innerText();
    expect(text, path).not.toMatch(/₹\s?\d|Rs\.?\s?\d|INR\s?\d|\$\d/);
    expect(text, path).not.toMatch(/guarantee(d)?\s+(results|leads|rankings|revenue|growth)/i);
  }
});

test("enquiry form shows field errors and keeps focus on the first problem", async ({ page }) => {
  await page.goto("/enquiry");
  await page.getByRole("button", { name: "Request My Free Consultation" }).click();
  await expect(page.getByText(/Please fix/)).toBeVisible();
  await expect(page.locator("#fullName")).toHaveAttribute("aria-invalid", "true");
});

test("dark mode toggle switches the theme and persists", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /dark/i }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("admin requires sign-in", async ({ page }) => {
  await page.goto("/admin/leads");
  await expect(page).toHaveURL(/\/admin\/login|\/admin\/leads/);
  await expect(page.getByText(/Sign in|not connected/i).first()).toBeVisible();
});

test("the last two service options are chosen on their own", async ({ page }) => {
  await page.goto("/enquiry");
  const box = (name: string) => page.getByRole("checkbox", { name, exact: true });
  await box("Personal Branding").check();
  await box("Digital Marketing").check();
  await box("Web Development").check();
  await box("Business Automation").check();
  await box("Not Sure Yet").check();
  for (const name of ["Personal Branding", "Digital Marketing", "Web Development", "Business Automation"]) {
    await expect(box(name)).not.toBeChecked();
    await expect(box(name)).toBeDisabled();
  }
  await box("Complete Business Growth Solution").check();
  await expect(box("Not Sure Yet")).not.toBeChecked();
  await box("Complete Business Growth Solution").uncheck();
  await expect(box("Web Development")).toBeEnabled();
});

test("the guided assistant asks one question at a time and recommends a service", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 1280) < 1024) {
    await page.mouse.wheel(0, 800);
    await page.getByRole("button", { name: "Open service guide" }).click();
  } else {
    await page.getByRole("button", { name: /Find the right service/ }).click();
  }
  const chat = page.getByRole("dialog", { name: "Prixa Guide" });
  await expect(chat.getByText("Guided questions, not an AI assistant.")).toBeVisible();
  await chat.getByRole("button", { name: "Help me find the right service" }).click();
  await chat.getByRole("button", { name: "Doctor, clinic or healthcare" }).click();
  // Back returns to the previous question with the earlier answer still marked.
  await chat.getByRole("button", { name: "Back" }).click();
  await expect(chat.getByRole("button", { name: "Doctor, clinic or healthcare" })).toHaveAttribute("aria-pressed", "true");
  await chat.getByRole("button", { name: "Doctor, clinic or healthcare" }).click();
  await chat.getByRole("button", { name: "Not enough people know about my business" }).click();
  await chat.getByRole("button", { name: "Be recognised and trusted in my field" }).click();
  await expect(chat.getByRole("link", { name: "Explore Personal Branding" })).toBeVisible();
  await expect(chat.getByText(/not a quote/)).toBeVisible();
  await expect(chat).not.toContainText(/₹|guarantee/i);
  await chat.getByRole("button", { name: "Yes, request a free callback" }).click();
  await expect(chat.getByLabel("Full name")).toBeFocused();

  // The panel never covers the mobile bar's controls.
  const box = await chat.boundingBox();
  const vh = page.viewportSize()!.height;
  expect(box!.y + box!.height).toBeLessThanOrEqual(vh - 70);
});

test("the guided assistant answers common questions from the FAQ", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 1280) < 1024) {
    await page.mouse.wheel(0, 800);
    await page.getByRole("button", { name: "Open service guide" }).click();
  } else {
    await page.getByRole("button", { name: /Find the right service/ }).click();
  }
  const chat = page.getByRole("dialog", { name: "Prixa Guide" });
  await chat.getByRole("button", { name: "I have a quick question" }).click();
  await chat.getByRole("button", { name: "How much do your services cost?" }).click();
  await expect(chat.getByText(/custom quotation/)).toBeVisible();
  await chat.getByRole("button", { name: "Start over" }).click();
  await expect(chat.getByRole("button", { name: "I'd like to talk to a person" })).toBeVisible();
});
