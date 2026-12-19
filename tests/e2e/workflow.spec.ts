import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { MongoClient } from "mongodb";
import { cleanMail, emailLink } from "./mailpit";

const password = "WeddingTest42!";
const wedding = {
  brideName: "Ananya",
  groomName: "Kabir",
  weddingDate: "2032-02-09",
  location: "Mumbai",
  timeZone: "Asia/Kolkata",
  description: "",
  version: 0,
};

async function signIn(page: Page, email: string, secret = password) {
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
}
async function register(page: Page, email: string, name: string) {
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Create Account", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Verify your email." }),
  ).toBeVisible();
}
async function createCeremony(page: Page, name: string, date: string) {
  await page
    .getByRole("button", { name: "＋ Create Event", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  for (const [field, value] of [
    ["Event name", name],
    ["Date", date],
    ["Start time", "10:00"],
    ["End time", "12:00"],
    ["Venue name", "Garden"],
    ["City or location", "Mumbai"],
  ]) {
    await dialog.getByLabel(field, { exact: true }).fill(value);
  }
  await dialog.getByRole("button", { name: "Save event", exact: true }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}
async function inviteManager(page: Page, ceremony: string, email: string) {
  const card = page.locator("article").filter({
    has: page.getByRole("heading", { name: ceremony, exact: true }),
  });
  await card
    .getByRole("button", { name: /^(Invite Manager|Manager)$/ })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Manager email address").fill(email);
  await dialog
    .getByRole("button", { name: "Send manager invite", exact: true })
    .click();
  await expect(dialog).toBeHidden();
}
async function createTask(page: Page, title: string) {
  await page.getByRole("button", { name: "Create Task", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Task title").fill(title);
  await dialog
    .getByRole("button", { name: "Create task", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
}

test("anonymous UI and wedding API deny unauthenticated access", async ({
  page,
  request,
}) => {
  await page.goto("/weddings");
  await expect(page).toHaveURL(/\/login$/);
  const response = await request.put("/api/v1/weddings/test-wedding", {
    data: wedding,
  });
  expect(response.status()).toBe(401);
});

test("wedding admin, manager and operator invitation and permissions", async ({
  browser,
  request,
  baseURL,
}, info) => {
  const run = randomUUID().slice(0, 12);
  const email = (role: string) => role + "-" + run + "@example.test";
  const recipients = [
    "admin",
    "manager",
    "operator",
    "expired",
    "partner",
    "guest",
  ].map(email);
  const dbName = process.env.MMM_E2E_DB;
  if (!dbName || !/^mmm_e2e_[a-f0-9]{32}$/.test(dbName))
    throw new Error("An isolated test database is required.");
  const client = new MongoClient(process.env.MMM_E2E_MONGO_URI!);
  const db = client.db(dbName);
  const contexts = await Promise.all(
    ["Admin", "Manager", "Operator"].map(async (role) => ({
      role,
      context: await browser.newContext({
        baseURL,
        recordVideo:
          info.project.use.video === "on"
            ? { dir: info.outputPath("role-videos") }
            : undefined,
      }),
    })),
  );
  const pages = await Promise.all(
    contexts.map(async ({ role, context }) => ({
      role,
      page: await context.newPage(),
    })),
  );
  const [admin, manager, operator] = pages.map((x) => x.page);
  const visit = async (page: Page, url: string) => {
    await page.bringToFront();
    await page.goto(url);
  };
  let weddingId = "",
    haldiId = "",
    sangeetId = "",
    haldiLink = "",
    operatorLink = "";
  let testFailed = false;
  const verify = async (page: Page, role: string) =>
    visit(
      page,
      await emailLink(
        request,
        email(role),
        "Verify your Make My Marriage email",
        baseURL!,
        "/api/auth/verify-email",
      ),
    );
  try {
    await test.step("Local MongoDB replica set and Mailpit are reachable", async () => {
      expect(await db.command({ hello: 1 })).toMatchObject({
        isWritablePrimary: true,
        setName: "e2e",
      });
      expect(
        (
          await request.get("http://127.0.0.1:8025/api/v1/messages", {
            timeout: 4000,
          })
        ).ok(),
      ).toBeTruthy();
    });
    await test.step("Admin registers, verifies email, and creates the wedding and ceremonies", async () => {
      await visit(admin, "/signup");
      await register(admin, email("admin"), "Wedding Admin");
      await verify(admin, "admin");
      if (new URL(admin.url()).pathname === "/login")
        await signIn(admin, email("admin"));
      await expect(admin).toHaveURL(/\/weddings\/new$/);
      // The setup form uses typographic apostrophes in its visible labels.
      await admin.getByLabel(/Bride.s name/).fill(wedding.brideName);
      await admin.getByLabel(/Groom.s name/).fill(wedding.groomName);
      await admin.getByLabel("Wedding date").fill(wedding.weddingDate);
      await admin.getByLabel("Wedding location").fill(wedding.location);
      await admin
        .getByRole("button", { name: "Create Wedding", exact: true })
        .click();
      await expect(admin).toHaveURL(/\/weddings\/[a-f0-9]{64}$/);
      weddingId = new URL(admin.url()).pathname.split("/").pop()!;
      await admin.getByRole("link", { name: "Events", exact: true }).click();
      await createCeremony(admin, "Haldi", "2032-02-08");
      await createCeremony(admin, "Sangeet", "2032-02-09");
      const events = await db
        .collection("wedding_events")
        .find({ weddingId })
        .toArray();
      haldiId = String(events.find((e) => e.name === "Haldi")?._id);
      sangeetId = String(events.find((e) => e.name === "Sangeet")?._id);
      expect(events).toHaveLength(2);
    });
    await test.step("Vendor, shared booking and offline payment are recorded once", async () => {
      await visit(admin, "/weddings/" + weddingId + "/vendors");
      await admin.getByRole("button", { name: "Add Manually" }).click();
      let dialog = admin.getByRole("dialog");
      await dialog.getByLabel("Vendor name").fill("QA Photography");
      await dialog.getByLabel("Category").selectOption("Photography");
      await dialog.getByLabel("Location").fill("Mumbai");
      await dialog.getByRole("button", { name: "Save Vendor" }).click();
      await admin.getByRole("button", { name: "View Details" }).click();
      await admin.getByRole("button", { name: "Create Booking" }).click();
      dialog = admin.getByRole("dialog");
      await dialog.getByLabel("Haldi", { exact: true }).check();
      await dialog.getByLabel("Sangeet", { exact: true }).check();
      await dialog
        .getByLabel("Service description")
        .fill("Wedding photography");
      await dialog.getByLabel("Agreed amount (INR)").fill("10000");
      await dialog.getByRole("button", { name: "Save Booking" }).click();
      await admin
        .getByRole("button", { name: "Manage Services & Payments" })
        .click();
      await admin.getByRole("button", { name: "Record Payment" }).click();
      dialog = admin.getByRole("dialog");
      await dialog.getByLabel("Amount (INR)").fill("2500");
      await dialog.getByRole("button", { name: "Record Payment" }).click();
      await expect(
        admin.getByText("Balance ₹7,500", { exact: true }),
      ).toBeVisible();
      const records = await db
        .collection("wedding_vendors")
        .find({ weddingId })
        .toArray();
      expect(records).toHaveLength(1);
      expect(records[0].bookings).toHaveLength(1);
      expect(records[0].bookings[0].events).toHaveLength(2);
      expect(records[0].bookings[0].amount).toBe(1000000);
      expect(records[0].bookings[0].ledger).toHaveLength(1);
    });
    await test.step("Duplicated manager invitation supersedes its previous link and rejects a wrong signed-in email", async () => {
      await inviteManager(admin, "Haldi", email("manager"));
      const first = await emailLink(
        request,
        email("manager"),
        "Manage Haldi",
        baseURL!,
        "/event-invite/",
      );
      await admin.reload();
      await inviteManager(admin, "Haldi", email("manager"));
      haldiLink = await emailLink(
        request,
        email("manager"),
        "Manage Haldi",
        baseURL!,
        "/event-invite/",
        first,
      );
      await visit(manager, first);
      await expect(
        manager.getByRole("heading", {
          name: "This invitation is no longer available.",
        }),
      ).toBeVisible();
      await visit(admin, haldiLink);
      await expect(
        admin.getByRole("button", { name: "Switch to the invited account" }),
      ).toBeVisible();
      await expect(
        admin.getByRole("button", { name: "Accept event invitation" }),
      ).toHaveCount(0);
    });
    await test.step("Expired event invitation is rejected", async () => {
      await visit(admin, "/weddings/" + weddingId + "/events");
      await inviteManager(admin, "Sangeet", email("expired"));
      const link = await emailLink(
        request,
        email("expired"),
        "Manage Sangeet",
        baseURL!,
        "/event-invite/",
      );
      const updated = await db
        .collection("wedding_events")
        .updateOne(
          { weddingId, name: "Sangeet" },
          { $set: { "invitation.expires": new Date(0) } },
        );
      expect(updated.modifiedCount).toBe(1);
      await visit(manager, link);
      await expect(
        manager.getByRole("heading", {
          name: "This invitation is no longer available.",
        }),
      ).toBeVisible();
    });
    await test.step("Manager registers from the email, verifies, accepts, and is scoped to Haldi", async () => {
      await visit(manager, haldiLink);
      await manager
        .getByRole("link", { name: "Create account", exact: true })
        .click();
      await register(manager, email("manager"), "Haldi Manager");
      await verify(manager, "manager");
      if (new URL(manager.url()).pathname === "/login")
        await signIn(manager, email("manager"));
      await manager
        .getByRole("button", { name: "Accept event invitation", exact: true })
        .click();
      await expect(manager).toHaveURL(
        new RegExp("/team-workspace/" + weddingId + "$"),
      );
      await expect(
        manager.getByRole("heading", { name: "Haldi", exact: true }),
      ).toBeVisible();
      await manager.getByRole("link", { name: "Events", exact: true }).click();
      await expect(
        manager.getByRole("heading", { name: "Sangeet", exact: true }),
      ).toBeVisible();
      await expect(
        manager
          .getByRole("article")
          .filter({
            has: manager.getByRole("heading", { name: "Sangeet", exact: true }),
          })
          .getByRole("link", { name: "Manage tasks" }),
      ).toHaveCount(0);
      await expect(
        manager.getByRole("button", { name: "Edit event", exact: true }),
      ).toHaveCount(0);
      await visit(manager, "/managed-events/" + sangeetId);
      await expect(
        manager.getByText("This page could not be found."),
      ).toBeVisible();
      const api = await manager.request.put("/api/v1/weddings/" + weddingId, {
        data: wedding,
      });
      expect(api.status()).toBe(404);
      await visit(manager, "/managed-events/" + haldiId + "/tasks");
      await expect(
        manager.getByRole("navigation", { name: "Team workspace navigation" }),
      ).toBeVisible();
      await manager.getByRole("button", { name: "Collapse sidebar" }).click();
      await expect(
        manager.getByRole("button", { name: "Expand sidebar" }),
      ).toBeVisible();
      await manager.getByRole("button", { name: "Expand sidebar" }).click();
      await createTask(manager, "Prepare Haldi decorations");
    });
    await test.step("Manager invites an operator and duplicate email is rejected", async () => {
      // The operator directory is hidden pending its redesign. Exercise the existing form through that control in this test only.
      await manager
        .locator("button")
        .filter({ hasText: "Operators & Permissions" })
        .evaluate((button) => (button as HTMLButtonElement).click());
      const dialog = manager.getByRole("dialog");
      await dialog
        .getByLabel("Invite operator via email")
        .fill(email("operator"));
      await dialog.getByRole("button", { name: "Send Email Invite" }).click();
      await expect(
        dialog.getByText(
          "Invitation sent. Access stays pending until accepted.",
        ),
      ).toBeVisible();
      operatorLink = await emailLink(
        request,
        email("operator"),
        "Help with Haldi",
        baseURL!,
        "/operator-invite/",
      );
      await dialog.getByRole("button", { name: "Send Email Invite" }).click();
      await expect(dialog.getByRole("alert")).toContainText(
        "already has an active or pending invitation",
      );
      await dialog.getByRole("button", { name: "Done" }).click();
      await manager.getByRole("button", { name: "Assign Operator" }).click();
      await expect(
        manager.getByRole("dialog").getByText(/No active operators/),
      ).toBeVisible();
      await manager.getByRole("button", { name: "Close dialog" }).click();
    });
    await test.step("Operator verifies, accepts, sees assigned tasks only and updates status", async () => {
      await visit(operator, operatorLink);
      await operator
        .getByRole("link", { name: "Create account", exact: true })
        .click();
      await register(operator, email("operator"), "Haldi Operator");
      await verify(operator, "operator");
      if (new URL(operator.url()).pathname === "/login")
        await signIn(operator, email("operator"));
      await operator
        .getByRole("button", { name: "Accept operator invitation" })
        .click();
      await expect(operator).toHaveURL(
        new RegExp("/team-workspace/" + weddingId + "$"),
      );
      await operator.getByRole("link", { name: "Tasks", exact: true }).click();
      await operator
        .getByRole("link", { name: "Update my assigned tasks" })
        .click();
      await expect(operator).toHaveURL(
        new RegExp("/my-tasks\\?wedding=" + weddingId + "$"),
      );
      await expect(
        operator.getByRole("navigation", { name: "Team workspace navigation" }),
      ).toBeVisible();
      await expect(
        operator.getByRole("heading", { name: "No assigned tasks yet" }),
      ).toBeVisible();
      await manager.reload();
      await createTask(manager, "Private manager checklist");
      const item = manager.getByRole("listitem").filter({
        has: manager.getByRole("heading", {
          name: "Prepare Haldi decorations",
          exact: true,
        }),
      });
      await item
        .getByRole("button", { name: "Assign Operator", exact: true })
        .click();
      await manager.getByRole("radio", { name: /Haldi Operator/ }).check();
      await manager.getByRole("button", { name: "Save assignment" }).click();
      await operator.reload();
      await expect(
        operator.getByRole("heading", {
          name: "Prepare Haldi decorations",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        operator.getByRole("heading", {
          name: "Private manager checklist",
          exact: true,
        }),
      ).toHaveCount(0);
      await operator
        .getByRole("button", { name: /To Do.*update status/ })
        .click();
      await expect(
        operator.getByRole("button", { name: /In Progress.*update status/ }),
      ).toBeVisible();
      await operator
        .getByRole("button", { name: /In Progress.*update status/ })
        .click();
      await expect(
        operator.getByText("Admin/Manager to reopen").filter({ visible: true }),
      ).toBeVisible();
      await expect(
        operator.getByRole("button", { name: "Create Task", exact: true }),
      ).toHaveCount(0);
      const api = await operator.request.put("/api/v1/weddings/" + weddingId, {
        data: wedding,
      });
      expect(api.status()).toBe(404);
      await visit(operator, "/team-workspace/" + weddingId);
      await operator.getByRole("link", { name: "Events", exact: true }).click();
      await expect(
        operator.getByRole("heading", { name: "Sangeet", exact: true }),
      ).toBeVisible();
      await expect(
        operator
          .getByRole("article")
          .filter({
            has: operator.getByRole("heading", {
              name: "Sangeet",
              exact: true,
            }),
          })
          .getByRole("link", { name: "My tasks" }),
      ).toHaveCount(0);
      await operator
        .getByRole("link", { name: "Photo Albums", exact: true })
        .click();
      await expect(
        operator.getByRole("link", { name: /Sangeet/ }),
      ).toBeVisible();
      await visit(operator, "/managed-events/" + haldiId + "/tasks");
      await expect(
        operator.getByText("This page could not be found."),
      ).toBeVisible();
    });
    await test.step("Team directory shows scoped roles and denies unrelated access", async () => {
      await visit(admin, "/weddings/" + weddingId + "/team");
      await expect(
        admin.getByRole("heading", { name: "Team & Permissions" }),
      ).toBeVisible();
      await expect(
        admin.getByRole("region", { name: "Wedding administrators" }),
      ).toBeVisible();
      await expect(
        admin
          .getByRole("region", { name: "Event managers" })
          .getByText("Haldi", { exact: true }),
      ).toBeVisible();
      await admin.getByRole("button", { name: "Default Permissions" }).click();
      await expect(
        admin
          .getByRole("dialog")
          .getByRole("heading", { name: "Event Manager Default Permissions" }),
      ).toBeVisible();
      await admin.getByRole("button", { name: "Close dialog" }).click();
      await admin.getByRole("button", { name: "Manage permissions" }).click();
      await expect(
        admin.getByRole("dialog").getByText("Haldi Operator"),
      ).toBeVisible();
      await admin.getByRole("button", { name: "Close dialog" }).click();
      await visit(manager, "/managed-events/" + haldiId + "/team");
      await expect(
        manager.getByRole("region", { name: "Operators and permissions" }),
      ).toBeVisible();
      await expect(
        manager.getByRole("region", { name: "Wedding administrators" }),
      ).toHaveCount(0);
      await visit(manager, "/managed-events/" + sangeetId + "/team");
      await expect(
        manager.getByText("This page could not be found."),
      ).toBeVisible();
      await visit(operator, "/weddings/" + weddingId + "/team");
      await expect(
        operator.getByText("This page could not be found."),
      ).toBeVisible();
    });
    await test.step("Admin adds a Haldi guest, sends an email and the guest responds without signing in", async () => {
      await visit(admin, "/weddings/" + weddingId + "/guests");
      await admin.getByRole("tab", { name: "Guest Directory" }).click();
      await admin
        .getByRole("button", { name: "Add Guest", exact: true })
        .click();
      const dialog = admin.getByRole("dialog");
      await dialog.getByLabel("Full name").fill("Haldi Guest");
      await dialog.getByLabel("Email address").fill(email("guest"));
      await dialog
        .getByRole("checkbox", { name: "Haldi", exact: true })
        .check();
      await dialog.getByRole("button", { name: "Save Guest" }).click();
      await expect(dialog).toBeHidden();
      await admin.getByRole("tab", { name: "Invitations" }).click();
      const guest = admin.getByRole("row").filter({ hasText: "Haldi Guest" });
      await guest.getByRole("button", { name: "Send Invite" }).click();
      await expect(guest.getByText("Sent", { exact: true })).toBeVisible();
      const link = await emailLink(
        request,
        email("guest"),
        "You're invited to Ananya & Kabir’s Haldi",
        baseURL!,
        "/rsvp/",
      );
      // A fresh context ensures the public RSVP does not rely on an authenticated session.
      const publicContext = await browser.newContext({ baseURL });
      try {
        const rsvp = await publicContext.newPage();
        await visit(rsvp, link);
        await expect(
          rsvp.getByRole("heading", { name: "Haldi", exact: true }),
        ).toBeVisible();
        await rsvp.getByText("Attending", { exact: true }).click();
        await expect(
          rsvp.getByRole("radio", { name: "Attending", exact: true }),
        ).toBeChecked();
        await rsvp.getByRole("button", { name: "Submit RSVP" }).click();
        await expect(
          rsvp.getByText("Your RSVP for Haldi is saved"),
        ).toBeVisible();
        await rsvp.getByRole("button", { name: "Update Response" }).click();
        await rsvp.getByText("Maybe", { exact: true }).click();
        await expect(rsvp.getByRole("radio", { name: "Maybe" })).toBeChecked();
        await rsvp.getByRole("button", { name: "Save updated RSVP" }).click();
        await expect(rsvp.getByRole("status")).toContainText("Maybe");
      } finally {
        await publicContext.close();
      }
      await admin.reload();
      await expect(
        admin
          .getByRole("row")
          .filter({ hasText: "Haldi Guest" })
          .getByText("Maybe", { exact: true }),
      ).toBeVisible();
      await expect(
        admin
          .getByRole("table", { name: "Ceremony RSVP summary" })
          .getByRole("row", { name: /Haldi/ })
          .getByRole("cell"),
      ).toHaveText(["1", "0", "0", "1", "0", "0"]);
    });
    await test.step("Partner invitation uses the local SMTP transport", async () => {
      await visit(admin, "/weddings/" + weddingId);
      await admin.getByRole("button", { name: /^Invite partner/ }).click();
      const dialog = admin.getByRole("dialog");
      await dialog.locator("input[type=email]").fill(email("partner"));
      await dialog
        .getByRole("button", { name: "Send invitation", exact: true })
        .click();
      await emailLink(
        request,
        email("partner"),
        "Partner invitation for Ananya & Kabir",
        baseURL!,
        "/partner-invite/",
      );
    });
    await test.step("Password reset email opens a usable reset link", async () => {
      await visit(operator, "/forgot-password");
      await operator.getByLabel("Email address").fill(email("operator"));
      await operator
        .getByRole("button", { name: "Send reset link", exact: true })
        .click();
      await visit(
        operator,
        await emailLink(
          request,
          email("operator"),
          "Reset your Make My Marriage password",
          baseURL!,
          "/api/auth/reset-password/",
        ),
      );
      await operator
        .getByLabel("New password", { exact: true })
        .fill("FreshWedding42!");
      await operator
        .getByLabel("Confirm new password", { exact: true })
        .fill("FreshWedding42!");
      await operator
        .getByRole("button", { name: "Reset password", exact: true })
        .click();
      await expect(
        operator.getByRole("heading", { name: "Password updated." }),
      ).toBeVisible();
    });
  } catch (error) {
    testFailed = true;
    await Promise.allSettled(
      pages.map(async ({ role, page }) =>
        info.attach(role + " at failure", {
          body: await page.screenshot({ fullPage: true, timeout: 5000 }),
          contentType: "image/png",
        }),
      ),
    );
    throw error;
  } finally {
    await Promise.all(contexts.map(({ context }) => context.close()));
    for (const { role, page } of pages) {
      const video = page.video();
      if (video)
        await info.attach(role + " video", { path: await video.path() });
    }
    const results = await Promise.allSettled([
      db.dropDatabase(),
      cleanMail(request, recipients),
    ]);
    await client.close();
    for (const result of results)
      if (result.status === "rejected")
        await info.attach("Cleanup error", {
          body: String(result.reason),
          contentType: "text/plain",
        });
    if (results.some((result) => result.status === "rejected") && !testFailed)
      throw new Error("Test cleanup failed. See report attachments.");
  }
});
