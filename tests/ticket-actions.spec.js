import { test, expect } from "@playwright/test";

test("approved ticket actions use the issued ticket ID", async ({page}) => {
  await page.addInitScript(() => localStorage.setItem("customerToken","fixture"));
  const ticket = {_id:"issued-one", ticketNumber:"T-1", status:"Active", bookingStatus:"Approved", issuanceStatus:"Issued", actionsEligible:true, cancelEligible:true, eventName:"Fixture", bookingRequestId:"request-one"};
  let cancelled = false;
  await page.route(url => url.pathname.startsWith("/api/"), async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/issued-one/download")) return route.fulfill({contentType:"application/pdf",body:"%PDF-1.7"});
    if (path.endsWith("/issued-one/cancel")) cancelled = true;
    const json = path.endsWith("/customer/tickets") ? {data:[ticket]} : path.endsWith("/booking-requests") ? {bookings:[]} : {};
    await route.fulfill({json});
  });
  await page.goto("/my-tickets");
  await page.getByRole("tab",{name:/^Approved/}).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button",{name:"Download for ticket T-1"}).click();
  expect((await download).suggestedFilename()).toBe("T-1.pdf");
  await page.getByRole("button",{name:"Cancel for ticket T-1"}).click();
  await page.getByLabel("Reason",{exact:true}).selectOption("Plans changed");
  await page.getByRole("dialog").getByRole("button",{name:"Cancel Pass"}).click();
  await expect.poll(()=>cancelled).toBe(true);
  await page.getByRole("button",{name:"Transfer for ticket T-1"}).click();
  await expect(page).toHaveURL(/transfer-ticket\/issued-one$/);
});
