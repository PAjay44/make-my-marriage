import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";
import { MongoClient } from "mongodb";
import { cleanMail, emailLink } from "./mailpit";

test("five vendors show correct expenses and audit history", async ({
  page,
  request,
  baseURL,
}) => {
  const dbName = process.env.MMM_E2E_DB;
  if (!dbName || !/^mmm_e2e_[a-f0-9]{32}$/.test(dbName))
    throw new Error("Isolated E2E database required");
  const client = new MongoClient(process.env.MMM_E2E_MONGO_URI!);
  const db = client.db(dbName);
  const email = `expenses-${randomUUID()}@example.test`;
  try {
    await page.goto("/signup");
    await page.getByLabel("Full name").fill("Expense Tester");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("WeddingTest42!");
    await page
      .getByLabel("Confirm password", { exact: true })
      .fill("WeddingTest42!");
    await page.getByRole("button", { name: "Create Account" }).click();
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
    await expect(page).toHaveURL(/\/weddings\/new$/);
    await page.getByLabel(/Bride.s name/).fill("Ananya");
    await page.getByLabel(/Groom.s name/).fill("Kabir");
    await page.getByLabel("Wedding date").fill("2032-02-09");
    await page.getByLabel("Wedding location").fill("Mumbai");
    await page
      .getByRole("button", { name: "Create Wedding", exact: true })
      .click();
    await expect(page).toHaveURL(/\/weddings\/[a-f0-9]{64}$/);
    const weddingId = new URL(page.url()).pathname.split("/").pop()!;
    await page.goto(`/weddings/${weddingId}/events`);
    for (const name of ["Haldi", "Sangeet"]) {
      await page
        .getByRole("button", { name: "+ Create Event", exact: true })
        .click();
      const d = page.getByRole("dialog");
      for (const [label, value] of [
        ["Event name", name],
        ["Date", "2032-02-08"],
        ["Start time", "10:00"],
        ["End time", "12:00"],
        ["Venue name", "Garden"],
        ["City or location", "Mumbai"],
      ]) {
        await d.getByLabel(label, { exact: true }).fill(value);
      }
      await d.getByRole("button", { name: "Save event", exact: true }).click();
      await expect(
        page.getByRole("heading", { name, exact: true }),
      ).toBeVisible();
    }
    await page.goto(`/weddings/${weddingId}/vendors`);
    const fixtures = [
      {
        name: "QA Lens Studio",
        category: "Photography",
        amount: 10000,
        paid: 2500,
        events: ["Haldi", "Sangeet"],
      },
      {
        name: "QA Spice Catering",
        category: "Catering",
        amount: 20000,
        paid: 20000,
        events: ["Haldi"],
      },
      {
        name: "QA Stage Decor",
        category: "Decoration",
        amount: 15000,
        paid: 5000,
        events: ["Sangeet"],
      },
      {
        name: "QA Bridal Studio",
        category: "Makeup",
        amount: 8000,
        paid: 0,
        events: ["Haldi"],
      },
      {
        name: "QA Rhythm Music",
        category: "Music",
        amount: 12000,
        paid: 3000,
        events: ["Sangeet"],
      },
    ];
    for (const f of fixtures) {
      await test.step(`Create ${f.name}, booking and payment`, async () => {
        await page.getByRole("button", { name: "Add Manually" }).click();
        let d = page.getByRole("dialog");
        await d.getByLabel("Vendor name").fill(f.name);
        await d.getByLabel("Category").selectOption(f.category);
        await d.getByLabel("Location").fill("Mumbai");
        await d.getByRole("button", { name: "Save Vendor" }).click();
        await expect(
          d.getByRole("heading", { name: "Vendor Saved" }),
        ).toBeVisible();
        await d
          .getByRole("button", { name: "Continue to Vendor Details" })
          .click();
        await page.getByRole("button", { name: "Create Booking" }).click();
        const bookingForm = page.getByRole("main");
        if (f.events.length === 1)
          await bookingForm
            .getByRole("radio", { name: /Single-Event Service/ })
            .check();
        for (const event of f.events)
          await bookingForm.getByLabel(event, { exact: true }).check();
        await bookingForm
          .getByLabel("Service description")
          .fill(`${f.category} services`);
        await bookingForm
          .getByLabel(/Agreed amount \(INR/)
          .fill(String(f.amount));
        await bookingForm.getByRole("button", { name: "Save Booking" }).click();
        await page
          .getByRole("button", { name: "Manage Services & Payments" })
          .click();
        if (f.paid) {
          await page.getByRole("button", { name: "Record Payment" }).click();
          d = page.getByRole("dialog");
          await d.getByLabel("Amount (INR)").fill(String(f.paid));
          await d.getByLabel("Reference").fill("QA offline payment");
          await d.getByRole("button", { name: "Record Payment" }).click();
          if (f.name === "QA Lens Studio") {
            await page
              .getByRole("button", { name: "Record Correction" })
              .click();
            d = page.getByRole("dialog");
            await d.getByLabel("Original payment").selectOption({ index: 1 });
            await d.getByLabel("Amount (INR)").fill("3000");
            await d.getByLabel("Reason").fill("QA corrected payment");
            await d.getByRole("button", { name: "Record Correction" }).click();
            await page.getByRole("button", { name: "Record Refund" }).click();
            d = page.getByRole("dialog");
            await d.getByLabel("Amount (INR)").fill("500");
            await d.getByLabel("Reason").fill("QA partial refund");
            await d.getByRole("button", { name: "Record Refund" }).click();
          }
        }
        await page.getByRole("button", { name: /Back/ }).click();
        await page.getByRole("button", { name: /Back/ }).click();
        if (f.name === "QA Lens Studio") {
          await page.getByRole("button", { name: "Add Manually" }).click();
          d = page.getByRole("dialog");
          await d.getByLabel("Vendor name").fill(f.name);
          await d.getByLabel("Category").selectOption(f.category);
          await d.getByLabel("Location").fill("Mumbai");
          await expect(d.getByRole("status")).toContainText(
            "may already exist",
          );
          await d.getByRole("button", { name: "View Existing Vendor" }).click();
          await expect(
            page.getByRole("heading", { name: f.name, exact: true }),
          ).toBeVisible();
          await page.getByRole("button", { name: /Back/ }).click();
        }
      });
    }
    await test.step("Verify dashboard totals, filters and stored shared booking", async () => {
      const currency = (n: number) =>
        new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 2,
        }).format(n);
      await expect(
        page.getByText(currency(30500), { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText(currency(34500), { exact: true }),
      ).toBeVisible();
      await page.getByLabel("Category filter").selectOption("Photography");
      await expect(page.getByRole("row")).toHaveCount(2);
      await page.getByLabel("Category filter").selectOption("");
      const rows = await db
        .collection("wedding_vendors")
        .find({ weddingId })
        .toArray();
      expect(rows).toHaveLength(5);
      expect(
        rows.flatMap((r) => r.bookings).reduce((s, b) => s + b.amount, 0),
      ).toBe(6500000);
      expect(
        rows.find((r) => r.name === "QA Lens Studio")!.bookings[0].events,
      ).toHaveLength(2);
      expect(
        rows
          .find((r) => r.name === "QA Lens Studio")!
          .bookings[0].ledger.map((e: { kind: string }) => e.kind),
      ).toEqual(["Payment", "Correction", "Refund"]);
    });
  } finally {
    try {
      await Promise.all([db.dropDatabase(), cleanMail(request, [email])]);
    } finally {
      await client.close();
    }
  }
});
