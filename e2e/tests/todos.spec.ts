import { expect, test } from "@playwright/test";

// One realistic user journey through the whole stack: browser → Vite → Express → SQLite.
test("user can add, complete and delete a todo", async ({ page }) => {
  // A unique title keeps the test independent of any other data.
  const title = `Buy milk ${Date.now()}`;

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fulldo" })).toBeVisible();

  // Add
  await page.getByRole("textbox", { name: "New todo" }).fill(title);
  await page.getByRole("button", { name: "Add" }).click();
  const checkbox = page.getByRole("checkbox", { name: title });
  await expect(checkbox).toBeVisible();
  await expect(checkbox).not.toBeChecked();

  // Complete – and verify it was persisted by reloading the page
  // `click()` + auto-retrying `expect` (instead of `check()`), because the optimistic
  // update is applied asynchronously, a few milliseconds after the click.
  const saved = page.waitForResponse(
    (res) => res.request().method() === "PATCH" && res.url().includes("/api/todos/"),
  );
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: title })).toBeChecked();

  // Delete
  await page.getByRole("button", { name: `Delete "${title}"` }).click();
  await expect(page.getByRole("checkbox", { name: title })).toHaveCount(0);
});

test("shows a validation error for an empty title", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Add" }).click();

  await expect(page.getByRole("alert")).toHaveText("Title is required");
});
