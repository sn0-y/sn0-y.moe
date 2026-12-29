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
		await demo.getByLabel("Explore").selectOption("rules");
		const select = demo.getByRole("combobox", { name: "Rule" });
		for (const [i, rule] of rules.entries()) {
			await select.selectOption(String(i));
			await expect(demo).toContainText(rule[1]);
			await demo.getByRole("button", { name: "Post reminder" }).press("Enter");
			await expect(demo.getByRole("button", { name: "English" })).toBeFocused();
			for (const [j, lang] of ["en", "ja", "ko", "zh-Hant"].entries()) {
				await demo.locator(`button[lang='${lang}']`).press("Enter");
				await expect(
					demo.locator("section:visible").first().locator("p"),
				).toHaveText(rule[1]);
				await expect(demo.locator("[aria-atomic] p")).toHaveText(rule[j + 1]);
				await expect(demo.locator("[aria-atomic] p")).toHaveAttribute(
					"lang",
					lang,
				);
			}
			await demo.getByRole("button", { name: "Reset" }).press("Enter");
			await expect(select).toBeFocused();
			await expect(select).toHaveValue("0");
			await expect(demo.locator("[aria-atomic] p")).toHaveCount(0);
		}
	});
}

test("FR-17 the report scene follows all five steps without scripts", async ({
	browser,
}) => {
	const page = await browser.newPage({
		javaScriptEnabled: false,
		viewport: { width: 390, height: 844 },
	});
	await page.goto("/work/oo-moderation-center/");
	await expect(page.locator(".features details")).toHaveCount(10);
	await expect(page.locator(".features details[open]")).toHaveCount(1);
	for (const fold of await page.locator(".features details").all()) {
		if (!(await fold.evaluate((el) => el.hasAttribute("open"))))
			await fold.locator("summary").press("Enter");
		await expect(fold.locator("p")).toBeVisible();
	}
	for (let step = 1; step <= 5; step++) {
		await page.locator(`#step-${step}`).check();
		for (const [name, from] of [
			["claim", 2],
			["evidence", 3],
			["review", 4],
			["notice", 5],
		] as const)
			await expect(page.locator(`.scene .${name}`)).toHaveCSS(
				"opacity",
				step >= from ? "1" : "0",
			);
	}
	await page.close();
});

for (const path of ["/", "/work/oo-moderation-center/"]) {
	test(`FR-18 shared case and private fields on ${path}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.addInitScript(() => localStorage.setItem("mode", "live"));
		await page.goto(path);
		if (path === "/")
			await page.getByRole("radio", { name: "OO Moderation Center" }).check();
		const demo = page.locator('[data-demo="moderation"]');
		await demo.scrollIntoViewIfNeeded();
		const explore = demo.getByLabel("Explore");
		const press = (name: string) =>
			demo.getByRole("button", { name, exact: true }).press("Enter");
		await expect(explore).toHaveValue("reports");
		await press("Claim report");
		await expect(demo.getByRole("img")).toBeVisible();
		await press("Remove message");
		await demo.getByLabel("Reason").selectOption("No credit");
		await demo
			.getByRole("combobox", { name: "Evidence", exact: true })
			.selectOption("Missing");
		await press("Preview strike");
		await expect(demo.getByRole("alert")).toContainText("Explain");
		await explore.selectOption("channel");
		await explore.selectOption("reports");
		await expect(demo.getByLabel("Reason")).toHaveValue("No credit");
		await demo
			.getByLabel("Evidence explanation")
			.selectOption("Staff archive unavailable");
		await press("Preview strike");
		await press("Cancel");
		await press("Preview strike");
		await press("Confirm strike");
		await press("Review strike");
		await press("Approve ban");
		await press("View staff case file");
		await press("Add staff note");
		await expect(demo).toContainText("Check the original artist");
		await press("View member profile");
		await expect(demo).not.toContainText("Check the original artist");
		await expect(demo).not.toContainText("Staff archive unavailable");
		await press("Appeal ban");
		await press("Turn off direct messages");
		await press("Open inbox");
		await expect(demo).toContainText("Private notice · No credit");
		await press("View staff case file");
		await press("Revoke and lift restriction");
		await press("View member profile");
		await expect(demo).toContainText("Revoked · Active restriction · None");
		await explore.selectOption("reports");
		await press("Reset");
		await expect(
			demo.getByRole("button", { name: "Claim report" }),
		).toBeFocused();
		await press("Claim report");
		await press("Dismiss report");
		await expect(demo).toContainText("Dismissed");
		const mode = page.getByRole("switch", { name: /^Live/ });
		await mode.click();
		await expect(explore).toHaveCount(0);
		await mode.click();
		await demo.scrollIntoViewIfNeeded();
		await expect(explore).toHaveValue("reports");
		await expect(
			demo.getByRole("button", { name: "Claim report" }),
		).toBeVisible();
	});
}
test("FR-18 independent entry points and resets", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("mode", "live"));
	await page.goto("/work/oo-moderation-center/");
	const demo = page.locator('[data-demo="moderation"]');
	await demo.scrollIntoViewIfNeeded();
	const explore = demo.getByLabel("Explore");
	const press = (name: string) =>
		demo.getByRole("button", { name, exact: true }).press("Enter");
	for (const [id, buttons, result] of [
		[
			"review",
			["Start sample strike review", "Use temporary timeout"],
			"Timeout · 24 hours",
		],
		[
			"files",
			[
				"Complete case",
				"Correct reason",
				"Add staff note",
				"Edit staff note",
				"Remove staff note",
				"Revoke and keep restriction",
			],
			"Restriction · Mute",
		],
		[
			"member",
			["Try a sample strike", "Turn off direct messages", "Open inbox"],
			"Private notice",
		],
		[
			"leak",
			[
				"Save evidence and remove post",
				"Request explanation",
				"Reply that it was a mistake",
				"Send agreement",
				"Accept agreement",
				"Unmute Mira",
			],
			"Mira can speak again",
		],
		["actions", ["Cancel", "Confirm action"], "Applied · Timeout"],
		[
			"channel",
			[
				"Enable slowmode",
				"Lock channel",
				"Unlock channel",
				"Restore channel settings",
				"Preview cleanup",
				"Cancel",
				"Preview cleanup",
				"Apply cleanup",
			],
			"Slowmode off · 8 messages",
		],
		[
			"settings",
			[
				"Switch to server lead",
				"Preview erasure",
				"Cancel",
				"Preview erasure",
				"Confirm erasure",
			],
			"0 notices · 2 staff notes",
		],
		["stats", ["Show February"], "Median first response · 7 minutes"],
	] as const) {
		await explore.selectOption(id);
		const first = demo.getByRole("button").first();
		const label = await first.innerText();
		for (const button of buttons) await press(button);
		await expect(
			demo.getByText(result, { exact: false }).first(),
		).toBeVisible();
		await press("Reset");
		await expect(first).toHaveText(label);
		await expect(
			id === "actions" ? demo.getByRole("combobox", { name: "Action" }) : first,
		).toBeFocused();
	}
});
