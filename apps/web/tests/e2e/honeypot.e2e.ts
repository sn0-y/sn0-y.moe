import { expect, type Page, test } from "@playwright/test";

const slot = (page: Page) => page.locator('[data-demo="honeypot"]');
const chip = (page: Page, name: string) =>
	slot(page).getByRole("button", { name, exact: true });
const status = (page: Page) => slot(page).getByRole("status");
const SQUARES = "[aria-hidden]:has([data-dark])";
const EDITS = ["Shrink", "Recolour", "Blur", "Scribble", "Crop", "Mirror"];

const FONT = "800 34px Geologica";

async function open(page: Page, path = "/work/honeypot/") {
	await page.goto(path);
	if (path === "/") {
		await page.getByRole("radio", { name: "Honeypot" }).check();
	}
	// The scam has text in it, and is drawn again when its font arrives late.
	await page.evaluate((font) => document.fonts.load(font), FONT);
	await page.getByRole("button", { name: "Go live" }).click();
	await expect(chip(page, "Mirror")).toBeVisible();
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	await expect(page.locator(".s-turning, [data-turning]")).toHaveCount(0);
}

/** The dark squares of both hashes, and what the page says about them. */
async function read(page: Page) {
	const [known = [], found = []] = await slot(page)
		.locator(SQUARES)
		.evaluateAll((grids) =>
			grids.map((grid) =>
				[...grid.children].map((square) => ({
					dark: square.getAttribute("data-dark") === "true",
					marked: square.getAttribute("data-differs") === "true",
				})),
			),
		);
	return {
		known: known.map(({ dark }) => dark),
		found: found.map(({ dark }) => dark),
		marked: found.filter(({ marked }) => marked).length,
		said: Number(await slot(page).locator("strong").textContent()),
	};
}
const apart = (a: boolean[], b: boolean[]) =>
	a.filter((dark, i) => dark !== b[i]).length;

const drawing = (page: Page) =>
	slot(page)
		.locator("canvas")
		.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

test("every edit changes the picture and its hash is worked out again, without canvas filters too (FR-11)", async ({
	page,
}) => {
	// Safari has no `filter` on a canvas.
	await page.addInitScript(() => {
		Reflect.deleteProperty(CanvasRenderingContext2D.prototype, "filter");
	});
	await open(page);
	expect(
		await page.evaluate(() => "filter" in CanvasRenderingContext2D.prototype),
	).toBe(false);
	const untouched = await drawing(page);
	const seen = new Set([untouched]);
	expect(await read(page)).toMatchObject({ marked: 0, said: 0 });

	for (const edit of EDITS) {
		await chip(page, edit).click();
		await expect(chip(page, edit)).toHaveAttribute("aria-pressed", "true");
		await expect.poll(() => drawing(page)).not.toBe(untouched);
		seen.add(await drawing(page));
		const { known, found, marked, said } = await read(page);
		expect(known).toHaveLength(64);
		expect(apart(known, found)).toBe(said);
		expect(marked).toBe(said);
		// As in the prototype: cropping and mirroring move the shapes, so they get past the check.
		const caught = !["Crop", "Mirror"].includes(edit);
		await expect(status(page).locator("p")).toHaveText([
			caught
				? `${said} of 64 squares differ. Close enough to be the same picture.`
				: `${said} of 64 squares differ. Too different to be the known scam.`,
			caught ? "Caught by its picture" : "Slipped past the picture check",
		]);
		await chip(page, edit).click();
		// Compared here, because `toBe` spends the whole wait on showing how two long texts differ.
		await expect
			.poll(
				async () => (await drawing(page)) === untouched,
				`${edit} is undone in the picture`,
			)
			.toBe(true);
	}
	// Each edit does something of its own.
	expect(seen.size).toBe(EDITS.length + 1);
});

test("a font that arrives late changes both pictures, so they still match", async ({
	page,
}) => {
	let answer = () => {};
	const held = new Promise<void>((done) => {
		answer = done;
	});
	await page.route("**/*.woff2", async (route) => {
		await held;
		await route.continue();
	});
	await page.goto("/work/honeypot/", { waitUntil: "commit" });
	await page.getByRole("button", { name: "Go live" }).click();
	await expect(chip(page, "Mirror")).toBeVisible();
	const early = await drawing(page);
	expect((await read(page)).said).toBe(0);
	answer();
	await expect.poll(() => drawing(page)).not.toBe(early);
	expect((await read(page)).said).toBe(0);
});

test("the trap channel catches any picture, and elsewhere a normal one is left alone (FR-11)", async ({
	page,
}) => {
	await open(page, "/");
	await chip(page, "A normal picture").click();
	await expect(status(page)).toContainText("Left alone");
	await expect(slot(page).getByRole("img")).toHaveAccessibleName(
		"Drawing of a penguin on ice",
	);
	await chip(page, "# do-not-post-here").click();
	for (const picture of ["A normal picture", "A known scam"]) {
		await chip(page, picture).click();
		await expect(status(page)).toContainText("Caught by the trap channel");
		for (const edit of EDITS) {
			await chip(page, edit).click();
			await expect(status(page)).toContainText("Caught by the trap channel");
		}
	}
	await chip(page, "# general").click();
	await expect(status(page)).toContainText("Caught by its picture");
});

test("the still shows what the demo gives for the same picture", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("radio", { name: "Honeypot" }).check();
	await expect(slot(page).getByRole("img")).toHaveAccessibleName(
		"Made-up scam picture offering free coins",
	);
	const still = await read(page);
	expect(still.said).toBe(apart(still.known, still.found));
	const words = await slot(page).locator("ul").innerText();
	await expect(slot(page)).toContainText("Caught by its picture");

	await open(page, "/");
	await chip(page, "Shrink").click();
	await chip(page, "Recolour").click();
	await expect(status(page)).toContainText("Caught by its picture");
	const demo = await read(page);
	// Not to the last square, because each system draws letters a little differently.
	expect(apart(still.known, demo.known)).toBeLessThanOrEqual(3);
	expect(apart(still.found, demo.found)).toBeLessThanOrEqual(3);
	expect(await slot(page).locator("ul").innerText()).toBe(words);
});

test("it works by keyboard, and with reduced motion nothing moves (NFR-02, NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page);
	await chip(page, "A known scam").focus();
	const order = ["A normal picture", ...EDITS, "# general"];
	for (const name of order) {
		await page.keyboard.press("Tab");
		await expect(chip(page, name)).toBeFocused();
	}
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Space");
	await expect(status(page)).toContainText("Slipped past the picture check");
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Enter");
	await expect(status(page)).toContainText("Caught by the trap channel");
	await expect(chip(page, "# do-not-post-here")).toBeFocused();
});

for (const width of [320, 390, 768, 1440]) {
	const side = width < 760 ? 112 : 132;
	for (const path of ["/", "/work/honeypot/"]) {
		test(`it fits a ${width}px screen on ${path}`, async ({ page }) => {
			await page.setViewportSize({ width, height: 844 });
			await open(page, path);
			for (const button of await slot(page).getByRole("button").all()) {
				const box = await button.boundingBox();
				expect(box?.height).toBeGreaterThanOrEqual(44);
				expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
			}
			// Its styles have to come along with Live on a page that only has the picture.
			const squares = await slot(page).locator(SQUARES).last().boundingBox();
			expect(squares?.width).toBe(side);
			expect(squares?.height).toBe(side);
			expect((squares?.x ?? 0) + side).toBeLessThanOrEqual(width);
			expect(
				await page.evaluate(
					() =>
						document.documentElement.scrollWidth -
						document.documentElement.clientWidth,
				),
			).toBeLessThanOrEqual(0);
		});
	}
}

test("both pages say the real one is in use", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("radio", { name: "Honeypot" }).check();
	await expect(
		page.getByText(
			"It's already in use, with Game Test Pilot and Ordinary Oddness next.",
		),
	).toBeVisible();
	await page.goto("/work/honeypot/");
	await expect(page.locator('dt:text-is("Status") + dd')).toHaveText("In use");
});
