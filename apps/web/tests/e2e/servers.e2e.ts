import { expect, type Page, test } from "@playwright/test";

const slot = (page: Page) => page.locator('[data-demo="servers"]');
const said = (page: Page) => slot(page).getByRole("status");
const server = (page: Page, name: string) =>
	slot(page).getByRole("switch", { name });
const story = (page: Page, name: string) =>
	slot(page).getByRole("button", { name });
/** The lines that are marked as followed, in the order they are drawn. */
const followed = (page: Page) =>
	slot(page)
		.locator("line[data-followed]")
		.evaluateAll((lines) =>
			lines.map((line) => line.getAttribute("data-link")),
		);

/** Opens the page with Live already chosen, as on a later visit. */
async function openLive(page: Page) {
	await page.addInitScript(() => localStorage.setItem("mode", "live"));
	await page.goto("/");
	await expect(page.locator(".s-turning, [data-turning]")).toHaveCount(0);
	await slot(page).scrollIntoViewIfNeeded();
	await expect(server(page, "Worker 1")).toBeVisible();
}

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test("the still has the same parts, and nothing to press (FR-02)", async ({
	page,
}) => {
	await page.goto("/");
	await expect(slot(page).getByRole("listitem")).toHaveCount(7);
	await expect(slot(page)).toContainText(
		"I used to connect the servers through a WireGuard mesh I configured by hand.",
	);
	await expect(slot(page).locator("button, [role]")).toHaveCount(0);
});

test("a path is shown and explained step by step, and stays with its words (FR-13)", async ({
	page,
}) => {
	await openLive(page);
	const push = story(page, "I push an update");
	await push.click();
	await expect(push).toHaveAttribute("aria-pressed", "true");
	await expect(said(page)).toHaveText(
		"GitHub tells the control server there is new code.",
	);
	expect(await followed(page)).toEqual(["github-control"]);
	await expect(said(page)).toHaveText(
		"GitHub tells the control server there is new code. It signs in to a worker over SSH and swaps in the new version.",
	);
	await expect(slot(page).locator("i")).toHaveCount(0);
	expect(await followed(page)).toEqual(["github-control", "control-worker1"]);
});

test("another story or a server takes over from the one being told", async ({
	page,
}) => {
	await openLive(page);
	await story(page, "I push an update").click();
	await story(page, "Someone opens a site").click();
	await expect(said(page)).toHaveText(/^The address leads straight/);
	expect(await followed(page)).toEqual(["visitors-worker2"]);

	await server(page, "Control server").click();
	await expect(said(page)).toHaveText(/^The control server is off\./);
	expect(await followed(page)).toEqual([]);
	// The story that was cut short doesn't come back.
	await page.waitForTimeout(2_000);
	await expect(said(page)).toHaveText(/^The control server is off\./);
});

test("by keyboard: a server goes off and on, and a story stops there (FR-13, NFR-02)", async ({
	page,
}) => {
	await openLive(page);
	await server(page, "Control server").focus();
	await page.keyboard.press("Tab");
	await expect(server(page, "Worker 1")).toBeFocused();
	await page.keyboard.press("Space");
	await expect(server(page, "Worker 1")).not.toBeChecked();
	await expect(said(page)).toHaveText(
		"Worker 1 is off, and only what runs on it goes down. The other worker does not notice.",
	);
	await expect(slot(page).locator("line[data-cut]")).toHaveCount(4);

	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await expect(story(page, "I push an update")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(said(page)).toHaveText(/Worker 1 is off, so this stops here\./);
	expect(await followed(page)).toEqual(["github-control"]);

	await server(page, "Worker 1").press("Enter");
	await expect(server(page, "Worker 1")).toBeChecked();
	await expect(said(page)).toHaveText("Worker 1 is back.");
	await expect(slot(page).locator("line[data-cut]")).toHaveCount(0);
});

test("with reduced motion the whole path and its words come at once (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await openLive(page);
	await story(page, "A backup runs").click();
	await expect(said(page)).toHaveText(/not a loss\.$/, { timeout: 500 });
	expect(await followed(page)).toEqual(["worker1-backups", "worker2-backups"]);
	await expect(slot(page).locator("i")).toHaveCount(0);
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("turning Live off in the middle of a story brings the still back", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await openLive(page);
	await story(page, "A member writes to a bot").click();
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(slot(page)).toContainText(
		"I used to connect the servers through a WireGuard mesh I configured by hand.",
	);
	await expect(slot(page).locator("button")).toHaveCount(0);
	await page.waitForTimeout(2_000);
	expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 1440]) {
	test(`fits a ${width}px screen, and nothing below moves while a story is told`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await openLive(page);
		const height = async () => (await slot(page).boundingBox())?.height;
		const before = await height();
		for (const name of [
			"I push an update",
			"Someone opens a site",
			"A member writes to a bot",
			"Someone tries to break in",
			"A backup runs",
		]) {
			await story(page, name).click();
			await expect(story(page, name)).toHaveAttribute("aria-pressed", "true");
			expect(await height()).toBe(before);
		}
		for (const name of ["Worker 1", "Worker 2", "Control server"]) {
			// A real press in the middle, so a part that covers it would fail this.
			await server(page, name).click();
			await expect(server(page, name)).not.toBeChecked();
			expect(await height()).toBe(before);
		}
		for (const control of await slot(page).getByRole("button").all()) {
			const box = await control.boundingBox();
			expect(box?.height).toBeGreaterThanOrEqual(44);
		}
		expect(
			await page.evaluate(
				() =>
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth,
			),
		).toBeLessThanOrEqual(0);
	});
}
