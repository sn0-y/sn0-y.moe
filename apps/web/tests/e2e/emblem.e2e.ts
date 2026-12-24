import { expect, type Page, test } from "@playwright/test";

// The emblem while the page is Frozen. first-screen.e2e.ts has the one that breaks apart in Live.
const lean = (page: Page) => page.locator(".hero .s-lean");
const mode = (page: Page) => page.getByRole("switch", { name: /^Live/ });
const transform = (page: Page) =>
	lean(page).evaluate((el: HTMLElement) => el.style.transform);

type Draw = { at: number; transform: string };
type Watched = { draws: Draw[] };

/** Notes every time the emblem is drawn. */
async function watch(page: Page) {
	await page.addInitScript(() => {
		const watched = { draws: [] as Draw[] };
		Object.assign(window, { watched });
		new MutationObserver((records) => {
			const el = document.querySelector<HTMLElement>(".hero .s-lean");
			if (records.some((r) => r.type === "attributes" && r.target === el)) {
				watched.draws.push({
					at: performance.now(),
					transform: el?.style.transform ?? "",
				});
			}
		}).observe(document, {
			subtree: true,
			childList: true,
			attributeFilter: ["style"],
		});
	});
	return () =>
		page.evaluate(() => (window as unknown as { watched: Watched }).watched);
}

/** Waits until 20 frames pass without the emblem being drawn, and returns how often it has been. */
async function rested(page: Page, watched: () => Promise<Watched>) {
	let count = -1;
	await expect(async () => {
		const before = (await watched()).draws.length;
		await page.evaluate(async () => {
			for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame);
		});
		count = (await watched()).draws.length;
		expect(count).toBe(before);
	}).toPass({ intervals: [50], timeout: 10_000 });
	return count;
}

/** Up, side and round, in degrees, and how far down. All 0 when it stands straight. */
const numbers = (value: string) =>
	value
		? [...value.matchAll(/\((-?[\d.]+)(?:px|deg)\)/g)]
				.map(([, n]) => Number(n))
				.slice(1)
		: [0, 0, 0, 0];

/** The glints that are running or waiting to, by name. */
const glints = (page: Page) =>
	page
		.locator(".s-glint i")
		.evaluate((el) =>
			el
				.getAnimations()
				.map((a) => (a instanceof CSSAnimation ? a.animationName : "")),
		);

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test("the emblem moves for at most 5 seconds when the page opens, then rests (FR-02, NFR-02)", async ({
	page,
}) => {
	const watched = await watch(page);
	await page.goto("/");
	await expect.poll(() => transform(page)).not.toBe("");
	const ends = await page
		.locator(".s-glint i")
		.evaluate((el) =>
			el
				.getAnimations()
				.map((a) => Number(a.effect?.getComputedTiming().endTime)),
		);
	expect(ends).toHaveLength(2);
	expect(Math.max(...ends)).toBeLessThan(4600);

	await rested(page, watched);
	expect(await transform(page)).toBe("");
	const { draws } = await watched();
	const first = draws[0]?.at ?? 0;
	expect((draws.at(-1)?.at ?? 0) - first).toBeGreaterThan(3000);
	expect((draws.at(-1)?.at ?? 0) - first).toBeLessThan(5000);
	await expect.poll(() => glints(page)).toEqual([]);
});

test("the emblem answers the pointer and the scrolling, then rests (FR-02, NFR-06)", async ({
	page,
}) => {
	const watched = await watch(page);
	await page.goto("/");
	const plate = page.locator(".s-plate");
	const drawing = () =>
		plate.evaluate((el) => {
			const { x, width, height } = el.getBoundingClientRect();
			const style = getComputedStyle(el);
			const lines = getComputedStyle(el, "::before");
			return [x, width, height, style.transform, lines.transform];
		});
	const fixed = await drawing();
	expect(fixed.slice(3)).toEqual(["none", "none"]);
	let before = await rested(page, watched);

	await page.mouse.move(1200, 200);
	let after = await rested(page, watched);
	expect(after).toBeGreaterThan(before);
	const [, up, side] = numbers(await transform(page));
	expect(up).toBeGreaterThan(3);
	expect(side).toBeGreaterThan(5);
	expect(await drawing()).toEqual(fixed);

	before = after;
	await page.mouse.move(100, 500);
	after = await rested(page, watched);
	expect(after).toBeGreaterThan(before);
	expect(numbers(await transform(page))[2]).toBeLessThan(-5);

	before = after;
	await page.mouse.wheel(0, 200);
	after = await rested(page, watched);
	const turned = (await watched()).draws
		.slice(before)
		.map((draw) => Math.abs(numbers(draw.transform)[3] ?? 0));
	expect(Math.max(...turned)).toBeGreaterThan(1);
	expect(await drawing()).toEqual(fixed);

	// Out of view, neither the scrolling nor the pointer draws it.
	await page.locator("#contact").scrollIntoViewIfNeeded();
	await expect(page.locator(".s-shards")).not.toBeInViewport();
	before = await rested(page, watched);
	await page.mouse.wheel(0, -100);
	await page.mouse.move(500, 300);
	await page.mouse.move(600, 400);
	expect(await rested(page, watched)).toBe(before);
	expect(await transform(page)).toBe("");
});

test("light crosses the emblem again under the pointer, and only then (FR-02)", async ({
	page,
}) => {
	const watched = await watch(page);
	await page.goto("/");
	await rested(page, watched);
	await expect.poll(() => glints(page)).toEqual([]);
	await page.locator(".s-shards").hover();
	expect(await glints(page)).toEqual(["s-glint-again"]);
	await page.mouse.move(5, 600);
	// The two glints of the opening don't start again.
	await expect.poll(() => glints(page)).toEqual([]);
});

test.describe("with a finger", () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

	test("the emblem answers a finger, and stands up when it is lifted (FR-02)", async ({
		page,
	}) => {
		const watched = await watch(page);
		await page.goto("/");
		const before = await rested(page, watched);
		const cdp = await page.context().newCDPSession(page);
		const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
			cdp.send("Input.dispatchTouchEvent", {
				type,
				touchPoints: x === undefined ? [] : [{ x, y: 500 }],
			});
		await touch("touchStart", 200);
		for (const x of [240, 280, 320, 360]) await touch("touchMove", x);
		await expect
			.poll(async () => (await watched()).draws.length)
			.toBeGreaterThan(before);
		await touch("touchEnd");
		await rested(page, watched);
		expect(await transform(page)).toBe("");
	});
});

test("the emblem doesn't jump when Live takes over or gives it back (FR-02, FR-06)", async ({
	page,
}) => {
	const watched = await watch(page);
	await page.goto("/");
	await rested(page, watched);
	const box = await page.locator(".s-shards").boundingBox();
	if (!box) throw new Error("No emblem");
	await page.mouse.move(box.x + box.width - 60, box.y + 60);
	const before = await rested(page, watched);
	expect(numbers(await transform(page))[2]).toBeGreaterThan(5);

	await page.locator(".s-shards").click({
		position: { x: box.width - 60, y: 60 },
	});
	await expect(mode(page)).toBeChecked();
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	await rested(page, watched);
	expect(await transform(page)).toBe("");
	const path = (await watched()).draws
		.slice(before - 1)
		.map((draw) => numbers(draw.transform));
	const start = Math.max(...(path[0] ?? []).map(Math.abs));
	expect(path.length).toBeGreaterThan(8);
	// It eases back, even when loading Live holds up a frame. A jump would be all of the lean in one step.
	const steps = path
		.slice(1)
		.map((now, i) =>
			Math.max(...now.map((n, key) => Math.abs(n - (path[i]?.[key] ?? 0)))),
		);
	expect(Math.max(...steps) / start).toBeLessThan(0.4);

	// Live's pieces lie apart. On the way back they close up from exactly there.
	const pieces = () =>
		page.locator(".s-shards svg > g").evaluateAll((all) =>
			all.map((el) => {
				const m = (el as SVGGElement).transform.baseVal.consolidate()?.matrix;
				return m && [m.a, m.b, m.c, m.d, m.e, m.f];
			}),
		);
	const apart = await page.evaluate(() => {
		const animate = Element.prototype.animate;
		const mended: string[] = [];
		Object.assign(window, { mended });
		Element.prototype.animate = function (frames, options) {
			if (this.closest(".s-shards")) {
				mended.push(
					String((frames as { transform: string[] }).transform.join(" to ")),
				);
			}
			return animate.call(this, frames, options);
		};
		return document.querySelectorAll(".s-shards svg > g[transform]").length;
	});
	expect(apart).toBe(17);
	// Live has come to rest when 20 frames change nothing.
	let last = await pieces();
	await expect(async () => {
		const earlier = last;
		await page.evaluate(async () => {
			for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame);
		});
		last = await pieces();
		expect(last).toEqual(earlier);
	}).toPass({ intervals: [50], timeout: 10_000 });
	await mode(page).focus();
	await page.keyboard.press("Space");
	await expect(mode(page)).not.toBeChecked();
	const mended = await page.evaluate(
		() => (window as unknown as { mended: string[] }).mended,
	);
	expect(mended).toHaveLength(17);
	mended.forEach((move, i) => {
		expect(move).toMatch(/ to none$/);
		const from = [...move.matchAll(/-?[\d.]+(?:e-?\d+)?/g)].map(Number);
		from.forEach((n, k) => {
			expect(n).toBeCloseTo(last[i]?.[k] ?? 0, 2);
		});
	});
	await expect(page.locator(".s-shards svg > g[transform]")).toHaveCount(0);
	// The opening doesn't play again. Only the pointer, which is still there, makes it glint.
	await expect(page.locator("[data-turning]")).toHaveCount(0);
	expect(await glints(page)).not.toContain("s-glint");
	await expect.poll(() => glints(page)).toEqual([]);
});

test("Live's pieces follow Live, even while they still close up from the last time (FR-06)", async ({
	page,
}) => {
	const watched = await watch(page);
	await page.goto("/");
	await rested(page, watched);
	const toggle = async (live: boolean) => {
		await mode(page).focus();
		await page.keyboard.press("Space");
		await expect(mode(page)).toBeChecked({ checked: live });
		await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
		await expect(page.locator("[data-turning]")).toHaveCount(0);
	};
	await toggle(true);
	// Holds the closing up at its start, as if Live came back at that moment.
	await page.evaluate(() => {
		const animate = Element.prototype.animate;
		Element.prototype.animate = function (frames, options) {
			const animation = animate.call(this, frames, options);
			if (this.closest(".s-shards")) animation.pause();
			return animation;
		};
	});
	await toggle(false);
	await toggle(true);
	// Moves a piece the way Live does, and measures how far it goes on the screen.
	const moved = await page.evaluate(() => {
		const piece = document.querySelector(".s-shards svg > g");
		if (!piece) throw new Error("No piece");
		const held = piece.getAnimations().length;
		const left = () => piece.getBoundingClientRect().left;
		piece.setAttribute("transform", "translate(0 0)");
		const before = left();
		piece.setAttribute("transform", "translate(100 0)");
		return { held, by: left() - before };
	});
	expect(moved.held).toBe(1);
	expect(moved.by).toBeGreaterThan(20);
});

test("pressing the emblem while it still drifts turns Live on, and the opening doesn't come back (FR-02)", async ({
	page,
}) => {
	const watched = await watch(page);
	await page.goto("/");
	await expect.poll(() => transform(page)).not.toBe("");
	await page.locator(".s-shards").dispatchEvent("click");
	await expect(mode(page)).toBeChecked();
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	const before = await rested(page, watched);
	expect(await transform(page)).toBe("");
	await mode(page).focus();
	await page.keyboard.press("Space");
	await expect(mode(page)).not.toBeChecked();
	await expect(page.locator("[data-turning]")).toHaveCount(0);
	await rested(page, watched);
	const draws = (await watched()).draws.slice(before);
	expect(draws.every((draw) => draw.transform === "")).toBe(true);
});

test("a lean too small to show is dropped, and doesn't come back when the mode changes (FR-02)", async ({
	page,
}) => {
	const watched = await watch(page);
	await page.setViewportSize({ width: 1280, height: 720 });
	await page.goto("/");
	await rested(page, watched);
	// 3 pixels from the middle is 0.08 degrees, which counts as straight.
	await page.mouse.move(643, 360);
	const before = await rested(page, watched);
	expect(await transform(page)).toBe("");
	await mode(page).focus();
	await page.keyboard.press("Space");
	await expect(mode(page)).toBeChecked();
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	await rested(page, watched);
	const draws = (await watched()).draws.slice(before);
	expect(draws.filter((draw) => draw.transform !== "")).toEqual([]);
});

for (const scheme of ["light", "dark"] as const) {
	for (const width of [390, 768, 1440]) {
		test(`with reduced motion the emblem is whole and still at ${width}px, ${scheme} (NFR-03)`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
			await page.setViewportSize({ width, height: 844 });
			const watched = await watch(page);
			await page.goto("/");
			await page.mouse.move(width / 2, 300);
			await page.mouse.move(width / 4, 200);
			await page.mouse.wheel(0, 100);
			await rested(page, watched);
			expect((await watched()).draws).toEqual([]);
			expect(await page.evaluate(() => document.getAnimations().length)).toBe(
				0,
			);
			await expect(page.locator(".s-shards svg > g")).toHaveCount(17);
			await expect(page.locator(".s-shards svg > g[transform]")).toHaveCount(0);
			await expect(page.locator(".s-glint i")).toHaveCSS("opacity", "0");
		});
	}
}

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("the emblem is whole and still (FR-02)", async ({ page }) => {
		await page.goto("/");
		await page.locator(".s-shards").hover();
		await expect(page.locator(".s-shards svg > g")).toHaveCount(17);
		await expect(page.locator(".s-glint i")).toHaveCSS("opacity", "0");
		await expect(page.locator(".s-glint i")).toHaveCSS(
			"animation-name",
			"none",
		);
		await expect(lean(page)).toHaveCSS("transform", "none");
	});
});

test("scrolling causes no long task, with the CPU slowed 4 times (NFR-06)", async ({
	page,
	browser,
}) => {
	const watched = await watch(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/", { waitUntil: "networkidle" });
	const before = await rested(page, watched);
	const cdp = await page.context().newCDPSession(page);
	await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
	/** Scrolls up and down, and returns the longest task that took, in ms. */
	const longest = async () => {
		await browser.startTracing(page, { categories: ["toplevel"] });
		await page.mouse.move(200, 400);
		for (let i = 0; i < 24; i++) {
			await page.mouse.wheel(0, i % 8 < 4 ? 60 : -60);
			await page.waitForTimeout(50);
		}
		const { traceEvents } = JSON.parse(
			(await browser.stopTracing()).toString(),
		) as {
			traceEvents: {
				name: string;
				pid: number;
				tid: number;
				dur?: number;
				args: { name?: string };
			}[];
		};
		const mains = traceEvents.filter(
			(e) => e.name === "thread_name" && e.args.name === "CrRendererMain",
		);
		const tasks = traceEvents
			.filter(
				(e) =>
					e.name.endsWith("RunTask") &&
					mains.some((main) => main.pid === e.pid && main.tid === e.tid),
			)
			.map((e) => (e.dur ?? 0) / 1000);
		expect(tasks.length).toBeGreaterThan(50);
		expect(Math.max(...tasks)).toBeGreaterThan(0);
		return Math.max(...tasks);
	};
	// What the page causes is there every time. A busy machine can stretch one task, but not in each of three.
	const all = [await longest()];
	while (Math.min(...all) >= 50 && all.length < 3) all.push(await longest());
	expect((await watched()).draws.length).toBeGreaterThan(before + 20);
	expect(Math.min(...all)).toBeLessThan(50);
});
