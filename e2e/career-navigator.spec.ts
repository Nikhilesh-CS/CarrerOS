import { expect, test } from "@playwright/test";

test("a learner can create a roadmap and save semester context", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Who do you want to become?" })).toBeVisible();
  await page.getByRole("button", { name: "Cybersecurity Protect systems and investigate threats" }).click();
  await page.getByRole("button", { name: "Continue →" }).click();
  await page.getByRole("button", { name: "Continue →" }).click();
  await page.getByRole("button", { name: "10 hours per week" }).click();
  await page.getByRole("button", { name: "Create my roadmap →" }).click();
  await expect(page.getByRole("heading", { name: "Your career, understood." })).toBeVisible();
  await page.getByRole("button", { name: "Semester setup" }).click();
  await expect(page.getByRole("heading", { name: "Tell CareerOS about your semester." })).toBeVisible();
  await page.getByLabel("Subjects").fill("Data Structures, Operating Systems");
  await page.getByRole("button", { name: "Save semester context" }).click();
  await expect(page.getByRole("heading", { name: "Tell CareerOS about your semester." })).not.toBeVisible();
});
