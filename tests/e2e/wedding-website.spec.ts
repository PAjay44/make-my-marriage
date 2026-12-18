import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { MongoClient } from "mongodb";
import { cleanMail, emailLink } from "./mailpit";

test("website draft, private events, publish and unpublish", async ({
  page,
  request,
  browser,
  baseURL,
}) => {
  const dbName = process.env.MMM_E2E_DB;
  if (!dbName || !/^mmm_e2e_[a-f0-9]{32}$/.test(dbName))
    throw new Error("Isolated E2E database required");
  const client = new MongoClient(process.env.MMM_E2E_MONGO_URI!);
  const db = client.db(dbName);
  const email = "website-" + randomUUID() + "@example.test";
  const slug = "wedding-" + randomUUID();
  const anonymous = await browser.newContext({ baseURL });
  try {
    await page.goto("/signup");
    await page.getByLabel("Full name").fill("Website Tester");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("WeddingTest42!");
    await page
      .getByLabel("Confirm password", { exact: true })
      .fill("WeddingTest42!");
    await page
      .getByRole("button", { name: "Create Account", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Verify your email." }),
    ).toBeVisible();
    await page.goto(
      await emailLink(
        request,
        email,
        "Verify your Make My Marriage email",
        baseURL!,
        "/api/auth/verify-email",
      ),
    );
    await page.getByLabel(/Bride.s name/).fill("Ananya");
    await page.getByLabel(/Groom.s name/).fill("Kabir");
    await page.getByLabel("Wedding date").fill("2032-02-09");
    await page.getByLabel("Wedding location").fill("Mumbai");
    await page
      .getByRole("button", { name: "Create Wedding", exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp("/weddings/[a-f0-9]{64}$"));
    const id = new URL(page.url()).pathname.split("/").pop()!;
    await page.goto("/weddings/" + id + "/events");
    for (const [name, visibility] of [
      ["Sangeet", "Public"],
      ["Private Haldi", "Private"],
    ]) {
      await page
        .getByRole("button", { name: "+ Create Event", exact: true })
        .click();
      const dialog = page.getByRole("dialog");
      for (const [label, value] of [
        ["Event name", name],
        ["Date", "2032-02-08"],
        ["Start time", "10:00"],
        ["End time", "12:00"],
        ["Venue name", "Garden"],
        ["City or location", "Mumbai"],
      ])
        await dialog.getByLabel(label, { exact: true }).fill(value);
      await dialog.getByLabel("Schedule visibility").selectOption(visibility);
      await dialog
        .getByRole("button", { name: "Save event", exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name, exact: true }),
      ).toBeVisible();
    }
    await page.goto("/weddings/" + id + "/website");
    await page.getByRole("link", { name: "Choose a Template" }).click();
    await page.getByRole("button", { name: "Use Template" }).first().click();
    await expect(
      page.getByRole("heading", { name: "Website Editor" }),
    ).toBeVisible();
    await page.getByLabel("Hero Headline").fill("Ananya and Kabir");
    await page.getByRole("button", { name: "Select Public Events" }).click();
    await expect(
      page.getByRole("heading", { name: "Choose Public Events" }),
    ).toBeVisible();
    await expect(
      page.getByText("Hidden · Change visibility in Events to include it."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save & Preview" }).click();
    await expect(page.getByText(/Private Preview/)).toBeVisible();
    await page.getByRole("link", { name: "Publish Website" }).click();
    await page.getByLabel("Public Website Address").fill(slug);
    await page.getByRole("button", { name: "Check availability" }).click();
    await expect(page.getByText("Address is available.")).toBeVisible();
    await page.getByRole("button", { name: "Publish Website" }).click();
    await page.getByRole("button", { name: "Confirm & Publish" }).click();
    await expect(
      page.getByRole("heading", { name: "Your Website is Live" }),
    ).toBeVisible();
    const publicPage = await anonymous.newPage();
    await publicPage.goto("/w/" + slug);
    await expect(
      publicPage.getByRole("heading", { name: "Ananya and Kabir" }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("heading", { name: "Sangeet" }),
    ).toBeVisible();
    await expect(publicPage.getByText("Private Haldi")).toHaveCount(0);
    const denied = await anonymous.request.post("/api/website-cover/" + id);
    expect([401, 403]).toContain(denied.status());
    await page.getByRole("link", { name: "Back to Dashboard" }).last().click();
    await page.getByRole("button", { name: "Unpublish Website" }).click();
    await page.getByRole("button", { name: "Confirm Unpublish" }).click();
    await expect(page.getByText("Draft · Private")).toBeVisible();
    await publicPage.reload();
    await expect(
      publicPage.getByRole("heading", {
        name: "This wedding website is unavailable",
      }),
    ).toBeVisible();
  } finally {
    await anonymous.close();
    try {
      await Promise.all([db.dropDatabase(), cleanMail(request, [email])]);
    } finally {
      await client.close();
    }
  }
});
