import { expect, test } from "@playwright/test";

test("the home page loads without errors or scripts", async ({ page }) => {
	const errors: string[] = [];
	const scripts: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("request", (request) => {
		if (request.resourceType() === "script") scripts.push(request.url());
	});

	const response = await page.goto("/");

	expect(response?.status()).toBe(200);
	await expect(page).toHaveTitle("sn0-y");
	await expect(
		page.getByRole("heading", { level: 1, name: "sn0-y" }),
	).toBeVisible();
	expect(errors).toEqual([]);
	expect(scripts).toEqual([]);
});
