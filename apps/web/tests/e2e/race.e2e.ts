import { expect, type Page, test } from "@playwright/test";

const race = (page: Page) => page.locator('[data-demo="race"]');
const start = (page: Page) =>
	race(page).getByRole("button", { name: /Start race|Race again|Draw again/ });
const message = (page: Page) => race(page).getByRole("status");
const picture = (page: Page) => race(page).getByRole("img");
const name = (page: Page, row: number) =>
	race(page).getByLabel(`Name ${row}`, { exact: true });

/** The names in the order they finished, as the picture is described. */
async function finished(page: Page): Promise<string[]> {
	const label = await picture(page).getAttribute("aria-label");
	return label?.split("finished in this order: ")[1]?.split(", ") ?? [];
}

/** Waits for Live and goes to the demo, which starts when it comes near the screen. */
async function arrive(page: Page) {
	await expect(page.locator("html")).toHaveAttribute("data-theme", /^live/);
	await expect(page.locator(".s-turning, [data-turning]")).toHaveCount(0);
	await race(page).scrollIntoViewIfNeeded();
	await expect(start(page)).toBeVisible();
}

/** Opens the project's page with Live on. */
async function open(page: Page) {
	await page.goto("/work/prize-draw/");
	await page.evaluate(() => localStorage.setItem("mode", "live"));
	await page.reload();
	await arrive(page);
}

/** From here on, time only passes when a test says so. */
async function holdTime(page: Page) {
	await page.clock.install();
	await page.clock.pauseAt(Date.now() + 60_000);
}

const pixels = (page: Page) =>
	picture(page).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test("the order is fixed before anything moves, and the race ends in it (FR-07)", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.addInitScript(() => {
		const { getRandomValues } = crypto;
		Object.assign(window, { draws: 0 });
		crypto.getRandomValues = ((box: Uint32Array<ArrayBuffer>) => {
			(window as unknown as { draws: number }).draws++;
			return getRandomValues.call(crypto, box);
		}) as typeof getRandomValues;
	});
	const draws = () =>
		page.evaluate(() => (window as unknown as { draws: number }).draws);
	await open(page);
	await holdTime(page);
	await expect(message(page)).toHaveText(
		"One ticket per day: 25 tickets in the hat.",
	);
	expect(await draws()).toBe(0);

	await start(page).click();
	await expect(message(page)).toHaveText("The result is already fixed. 2");
	const drawn = await draws();
	expect(drawn).toBeGreaterThan(0);
	const waiting = await pixels(page);
	await page.clock.runFor(1_000);
	await expect(message(page)).toHaveText("The result is already fixed. 1");
	expect(await pixels(page)).toBe(waiting);

	await page.clock.runFor(2_000);
	await expect(message(page)).toHaveText(/^\w+ leads$/);
	expect(await pixels(page)).not.toBe(waiting);

	// A change of the list now doesn't touch the race that is running, and neither does another press.
	await name(page, 1).fill("Late");
	// Forced, because Playwright waits for a button that says it is disabled.
	await start(page).click({ force: true });
	await expect(message(page)).toHaveText(/^\w+ leads$/);

	await page.clock.runFor(12_000);
	const order = await finished(page);
	expect([...order].sort()).toEqual([
		"Amna",
		"Bilal",
		"Chen",
		"Dana",
		"Emir",
		"Farah",
	]);
	await expect(message(page)).toHaveText(
		`${order[0]} wins. Second: ${order[1]}.`,
	);
	await expect(start(page)).toHaveText("Race again");
	expect(await draws()).toBe(drawn);

	// At rest it draws nothing more.
	await page.evaluate(() => {
		CanvasRenderingContext2D.prototype.clearRect = () => {
			throw new Error("Drawn again");
		};
	});
	await page.clock.runFor(1_000);
	expect(errors).toEqual([]);
});

test("names can be entered, and stay in the browser (FR-07)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page);
	const requests: string[] = [];
	page.on("request", (request) =>
		requests.push(`${request.url()} ${request.postData()}`),
	);
	await name(page, 1).fill("Zahra");
	await name(page, 2).fill("");
	await race(page).getByLabel("Days for Zahra").fill("7");
	await race(page).getByLabel("Days for Chen").fill("0");
	await expect(message(page)).toHaveText(
		"One ticket per day: 18 tickets in the hat.",
	);
	await start(page).click();
	expect((await finished(page)).sort()).toEqual([
		"Dana",
		"Emir",
		"Farah",
		"Zahra",
	]);

	expect(requests).toEqual([]);
	expect(
		await page.evaluate(() =>
			JSON.stringify([
				{ ...localStorage },
				{ ...sessionStorage },
				document.cookie,
				location.href,
			]),
		),
	).not.toContain("Zahra");
	// Some browsers send text away to check its spelling.
	await expect(name(page, 1)).toHaveAttribute("spellcheck", "false");
	await expect(name(page, 1)).toHaveAttribute("autocomplete", "off");
});

test("says what to do when too few people can race", async ({ page }) => {
	await open(page);
	for (const row of [1, 2, 3, 4, 5]) await name(page, row).fill(" ");
	await start(page).click();
	await expect(message(page)).toHaveText(
		"At least two people need a name and a day.",
	);
	await expect(start(page)).toHaveText("Start race");
	await name(page, 1).fill("Amna");
	await expect(message(page)).toHaveText(
		"One ticket per day: 11 tickets in the hat.",
	);
});

test("works by keyboard, and the button keeps the focus (NFR-02)", async ({
	page,
}) => {
	await open(page);
	await name(page, 6).focus();
	await page.keyboard.press("ControlOrMeta+a");
	await page.keyboard.type("Gus");
	await page.keyboard.press("Tab");
	await page.keyboard.press("ArrowLeft");
	await expect(message(page)).toContainText("24 tickets");
	await page.keyboard.press("Tab");
	await expect(start(page)).toBeFocused();
	await holdTime(page);
	await page.keyboard.press("Enter");
	await expect(message(page)).toContainText("already fixed");
	await expect(start(page)).toBeFocused();
	await expect(start(page)).toHaveAttribute("aria-disabled", "true");
	await page.clock.runFor(14_000);
	await expect(message(page)).toContainText("wins. Second:");
	await expect(start(page)).toBeFocused();
	expect(await finished(page)).toContain("Gus");
	await page.keyboard.press("Space");
	await expect(message(page)).toContainText("already fixed");
});

test("with reduced motion the result shows at once (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page);
	await holdTime(page);
	await start(page).click();
	await expect(message(page)).toHaveText(/^\w+ wins\.$/);
	await expect(start(page)).toHaveText("Draw again");
	expect(await finished(page)).toHaveLength(6);
	const shown = await pixels(page);
	await page.clock.runFor(2_000);
	expect(await pixels(page)).toBe(shown);
});

test("turning Live off during a race stops it and brings the still back", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await open(page);
	await start(page).click();
	await expect(message(page)).toContainText("leads");
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(race(page).locator("canvas")).toHaveCount(0);
	await expect(race(page).getByRole("img")).toBeVisible();
	await page.waitForTimeout(200);
	expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 1440]) {
	test(`fits a ${width}px screen with the longest names`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.setViewportSize({ width, height: 844 });
		await open(page);
		for (const home of [false, true]) {
			if (home) {
				await page.goto("/");
				await page.getByRole("radio", { name: "Prize draw" }).check();
				await arrive(page);
			}
			for (const row of [1, 2, 3]) await name(page, row).fill("W".repeat(24));
			await start(page).click();
			await expect(message(page)).toContainText("wins");
			for (const control of await race(page).locator("input, button").all()) {
				const box = await control.boundingBox();
				expect(box?.height).toBeGreaterThanOrEqual(44);
				expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
			}
			expect(
				await page.evaluate(
					() =>
						document.documentElement.scrollWidth -
						document.documentElement.clientWidth,
				),
			).toBeLessThanOrEqual(0);
		}
	});
}
