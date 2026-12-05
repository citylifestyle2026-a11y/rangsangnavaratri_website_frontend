import { createServer } from "node:http";
import { test, expect } from "@playwright/test";

const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aT8AAAAASUVORK5CYII=", "base64");
const profile = { role: "staff", permissionNames: ["read ticketType", "update ticketType", "create ticketType"] };
const day = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const event = { _id: "event", title: "Test event", startDateTime: day, endDateTime: day };
const ticket = { _id: "pass", ticketName: "Original", amount: 10, allowDates: [day], allowDayCount: 1, description: "Original details", availableCount: 5 };

async function setup(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("token", "test-session");
      sessionStorage.setItem("seeded", "1");
    }
  });
  const api = { profileRequests: 0, upload: null, saved: ticket };
  // Chrome omits disk-backed file bytes from intercepted request bodies.
  // Receive multipart requests over HTTP to verify what the browser actually sends.
  const server = createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, PUT", "Access-Control-Allow-Headers": "*" });
      res.end();
      return;
    }
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const form = await new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": req.headers["content-type"] },
    }).formData();
    api.upload = Object.fromEntries(form);
    const bytes = Buffer.from(await api.upload.image.arrayBuffer());
    api.saved = { ...ticket, ticketName: form.get("ticketName"), image: "data:image/png;base64," + bytes.toString("base64") };
    res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    res.end(JSON.stringify({ success: true, data: api.saved }));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  page.once("close", () => server.close());
  await page.route(url => url.pathname.startsWith("/api/"), async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    let json;
    if (path === "/api/auth/profile") {
      api.profileRequests++;
      if (api.onProfile) return api.onProfile(route);
      json = { data: profile };
    } else if (path.endsWith("/ticket-type/events")) {
      json = { events: [event] };
    } else if (path.includes("/get-all-ticket-types/")) {
      json = { ticketTypes: [api.saved], total: 1, page: 1, limit: 10, totalPages: 1 };
    } else if (path.endsWith("/ticket-type/create") || path.endsWith("/ticket-type/update/pass")) {
      return route.continue({ url: "http://127.0.0.1:" + server.address().port + path });
    } else if (path.endsWith("/public/events/event/tickets/pass")) {
      json = { ticket: { ...api.saved, event } };
    } else {
      json = {};
    }
    await route.fulfill({ json });
  });
  return api;
}

const focus = page => page.evaluate(() => window.dispatchEvent(new Event("focus")));

for (const mode of ["Edit", "Add"]) {
  test(mode + " preserves the mounted ticket form and image across profile refresh", async ({ page, context }) => {
    const api = await setup(page);
    await page.goto("/ticket-type/event");
    if (mode === "Edit") {
      await page.getByRole("button", { name: "Action", exact: true }).click();
      await page.getByRole("button", { name: "Edit", exact: true }).click();
    } else {
      await page.getByRole("button", { name: /Create Ticket Type/ }).click();
      await page.getByPlaceholder("Select Allow Dates").click();
      await page.locator(".rdp-day_button:enabled").first().click();
      await page.getByRole("button", { name: "Apply" }).click();
    }
    const modal = page.getByRole("dialog", { name: mode + " Ticket Type" });
    const original = await modal.elementHandle();
    const fields = { ticketName: "Draft Pass", amount: "125", allowDayCount: "1", availableCount: "24", description: "Unsaved Details" };
    for (const [name, value] of Object.entries(fields)) await modal.locator('[name="' + name + '"]').fill(value);

    async function choose(label, name) {
      const chooser = page.waitForEvent("filechooser");
      await modal.getByRole("button", { name: label }).click();
      await (await chooser).setFiles({ name, mimeType: "image/png", buffer: image });
    }
    let pending;
    api.onProfile = route => { pending = route; };
    await choose("Choose image", "first.png");
    const preview = modal.getByAltText("Ticket preview");
    await expect(preview).toHaveAttribute("src", /^blob:/);
    const url = await preview.getAttribute("src");
    const before = api.profileRequests;
    await focus(page);
    await expect.poll(() => Boolean(pending)).toBe(true);
    const other = await context.newPage();
    await other.bringToFront();
    await page.bringToFront();
    await focus(page);
    expect(await original.evaluate(el => el.isConnected)).toBe(true);
    await expect(preview).toHaveAttribute("src", url);
    for (const [name, value] of Object.entries(fields)) await expect(modal.locator('[name="' + name + '"]')).toHaveValue(value);
    expect(api.profileRequests).toBe(before + 1);
    await pending.fulfill({ json: { data: profile } });
    api.onProfile = null;
    await modal.locator("input[type=file]").dispatchEvent("cancel");
    await expect(preview).toHaveAttribute("src", url);
    await choose("Replace image", "replacement.png");
    await expect(modal.getByText("replacement.png")).toBeVisible();
    await modal.getByRole("button", { name: "Remove" }).click();
    await expect(preview).toHaveCount(0);
    await choose("Choose image", "final.png");
    await expect(modal.getByText("final.png")).toBeVisible();
    expect(api.upload).toBeNull();
    await modal.getByRole("button", { name: mode === "Edit" ? "Save" : "Create", exact: true }).click();
    await expect(modal).toHaveCount(0);
    expect(api.upload).toMatchObject({ ...fields, allowDates: JSON.stringify([day]) });
    expect(api.upload.image.name).toBe("final.png");
    expect(Buffer.from(await api.upload.image.arrayBuffer())).toEqual(image);
    await page.goto("/tickets/event/pass");
    const publicImage = page.getByAltText("Draft Pass ticket image");
    await expect(publicImage).toHaveAttribute("src", api.saved.image);
    await expect.poll(() => publicImage.evaluate(el => el.naturalWidth)).toBe(1);
  });
}

test("initial verification, retry, permission revocation and expiry gate the route", async ({ page }) => {
  const api = await setup(page);
  let pending;
  api.onProfile = route => { pending = route; };
  await page.goto("/ticket-type/event");
  await expect.poll(() => Boolean(pending)).toBe(true);
  const create = page.getByRole("button", { name: /Create Ticket Type/ });
  await expect(create).toHaveCount(0);
  await pending.fulfill({ status: 503, json: { message: "Try again" } });
  await expect(page.getByRole("alert")).toContainText("Unable to verify access");
  api.onProfile = null;
  await page.getByRole("button", { name: "Retry" }).click();
  await create.click();
  api.onProfile = route => route.fulfill({ json: { data: { permissionNames: ["read ticketType"] } } });
  await focus(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(create).toHaveCount(0);
  api.onProfile = route => route.fulfill({ json: { data: { permissionNames: [] } } });
  await focus(page);
  await expect(page).toHaveURL(/\/no-access$/);
  api.onProfile = route => route.fulfill({ status: 401, json: { message: "Expired" } });
  await focus(page);
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Admin Sign in", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();
});



test("another tab changing accounts or signing out invalidates the mounted form", async ({ page, context }) => {
  const api = await setup(page);
  await page.goto("/ticket-type/event");
  await page.getByRole("button", { name: /Create Ticket Type/ }).click();
  const other = await context.newPage();
  await other.goto("/favicon.svg");
  api.onProfile = route => route.fulfill({ json: { data: { permissionNames: [] } } });
  await other.evaluate(() => localStorage.setItem("token", "different-session"));
  await expect(page).toHaveURL(/\/no-access$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await other.evaluate(() => localStorage.removeItem("token"));
  await expect(page).toHaveURL(/\/login$/);
});

test("failed sign-in clears prior access and a new login uses the verified role", async ({ page }) => {
  const api = await setup(page);
  await page.goto("/login");
  await expect.poll(() => api.profileRequests).toBe(1);
  await page.route("**/api/auth/login", route => route.fulfill({
    status: 401, json: { message: "Invalid email/mobile or password" },
  }));
  await page.locator("#login").fill("staff@example.test");
  await page.locator("#password").fill("test-only");
  const login = page.getByRole("button", { name: "Login", exact: true });
  await login.click();
  await expect(page.getByRole("alert")).toContainText("Invalid email/mobile or password");
  expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();

  await page.route("**/api/auth/login", route => route.fulfill({
    json: { token: "new-test-session", user: { role: "admin" } },
  }));
  api.onProfile = route => route.fulfill({ json: { data: { role: "staff", permissionNames: [] } } });
  await login.click();
  await expect(page).toHaveURL(/\/no-access$/);
  expect(api.profileRequests).toBe(2);
});
