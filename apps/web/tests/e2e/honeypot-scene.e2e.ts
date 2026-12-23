import { expect, type Page, test } from "@playwright/test";

const url = "/work/honeypot/";
const steps = ["Post", "Trap", "Compare", "Act", "Report"];

async function expectStep(page: Page, name: string) {
	const scene = page.locator("svg.scene");
	await expect(scene.locator(`[data-step="${name}"]`)).toHaveCSS(
		"opacity",
		"1",
	);
	expect(
		await scene
			.locator("[data-step]")
			.evaluateAll((groups) =>
				groups
					.filter((g) => getComputedStyle(g).opacity !== "0")
					.map((g) => g.getAttribute("data-step")),
			),
	).toEqual([name]);
}

test.describe("Frozen without JavaScript", () => {
	test.use({ javaScriptEnabled: false });
	test("the selected step alone is shown (FR-17)", async ({ page }) => {
		await page.goto(url);
		await expectStep(page, "Post");
		for (const name of [...steps, "Post"]) {
			await page.getByRole("radio", { name, exact: true }).check();
			await expectStep(page, name);
		}
	});
});

test("Report highlights the same differences as Compare (FR-17)", async ({
	page,
}) => {
	await page.goto(url);
	const highlights = (selector: string) =>
		page
			.locator(`svg.scene ${selector} > rect:not(.paper)`)
			.evaluateAll((bars) =>
				bars.map((bar) => bar.matches(".accent, .missing")),
			);
	const posted = await highlights('[data-step="Compare"] > g:first-child');
	expect(posted.filter(Boolean)).toHaveLength(1);
	expect(await highlights('[data-step="Compare"] > g:last-child')).toEqual(
		posted,
	);
	expect(await highlights('[data-step="Report"]')).toEqual(posted);
});

test("Live plays through the five drawings (FR-17)", async ({ page }) => {
	await page.goto(url);
	await page.getByRole("switch", { name: /^Live/ }).click();
	await page.locator("[data-play]").click();
	for (const name of steps.slice(1)) await expectStep(page, name);
});

test("reduced motion changes the drawing immediately (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto(url);
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
	for (const name of steps) {
		await page.getByRole("radio", { name, exact: true }).check();
		expect(
			await page
				.locator("svg.scene")
				.evaluate((svg) => svg.getAnimations({ subtree: true }).length),
		).toBe(0);
		await expectStep(page, name);
	}
});
test("the first load stays under 200 KB (NFR-01)", async ({ page }) => {
	const cdp = await page.context().newCDPSession(page);
	let bytes = 0;
	await cdp.send("Network.enable");
	cdp.on("Network.loadingFinished", (event) => {
		bytes += event.encodedDataLength;
	});
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(url, { waitUntil: "networkidle" });
	console.log(`first load: ${bytes} bytes`);
	expect(bytes).toBeGreaterThan(10_000);
	expect(bytes).toBeLessThan(200_000);
});
