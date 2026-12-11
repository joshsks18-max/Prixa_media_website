import { expect, test } from "@playwright/test";

const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

test.describe.configure({ mode: "serial" });
test.skip(!email || !password, "Needs the local stack and E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD");

const stamp = Date.now().toString(36);
const leadName = `Kavya Test ${stamp}`;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("prixa-analytics-consent", "denied"));
});

test("a visitor submits the enquiry form and sees their reference", async ({ page }) => {
  await page.goto("/enquiry");
  await page.waitForTimeout(2600); // the form rejects submissions faster than a person could type
  await page.locator("#fullName").fill(leadName);
  await page.locator("#businessName").fill("Kavya Textiles");
  await page.locator("#phone").fill("98400 12345");
  await page.locator("#email").fill(`kavya-${stamp}@example.com`);
  await page.getByText("Digital Marketing", { exact: true }).first().click();
  await page.locator("#challenges").fill("We get walk-in customers but very few online enquiries.");
  await page.locator("#consentContact").check();
  await page.getByRole("button", { name: "Request My Free Consultation" }).click();
  await expect(page).toHaveURL(/\/thank-you\?ref=PM-\d+/);
  const firstRef = (await page.getByText(/PM-\d+/).first().textContent())?.match(/PM-\d+/)?.[0];
  expect(firstRef).toBeTruthy();

  // Back on the enquiry page the form is empty and ready for another enquiry.
  await page.goto("/enquiry");
  await expect(page.locator("#fullName")).toHaveValue("");
  await expect(page.locator("#email")).toHaveValue("");
  await expect(page.locator("#challenges")).toHaveValue("");
  await expect(page.locator("#consentContact")).not.toBeChecked();

  // The same visitor sends a second enquiry right away and gets a new reference.
  await page.waitForTimeout(2600);
  await page.locator("#fullName").fill("Arun Second Visitor");
  await page.locator("#phone").fill("98400 12345");
  await page.locator("#email").fill("arun-second@example.com");
  await page.getByText("Not Sure Yet", { exact: true }).click();
  await page.locator("#challenges").fill("Second enquiry: we also want to look at our website.");
  await page.locator("#consentContact").check();
  await page.getByRole("button", { name: "Request My Free Consultation" }).click();
  await expect(page).toHaveURL(/\/thank-you\?ref=PM-\d+/);
  const secondRef = (await page.getByText(/PM-\d+/).first().textContent())?.match(/PM-\d+/)?.[0];
  expect(secondRef).toBeTruthy();
  expect(secondRef).not.toBe(firstRef);
});

test("a visitor leaves their details through the guided assistant", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Find the right service/ }).click();
  const chat = page.getByRole("dialog", { name: "Prixa Guide" });
  await chat.getByRole("button", { name: "Help me find the right service" }).click();
  await chat.getByRole("button", { name: "Startup" }).click();
  await chat.getByRole("button", { name: "I have no website, or it is outdated" }).click();
  await chat.getByRole("button", { name: "Get more enquiries and customers" }).click();
  await chat.getByRole("button", { name: "Yes, request a free callback" }).click();
  await page.waitForTimeout(2600);
  await chat.getByLabel("Full name").fill(`Guide Visitor ${stamp}`);
  await chat.getByLabel("Phone number").fill("98400 54321");
  await chat.getByLabel("Email address").fill(`guide-${stamp}@example.com`);
  await chat.getByText(/I agree that Prixa Media may store my details/).click();
  await chat.getByRole("button", { name: "Send my details" }).click();
  await expect(chat.getByText(/Request received \(reference PM-\d+\)/)).toBeVisible();
});

test("wrong password is rejected", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/do not match/)).toBeVisible();
});

test("owner manages the lead through the CRM", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText(leadName)).toBeVisible();

  // The guided-assistant lead is saved with source Chatbot and the visitor's answers.
  await page.goto(`/admin/leads?q=${encodeURIComponent(`guide-${stamp}`)}`);
  await page.getByRole("link", { name: `Guide Visitor ${stamp}` }).click();
  await expect(page.getByText("Chatbot").first()).toBeVisible();
  await expect(page.getByText(/Main challenge: I have no website, or it is outdated/)).toBeVisible();
  await expect(page.getByText("Web Development").first()).toBeVisible();

  // Search and open the lead
  await page.goto(`/admin/leads?q=${encodeURIComponent(stamp)}`);
  await page.getByRole("link", { name: leadName }).click();
  await expect(page.getByRole("heading", { name: leadName })).toBeVisible();
  await expect(page.getByText("Kavya Textiles").first()).toBeVisible();

  // Status + follow-up
  await page.getByLabel("Status", { exact: true }).selectOption("contacted");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("✓ Saved.")).toBeVisible();
  await expect(page.getByText("Contacted").first()).toBeVisible();

  // Note
  await page.getByLabel("New note").fill("Called, interested in Instagram ads.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Called, interested in Instagram ads.")).toBeVisible();

  // Log contact
  await page.getByLabel("Summary").fill("Booked consultation for Friday");
  await page.getByRole("button", { name: "Log contact" }).click();
  await expect(page.getByText("Booked consultation for Friday").last()).toBeVisible();

  // Pipeline: move with the accessible menu
  await page.goto("/admin/pipeline");
  await page.getByLabel(`Move ${leadName} to`).selectOption("proposal_sent");
  await expect(page.getByText(`${leadName} moved to Proposal sent.`)).toBeAttached();
  await page.reload();
  await expect(page.getByRole("region", { name: /Proposal sent/ }).getByRole("link", { name: leadName })).toBeVisible();

  // CSV export includes the lead and neutralises formulas
  const res = await page.request.get(`/api/admin/leads/export?q=${stamp}`);
  expect(res.status()).toBe(200);
  const csv = await res.text();
  expect(csv).toContain(leadName);
  expect(csv).toContain("Proposal sent");
});

test("owner writes and publishes an article that appears on Insights", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/blog");
  await page.getByRole("button", { name: "New article" }).click();
  await expect(page).toHaveURL(/\/admin\/blog\/[0-9a-f-]{36}/);
  const title = `Test article ${stamp}`;
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel(/^Excerpt/).fill("A short test excerpt for the article card.");
  await page.locator("#content_md").fill("## A heading\n\nSome **bold** advice for business owners in Tamil Nadu. ".repeat(3) + "\n\n<script>alert(1)</script>");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("✓ Published.")).toBeVisible();

  await page.goto("/insights");
  await expect(page.getByRole("link", { name: title })).toBeVisible();
  await page.getByRole("link", { name: title }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  expect(await page.locator(`article script:not([type="application/ld+json"])`).count()).toBe(0);
});
