import { expect, test } from "@playwright/test";
import { rules } from "../../src/live/demos/moderation/rules";

for (const path of ["/", "/work/oo-moderation-center/"]) {
	test(`FR-18 private replies and keyboard reset on ${path}`, async ({
		page,
	}) => {
		await page.addInitScript(() => localStorage.setItem("mode", "live"));
		await page.goto(path);
		if (path === "/")
			await page.getByRole("radio", { name: "OO Moderation Center" }).check();
		const demo = page.locator('[data-demo="moderation"]');
		await demo.scrollIntoViewIfNeeded();
		const select = demo.getByRole("combobox", { name: "Rule" });
		for (const [i, rule] of rules.entries()) {
			await select.selectOption(String(i));
			await expect(demo).toContainText(rule[1]);
			await demo.getByRole("button", { name: "Post reminder" }).press("Enter");
			await expect(demo.getByRole("button", { name: "English" })).toBeFocused();
			for (const [j, lang] of ["en", "ja", "ko", "zh-Hant"].entries()) {
				await demo.locator(`button[lang='${lang}']`).press("Enter");
				await expect(demo.locator("section").first().locator("p")).toHaveText(
					rule[1],
				);
				await expect(demo.locator("[aria-live] p")).toHaveText(rule[j + 1]);
				await expect(demo.locator("[aria-live] p")).toHaveAttribute(
					"lang",
					lang,
				);
			}
			await demo.getByRole("button", { name: "Reset" }).press("Enter");
			await expect(select).toBeFocused();
			await expect(select).toHaveValue("0");
			await expect(demo.locator("[aria-live] p")).toHaveCount(0);
		}
	});
}

test("FR-17 the reminder scene follows all five steps without scripts", async ({
	browser,
}) => {
	const page = await browser.newPage({
		javaScriptEnabled: false,
		viewport: { width: 390, height: 844 },
	});
	await page.goto("/work/oo-moderation-center/");
	for (let step = 1; step <= 5; step++) {
		await page.locator(`#step-${step}`).check();
		for (const [name, from] of [
			["sheet", 2],
			["languages", 4],
			["reply", 5],
		] as const)
			await expect(page.locator(`.scene .${name}`)).toHaveCSS(
				"opacity",
				step >= from ? "1" : "0",
			);
	}
	await page.close();
});
