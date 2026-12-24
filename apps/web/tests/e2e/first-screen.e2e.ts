import { expect, type Page, test } from "@playwright/test";

const mode = (page: Page) => page.getByRole("switch", { name: /^Live/ });
const canvas = (page: Page) => page.locator(".s-ice canvas");
const pieces = (page: Page) =>
	page
		.locator(".s-shards svg > g")
		.evaluateAll((all) => all.map((el) => el.getAttribute("transform")));
const ice = (page: Page) =>
	canvas(page).evaluate((el: HTMLCanvasElement) => el.toDataURL());

async function goLive(page: Page) {
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	await expect(page.locator(".s-turning, [data-turning], .s-seam")).toHaveCount(
		0,
	);
}

/** Counts what the first screen draws: floes on the canvas, and pieces of the emblem. */
async function countDraws(page: Page) {
	await page.addInitScript(() => {
		const counts = { ice: 0, emblem: 0 };
		Object.assign(window, { counts });
		const { drawImage } = CanvasRenderingContext2D.prototype;
		CanvasRenderingContext2D.prototype.drawImage = function (
			this: CanvasRenderingContext2D,
			...args: unknown[]
		) {
			if (this.canvas.closest(".s-ice")) counts.ice++;
			Reflect.apply(drawImage, this, args);
		} as typeof drawImage;
		const { setAttribute } = Element.prototype;
		Element.prototype.setAttribute = function (name, value) {
			if (name === "transform" && this.closest(".s-shards")) counts.emblem++;
			setAttribute.call(this, name, value);
		};
	});
	return () =>
		page.evaluate(() => ({
			...(window as unknown as { counts: { ice: number; emblem: number } })
				.counts,
		}));
}

/** Lets the page draw five frames, however long they take. What moves is drawn in each of them. */
const frames = (page: Page) =>
	page.evaluate(async () => {
		for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
	});

/** Waits until nothing is drawn any more, and returns the counts. */
async function rest(page: Page, draws: Awaited<ReturnType<typeof countDraws>>) {
	let now = await draws();
	await expect(async () => {
		const before = now;
		await frames(page);
		now = await draws();
		expect(now.ice).toBeGreaterThan(0);
		expect(now.emblem).toBeGreaterThan(0);
		expect(now).toEqual(before);
	}).toPass({ intervals: [50] });
	return now;
}

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test("the ice and the emblem move with the pointer, then nothing is drawn (FR-15)", async ({
	page,
}) => {
	const draws = await countDraws(page);
	await page.goto("/");
	await goLive(page);
	await page.mouse.move(5, 600);
	const quiet = await rest(page, draws);
	const [floes, emblem] = [await ice(page), await pieces(page)];
	expect(emblem).toHaveLength(17);
	// Broken, around a core that stays.
	expect(emblem[0]).not.toContain("translate(0.0 0.0)");
	expect(emblem.at(-1)).toContain("translate(0.0 0.0)");

	const plate = page.locator(".s-plate");
	const plateBefore = {
		box: await plate.boundingBox(),
		transform: await plate.evaluate((el) => getComputedStyle(el).transform),
	};
	const box = await page.locator(".s-shards").boundingBox();
	if (!box) throw new Error("No emblem");
	await page.mouse.move(box.x + box.width / 2, box.y + 30);
	const parted = await rest(page, draws);
	expect(parted.ice).toBeGreaterThan(quiet.ice);
	expect(parted.emblem).toBeGreaterThan(quiet.emblem);
	expect(await ice(page)).not.toBe(floes);
	expect(await pieces(page)).not.toEqual(emblem);
	expect(await plate.evaluate((el) => getComputedStyle(el).transform)).toBe(
		"none",
	);
	expect(plateBefore.transform).toBe("none");
	expect(await plate.boundingBox()).toEqual(plateBefore.box);

	// It follows the pointer and mends behind it.
	await page.mouse.move(5, 600);
	await rest(page, draws);
	expect(await ice(page)).toBe(floes);
	expect(await pieces(page)).toEqual(emblem);
});

test("pressing the emblem in Live bursts it, and it comes back (FR-15)", async ({
	page,
}) => {
	const draws = await countDraws(page);
	await page.goto("/");
	await goLive(page);
	const plate = page.locator(".s-plate");
	const plateBox = await plate.boundingBox();
	const box = await page.locator(".s-shards").boundingBox();
	if (!box) throw new Error("No emblem");
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	const before = await rest(page, draws);
	const emblem = await pieces(page);
	await page.mouse.down();
	await page.mouse.up();
	const after = await rest(page, draws);
	expect(after.emblem).toBeGreaterThan(before.emblem + 17 * 10);
	expect(await pieces(page)).toEqual(emblem);
	expect(await plate.evaluate((el) => getComputedStyle(el).transform)).toBe(
		"none",
	);
	expect(await plate.boundingBox()).toEqual(plateBox);
	await expect(mode(page)).toBeChecked();
});

test("nothing is drawn while the first screen is out of view", async ({
	page,
}) => {
	const draws = await countDraws(page);
	await page.goto("/");
	await goLive(page);
	await page.locator("#contact").scrollIntoViewIfNeeded();
	const away = await rest(page, draws);
	for (const x of [100, 400, 700]) await page.mouse.move(x, 300);
	await frames(page);
	expect(await draws()).toEqual(away);
});

test("with reduced motion they stay still (NFR-03)", async ({ page }) => {
	const draws = await countDraws(page);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await goLive(page);
	const still = await rest(page, draws);
	const [floes, emblem] = [await ice(page), await pieces(page)];
	const box = await page.locator(".s-shards").boundingBox();
	if (!box) throw new Error("No emblem");
	await page.mouse.move(box.x + 100, box.y + 100, { steps: 5 });
	await page.mouse.down();
	await page.mouse.up();
	await frames(page);
	expect(await draws()).toEqual(still);

	// Asking for less motion later counts too: they go back to rest at once.
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.mouse.move(box.x + 150, box.y + 40);
	await rest(page, draws);
	expect(await ice(page)).not.toBe(floes);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await rest(page, draws);
	expect(await ice(page)).toBe(floes);
	expect(await pieces(page)).toEqual(emblem);
});

test("turning Live off removes everything it added (FR-06)", async ({
	page,
}) => {
	const draws = await countDraws(page);
	for (const path of ["/", "/work/leak-tracing/"]) {
		await page.goto(path);
		// The switch itself was pressed, and nothing else may differ.
		const markup = () => page.evaluate(() => document.body.outerHTML);
		await expect(page.locator(".s-controls")).toBeVisible();
		// The emblem has finished its opening.
		await expect(page.locator('.hero .s-lean:not([style=""])')).toHaveCount(0, {
			timeout: 10_000,
		});
		const frozen = await markup();
		await goLive(page);
		await expect(page.locator('svg [id^="glass-"]')).toHaveCount(2);
		await expect(canvas(page)).toHaveCount(1);
		await mode(page).click();
		await expect(mode(page)).not.toBeChecked();
		await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
		await expect(
			page.locator(".s-turning, [data-turning], .s-seam"),
		).toHaveCount(0);
		expect(await markup()).toBe(frozen);
		const stopped = await draws();
		await page.mouse.move(700, 300, { steps: 5 });
		await frames(page);
		expect(await draws()).toEqual(stopped);
	}
});

test("the ice changes colour with the theme and fits a new width", async ({
	page,
}) => {
	const draws = await countDraws(page);
	await page.goto("/");
	await goLive(page);
	await page.mouse.move(5, 600);
	await rest(page, draws);
	const light = await ice(page);
	await page.getByRole("switch", { name: "Dark theme" }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live-dark");
	await rest(page, draws);
	expect(await ice(page)).not.toBe(light);
	for (const width of [390, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await expect
			.poll(() => canvas(page).evaluate((el: HTMLCanvasElement) => el.width))
			.toBe(width);
	}
});

test("glass bends what is behind it, and fits when its size changes", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	const open = page.getByRole("button", { name: "Live and theme" });
	await open.click();
	await goLive(page);
	const bar = page.locator(".s-controls");
	await expect(bar).toHaveCSS("backdrop-filter", /url\("#glass-1"\)/);
	const fits = async () => {
		const width = await bar.evaluate((el: HTMLElement) => el.offsetWidth);
		await expect(page.locator("#glass-1")).toHaveAttribute("width", `${width}`);
		return width;
	};
	const wide = await fits();
	await page.keyboard.press("Escape");
	await expect(open).toHaveAttribute("aria-expanded", "false");
	expect(await fits()).toBeLessThan(wide);
});

for (const [browser, brands] of [
	["Firefox and Safari", undefined],
	["another engine", { brands: [{ brand: "Other", version: "1" }] }],
] as const) {
	test(`${browser} keep the plain blur`, async ({ page }) => {
		await page.addInitScript((value) => {
			Object.defineProperty(navigator, "userAgentData", { value });
		}, brands);
		await page.goto("/");
		await goLive(page);
		await expect(page.locator(".s-glass")).toHaveCount(2);
		for (const glass of await page.locator(".s-glass").all()) {
			await expect(glass).toHaveCSS("backdrop-filter", /^blur\(5px\)/);
			await expect(glass).not.toHaveAttribute("style");
		}
		await expect(page.locator('[id^="glass-"]')).toHaveCount(0);
		await expect(canvas(page)).toHaveCount(1);
	});
}

test("if the ice can't start, the rest of Live still runs", async ({
	page,
}) => {
	const logged: string[] = [];
	page.on("console", (message) => logged.push(message.text()));
	await page.addInitScript(() => {
		const { observe } = ResizeObserver.prototype;
		ResizeObserver.prototype.observe = function (target, options) {
			if (target.matches(".s-ice")) throw new Error("Broken on purpose");
			observe.call(this, target, options);
		};
	});
	await page.goto("/");
	await goLive(page);
	expect(logged.join()).toContain("Part of Live's look couldn't start.");
	expect((await pieces(page))[0]).toContain("translate");
	await expect(canvas(page)).toHaveCount(0);
	await expect(page.locator('[data-demo="leak"] img')).toHaveCount(0);
});
