import { expect, type Page, test } from "@playwright/test";

// The leak tracing demo (FR-09). Its method is tested in leak.test.ts. This is the picture, in a real browser.
const TESTERS = ["Amna", "Bilal", "Chen", "Dana"];
const PAGES = ["/", "/work/leak-tracing/"];
const CHANGES = ["Shrink", "Compress", "Recolour", "Crop"];

const leak = (page: Page) => page.locator('[data-demo="leak"]');
const press = (page: Page, name: string) =>
	leak(page).getByRole("button", { name, exact: true }).click();
const matches = (page: Page) =>
	leak(page).getByRole("listitem").allInnerTexts();

// Live starts at once, without a turn of the emblem. The demo has to do everything it does with motion (NFR-03).
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** A short code for what the canvas shows. */
const shown = (page: Page) =>
	leak(page)
		.locator("canvas")
		.evaluate((canvas: HTMLCanvasElement) => {
			const { data = [] } =
				canvas
					.getContext("2d")
					?.getImageData(0, 0, canvas.width, canvas.height) ?? {};
			let code = 0;
			for (const value of data) code = (Math.imul(code, 31) + value) | 0;
			return code;
		});

async function open(page: Page, path = "/") {
	await page.goto(path);
	await page.getByRole("button", { name: "Go live" }).click();
	await expect(leak(page).getByRole("status")).toHaveText(/copy$/);
}

for (const path of PAGES) {
	test(`reads back whose copy it was, on ${path}`, async ({ page }) => {
		await open(page, path);
		for (const name of TESTERS) {
			await press(page, name);
			await expect(leak(page).getByRole("status")).toHaveText(
				`It was ${name}'s copy`,
			);
			await expect(
				leak(page).getByRole("button", { name, exact: true }),
			).toHaveAttribute("aria-pressed", "true");
		}
	});
}

test("each way to hide it changes the picture, and it is read again", async ({
	page,
}) => {
	await open(page);
	const untouched = { picture: await shown(page), read: await matches(page) };
	const pictures = new Set([untouched.picture]);
	for (const change of CHANGES) {
		await press(page, change);
		await expect.poll(() => shown(page), change).not.toBe(untouched.picture);
		expect(await matches(page), change).not.toEqual(untouched.read);
		await expect(leak(page).getByRole("status")).toHaveText(
			"It was Chen's copy",
		);
		pictures.add(await shown(page));
		await press(page, change);
		await expect.poll(() => shown(page), change).toBe(untouched.picture);
		expect(await matches(page), change).toEqual(untouched.read);
	}
	expect(pictures.size).toBe(CHANGES.length + 1);
});

for (const first of ["", "Shrink", "Compress", "Shrink + Compress"]) {
	test(`finds the right tester whatever is done to the copy: ${first || "neither shrunk nor compressed"}`, async ({
		page,
	}) => {
		await open(page);
		for (const change of first.split(" + ").filter(Boolean)) {
			await press(page, change);
		}
		// Neither of the other two, then one, both, and the other one.
		for (const next of ["", "Recolour", "Crop", "Recolour"]) {
			if (next) await press(page, next);
			// Each name differs from the one before, so an old reading can't pass for a new one.
			for (const name of TESTERS) {
				await press(page, name);
				await expect(leak(page).getByRole("status")).toHaveText(
					`It was ${name}'s copy`,
				);
			}
		}
	});
}

test("shows the mark, and hides it again", async ({ page }) => {
	await open(page);
	const plain = await shown(page);
	const read = await matches(page);
	await press(page, "Show the mark");
	await expect.poll(() => shown(page)).not.toBe(plain);
	// It is only for looking at: the reading is of the copy itself.
	expect(await matches(page)).toEqual(read);
	await press(page, "Show the mark");
	await expect.poll(() => shown(page)).toBe(plain);
});

// The numbers are Chromium's. Safari shrinks and compresses a little differently and reads 49% where this says 46%.
test("the still says what the demo reads", async ({ page }) => {
	await page.goto("/");
	const still = await matches(page);
	await expect(leak(page)).toContainText("It was Chen's copy");
	await expect(leak(page).getByRole("button")).toHaveCount(0);
	await open(page);
	await press(page, "Shrink");
	await press(page, "Compress");
	await expect.poll(() => matches(page)).toEqual(still);
});

test("a slow change never replaces a newer one", async ({ page }) => {
	await page.addInitScript(() => {
		const { decode } = HTMLImageElement.prototype;
		HTMLImageElement.prototype.decode = async function () {
			await new Promise((done) => setTimeout(done, 400));
			return decode.call(this);
		};
	});
	await open(page);
	const plain = await shown(page);
	await press(page, "Compress");
	await press(page, "Compress");
	await page.waitForTimeout(800);
	expect(await shown(page)).toBe(plain);
});

test("a change that can't be made gives the still back", async ({ page }) => {
	await page.addInitScript(() => {
		HTMLImageElement.prototype.decode = () =>
			Promise.reject(new Error("Broken on purpose"));
	});
	await open(page);
	await press(page, "Compress");
	await expect(leak(page).locator("img")).toBeVisible();
	await expect(leak(page).getByRole("button")).toHaveCount(0);
});

test("names and highlights nobody when nothing can be read", async ({
	page,
}) => {
	// Some browsers hide what is on a canvas, to stop sites from telling visitors apart.
	await page.addInitScript(() => {
		const { getImageData } = CanvasRenderingContext2D.prototype;
		CanvasRenderingContext2D.prototype.getImageData = function (...args) {
			const picture = getImageData.apply(this, args);
			picture.data.fill(255);
			return picture;
		};
	});
	await page.goto("/");
	await page.getByRole("button", { name: "Go live" }).click();
	await expect(leak(page).getByRole("status")).toHaveText(
		"Too little left to be sure",
	);
	const weights = await leak(page)
		.getByRole("listitem")
		.evaluateAll((rows) => rows.map((row) => getComputedStyle(row).fontWeight));
	expect(new Set(weights).size).toBe(1);
});

test("works with a keyboard alone (NFR-02)", async ({ page }) => {
	await open(page);
	await leak(page).focus();
	for (const name of [...TESTERS, ...CHANGES, "Show the mark"]) {
		await page.keyboard.press("Tab");
		await expect(
			leak(page).getByRole("button", { name, exact: true }),
		).toBeFocused();
	}
	await leak(page).getByRole("button", { name: "Dana" }).focus();
	await page.keyboard.press("Space");
	await expect(leak(page).getByRole("status")).toHaveText("It was Dana's copy");
	await expect(
		leak(page).getByRole("group", { name: "Who leaks it?" }),
	).toBeVisible();
	await expect(
		leak(page).getByRole("group", { name: "Now try to hide it" }),
	).toBeVisible();
});

for (const path of PAGES) {
	for (const width of [320, 390, 768, 1440]) {
		test(`fits ${width}px on ${path}`, async ({ page }) => {
			await page.setViewportSize({ width, height: 844 });
			await open(page, path);
			const picture = await leak(page).locator("canvas").boundingBox();
			const who = await leak(page).getByRole("group").first().boundingBox();
			const row = await leak(page).getByRole("listitem").first().boundingBox();
			if (!picture || !who || !row) throw new Error("Something isn't shown");
			// Side by side where there is room, and one below the other on a phone.
			if (width < 760) {
				expect(who.y).toBeGreaterThan(picture.y + picture.height);
			} else expect(who.x).toBeGreaterThan(picture.x + picture.width);
			// The name, the bar and the number are on one line.
			expect(row.height).toBeLessThan(32);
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
