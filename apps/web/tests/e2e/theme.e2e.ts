import { expect, type Page, test } from "@playwright/test";

// The change between light and dark that spreads from the theme switch (FR-10).
const html = (page: Page) => page.locator("html");
const theme = (page: Page) => page.getByRole("switch", { name: "Dark theme" });
const mode = (page: Page) => page.getByRole("switch", { name: /^Live/ });
const changing = (page: Page) => page.locator("html.s-changing");
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

async function settled(page: Page) {
	await expect(changing(page)).toHaveCount(0);
	await expect(page.locator(".s-turning, [data-turning], .s-seam")).toHaveCount(
		0,
	);
}

async function goLive(page: Page) {
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	await settled(page);
}

/** Presses the switch where it is. Playwright's own click scrolls the page first. */
async function press(page: Page) {
	const box = await theme(page).boundingBox();
	if (!box) throw new Error("The switch has no bounding box");
	await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** Notes every change that plays, and when it starts and ends. */
async function record(page: Page) {
	await page.addInitScript(() => {
		const played: { from: number; to: number }[] = [];
		Object.assign(window, { played });
		new MutationObserver(() => {
			const { classList } = document.documentElement;
			const last = played.at(-1);
			const open = last && last.to === 0;
			if (classList.contains("s-changing") && !open) {
				played.push({ from: performance.now(), to: 0 });
			} else if (!classList.contains("s-changing") && open) {
				last.to = performance.now();
			}
		}).observe(document, { attributeFilter: ["class"], subtree: true });
	});
	return () =>
		page.evaluate(() =>
			(
				window as unknown as { played: { from: number; to: number }[] }
			).played.map(({ from, to }) => to - from),
		);
}

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

for (const live of [false, true]) {
	const name = live ? "live" : "frozen";

	test(`spreads from the switch in both directions, in ${name} (FR-10)`, async ({
		page,
	}) => {
		await page.goto("/");
		if (live) await goLive(page);
		await page.evaluate(() => {
			const seen: Record<string, unknown>[] = [];
			Object.assign(window, { seen });
			const start = document.startViewTransition.bind(document);
			document.startViewTransition = ((apply: () => void) => {
				const moving = start(apply);
				void moving.ready.then(() => {
					const root = document.documentElement;
					const style = getComputedStyle(root, "::view-transition");
					const spread = document
						.getAnimations()
						.filter((a) => (a as CSSAnimation).animationName === "s-spread");
					seen.push({
						x: Number.parseFloat(style.getPropertyValue("--from-x")),
						y: Number.parseFloat(style.getPropertyValue("--from-y")),
						theme: root.dataset.theme,
						durations: spread.map((a) => a.effect?.getTiming().duration),
						turning: document.querySelectorAll(".s-turning, [data-turning]")
							.length,
						edge: getComputedStyle(root, "::view-transition-group(seam)")
							.backgroundImage,
					});
				});
				return moving;
			}) as typeof document.startViewTransition;
		});
		const box = await theme(page).boundingBox();
		if (!box) throw new Error("The switch has no bounding box");
		const seen = () =>
			page.evaluate(
				() => (window as unknown as { seen: Record<string, unknown>[] }).seen,
			);
		for (const [i, dark] of [true, false].entries()) {
			await press(page);
			await expect(theme(page)).toHaveAttribute("aria-checked", String(dark));
			await settled(page);
			await expect.poll(async () => (await seen()).length).toBe(i + 1);
			expect((await seen())[i]).toEqual({
				x: expect.closeTo(box.x + box.width / 2, 0),
				y: expect.closeTo(box.y + box.height / 2, 0),
				theme: dark ? `${name}-dark` : name,
				durations: [600, 600],
				turning: 0,
				edge: expect.stringContaining("radial-gradient"),
			});
		}
		// The change of mode has another edge, and takes longer.
		await mode(page).click();
		await expect.poll(async () => (await seen()).length).toBe(3);
		const [dark, , other] = await seen();
		expect(other?.durations).toEqual([1150, 1150]);
		expect(other?.turning).toBe(1);
		expect(other?.edge).not.toBe(dark?.edge);
	});
}

test("the mode, scroll position, focus and demos stay as they were (FR-10)", async ({
	page,
}) => {
	await page.goto("/");
	await goLive(page);
	const demo = page
		.locator('[data-demo="leak"]')
		.getByRole("button", { name: "Amna" });
	await demo.click();
	await expect(demo).toHaveAttribute("aria-pressed", "true");
	await demo.evaluate((el) => Object.assign(window, { before: el }));
	await theme(page).focus();
	const top = await scrollY(page);
	expect(top).toBeGreaterThan(0);
	for (const now of ["live-dark", "live"]) {
		await page.keyboard.press("Space");
		await expect(html(page)).toHaveAttribute("data-theme", now);
		await settled(page);
		await expect(mode(page)).toBeChecked();
		await expect(theme(page)).toBeFocused();
		expect(await scrollY(page)).toBe(top);
		await expect(demo).toHaveAttribute("aria-pressed", "true");
		expect(
			await demo.evaluate(
				(el) => el === (window as unknown as { before: Element }).before,
			),
		).toBe(true);
	}
});

test("nothing interrupts the change or scrolls the page, and then both work again (FR-10)", async ({
	page,
}) => {
	const played = await record(page);
	await page.goto("/");
	await page.evaluate(() => scrollTo({ top: 600, behavior: "instant" }));
	await press(page);
	await expect(changing(page)).toHaveCount(1);
	await press(page);
	await page.mouse.wheel(0, 400);
	await page.keyboard.press("End");
	await page.keyboard.press("Escape");
	await settled(page);
	expect(await scrollY(page)).toBe(600);
	await expect(html(page)).toHaveAttribute("data-theme", "frozen-dark");
	const [took, ...more] = await played();
	expect(more).toEqual([]);
	expect(took).toBeGreaterThanOrEqual(590);
	expect(took).toBeLessThan(1150);

	expect(
		await page.evaluate(() => document.documentElement.style.cssText),
	).toBe("");
	await page.mouse.move(400, 500);
	await page.mouse.wheel(0, 150);
	await expect.poll(() => scrollY(page)).toBeGreaterThan(600);
	await press(page);
	await expect(html(page)).toHaveAttribute("data-theme", "frozen");
});

test("works from the opened controls on a phone, which stay open (FR-10)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	await page.getByRole("button", { name: "Live and theme" }).click();
	await theme(page).click();
	await expect(html(page)).toHaveAttribute("data-theme", "frozen-dark");
	await settled(page);
	await expect(theme(page)).toBeVisible();
	await expect(theme(page)).toBeFocused();
});

for (const why of ["with reduced motion", "without view transitions"]) {
	test(`${why} the theme changes at once (FR-10, NFR-03)`, async ({ page }) => {
		if (why === "with reduced motion") {
			await page.emulateMedia({ reducedMotion: "reduce" });
		} else {
			await page.addInitScript(() => {
				Object.defineProperty(document, "startViewTransition", {
					value: undefined,
				});
			});
		}
		const played = await record(page);
		await page.goto("/");
		// Read in the same task as the press.
		const seen = await page.evaluate(() =>
			[0, 1].map(() => {
				document.querySelector<HTMLElement>(".s-theme")?.click();
				return document.documentElement.dataset.theme;
			}),
		);
		expect(seen[0]).toBe("frozen-dark");
		if (why === "with reduced motion") expect(seen[1]).toBe("frozen");
		await settled(page);
		expect(await played()).toEqual([]);
		expect(
			await page.evaluate(() => document.documentElement.style.overflow),
		).toBe("");
	});
}

test("a change of the device's theme doesn't play it (FR-10)", async ({
	page,
}) => {
	const played = await record(page);
	await page.goto("/");
	await page.emulateMedia({ colorScheme: "dark" });
	await expect(html(page)).toHaveAttribute("data-theme", "frozen-dark");
	await goLive(page);
	const before = (await played()).length;
	await page.emulateMedia({ colorScheme: "light" });
	await expect(html(page)).toHaveAttribute("data-theme", "live");
	await page.waitForTimeout(100);
	expect(await played()).toHaveLength(before);
});

// Each of these takes most of the 50 ms a task may last with the CPU slowed 4 times. The times are on #96. They
// depend on the machine, and this doesn't.
for (const path of ["/", "/work/prize-draw/"]) {
	test(`styles the whole page only once on ${path} (NFR-06)`, async ({
		page,
		browser,
	}) => {
		await page.goto(path, { waitUntil: "networkidle" });
		await browser.startTracing(page, { categories: ["devtools.timeline"] });
		await press(page);
		await expect(theme(page)).toHaveAttribute("aria-checked", "true");
		await settled(page);
		await page.waitForTimeout(200);
		const { traceEvents } = JSON.parse(
			(await browser.stopTracing()).toString(),
		) as { traceEvents: { name: string; args: { elementCount?: number } }[] };
		const styled = traceEvents
			.filter((e) => e.name === "UpdateLayoutTree")
			.map((e) => e.args.elementCount ?? 0);
		const most = Math.max(...styled);
		expect(most).toBeGreaterThan(200);
		expect(styled.filter((count) => count > most / 2)).toHaveLength(1);
	});
}
