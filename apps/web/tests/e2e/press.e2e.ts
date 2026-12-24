import { expect, type Locator, type Page, test } from "@playwright/test";

const root = (page: Page) => page.locator("html");
const held = (page: Page) => page.locator("[data-pressed]");
const project = (page: Page, name: string) =>
	page.getByRole("radio", { name, exact: true });
const shadow = (el: Element) => getComputedStyle(el).boxShadow;
const visible = { visible: true };
const LINE = /0px 0px 0px 2px inset/;

/** The first of each kind of control on a page: what takes the focus, and what shows the press. */
const KINDS = {
	"/": {
		"menu link": [".s-menu nav a", ".s-menu nav a"],
		"mode switch": [".s-switch", ".s-switch"],
		"theme switch": [".s-theme", ".s-theme"],
		"project name": [".s-index input", ".s-index label"],
		fold: ["#experience summary", "#experience summary"],
		// "Break the ice" in Frozen, and a demo's own control in Live.
		button: [".s-button, .s-chip", ".s-button, .s-chip"],
		link: ["#contact .s-link", "#contact .s-link"],
	},
	"/work/prize-draw/": {
		step: [".steps input", ".steps label"],
		question: [".answers summary", ".answers summary"],
		link: [".open__index a", ".open__index a"],
		"next project": [".next a", ".next a"],
	},
} as const;

async function open(page: Page, path: string, mode = "frozen") {
	await page.addInitScript((m) => localStorage.setItem("mode", m), mode);
	await page.goto(path);
	await expect(root(page)).toHaveAttribute(
		"data-theme",
		new RegExp(`^${mode}`),
	);
	// Live runs once the first demo has replaced its still.
	if (mode === "live") {
		await page.locator("[data-demo]").first().scrollIntoViewIfNeeded();
		await expect(page.locator("[data-demo] button").first()).toBeVisible();
	}
}

/** Presses show, but nothing opens, so that one page can be used for every control. */
const keepStill = (page: Page) =>
	page.evaluate(() =>
		addEventListener(
			"click",
			(event) => {
				event.preventDefault();
				event.stopImmediatePropagation();
			},
			true,
		),
	);

for (const mode of ["frozen", "live"])
	for (const [path, kinds] of Object.entries(KINDS))
		for (const [kind, [focus, show]] of Object.entries(kinds)) {
			test(`in ${mode} a ${kind} on ${path} shows a press by key and mouse while it is held (FR-16)`, async ({
				page,
			}) => {
				await open(page, path, mode);
				await keepStill(page);
				const control = page.locator(show).filter(visible).first();
				await page.locator(focus).filter(visible).first().focus();
				expect(await control.evaluate(shadow)).not.toMatch(LINE);
				for (const key of ["Enter", "Space"]) {
					await page.keyboard.down(key);
					expect(await control.evaluate(shadow), key).toMatch(LINE);
					// A key that repeats keeps it.
					await page.keyboard.down(key);
					await expect(held(page), key).toHaveCount(1);
					await page.keyboard.up(key);
					await expect(held(page), key).toHaveCount(0);
				}
				await control.hover();
				await page.mouse.down();
				expect(await control.evaluate(shadow), "mouse").toMatch(LINE);
				await page.mouse.up();
				expect(await control.evaluate(shadow), "mouse").not.toMatch(LINE);
			});
		}

test("a press by key doesn't stay after the focus, window or page changes (FR-16)", async ({
	page,
}) => {
	await open(page, "/");
	const fold = page.locator("#experience summary").first();
	const press = async () => {
		await fold.focus();
		await page.keyboard.down("Enter");
		await expect(held(page)).toHaveCount(1);
	};

	await press();
	await page.keyboard.press("Tab");
	await expect(held(page)).toHaveCount(0);
	// Still held, so it repeats on the control that has the focus now.
	await page.keyboard.down("Enter");
	await expect(held(page)).toHaveCount(0);
	await page.keyboard.up("Enter");

	for (const event of ["blur", "pagehide"]) {
		await press();
		await page.evaluate((name) => window.dispatchEvent(new Event(name)), event);
		await expect(held(page), event).toHaveCount(0);
		await page.keyboard.up("Enter");
	}

	// Two keys: it shows until both are up.
	await press();
	await page.keyboard.down("Space");
	await page.keyboard.up("Enter");
	await expect(held(page)).toHaveCount(1);
	await page.keyboard.up("Space");
	await expect(held(page)).toHaveCount(0);
});

for (const name of [/^Live/, "Dark theme"]) {
	test(`a key let go during the change by ${name} leaves no press behind (FR-16)`, async ({
		page,
	}) => {
		await open(page, "/");
		const control = page.getByRole("switch", { name });
		await control.focus();
		await page.keyboard.down("Enter");
		await expect(root(page)).toHaveClass(/s-changing/);
		await page.keyboard.up("Enter");
		await expect(held(page)).toHaveCount(0);
		await expect(root(page)).not.toHaveClass(/s-changing/);
		await expect(control).toBeChecked();
		await expect(held(page)).toHaveCount(0);
	});
}

test.describe("with a finger", () => {
	test.use({ hasTouch: true, isMobile: true });

	test("a press shows, and hover doesn't (FR-16)", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await open(page, "/work/prize-draw/");
		await keepStill(page);
		expect(
			await page.evaluate(() => matchMedia("(hover: hover)").matches),
		).toBe(false);
		const cdp = await page.context().newCDPSession(page);
		for (const selector of [".steps label", ".answers summary", ".next a"]) {
			const control = page.locator(selector).first();
			await control.scrollIntoViewIfNeeded();
			const colour = await control.evaluate((el) => getComputedStyle(el).color);
			const box = await control.boundingBox();
			if (!box) throw new Error(`No ${selector}`);
			await cdp.send("Input.dispatchTouchEvent", {
				type: "touchStart",
				touchPoints: [{ x: box.x + 20, y: box.y + box.height / 2 }],
			});
			expect(await control.evaluate(shadow), selector).toMatch(LINE);
			await cdp.send("Input.dispatchTouchEvent", {
				type: "touchEnd",
				touchPoints: [],
			});
			await expect
				.poll(() => control.evaluate(shadow), selector)
				.not.toMatch(LINE);
			await expect(control).toHaveCSS("color", colour);
		}
	});
});

/** Chooses something and says what starts to move because of it, at once, so a slow computer can't miss it. */
const choose = (choice: Locator, moving: string[]) =>
	choice.evaluate((el, selectors) => {
		(el as HTMLInputElement).click();
		return selectors.map((selector) =>
			(document.querySelector(selector)?.getAnimations() ?? [])
				.filter((move) => move instanceof CSSTransition)
				.map((move) => [
					(move as CSSTransition).transitionProperty,
					move.effect?.getTiming().duration,
				]),
		);
	}, moving);

test("a finger keeps its press when the focus moves, and loses it when it scrolls (FR-16)", async ({
	browser,
	baseURL,
}) => {
	const page = await browser.newPage({
		baseURL,
		hasTouch: true,
		isMobile: true,
		viewport: { width: 390, height: 844 },
	});
	await open(page, "/");
	// Before the fold is measured, because it can scroll the page.
	const menu = page.locator(".s-menu nav a").first();
	await menu.focus();
	const fold = page.locator("#experience summary").first();
	await fold.scrollIntoViewIfNeeded();
	const box = await fold.boundingBox();
	if (!box) throw new Error("No fold");
	const before = await page.evaluate(() => scrollY);
	const cdp = await page.context().newCDPSession(page);
	const touch = (type: "touchStart" | "touchMove" | "touchEnd", up = 0) =>
		cdp.send("Input.dispatchTouchEvent", {
			type,
			touchPoints:
				type === "touchEnd"
					? []
					: [{ x: box.x + 40, y: box.y + box.height / 2 - up }],
		});
	await touch("touchStart");
	await expect(held(page)).toHaveCount(1);
	// The focus can leave the last control while the finger is down.
	await menu.blur();
	await expect(held(page)).toHaveCount(1);
	for (const up of [20, 60, 100, 140]) await touch("touchMove", up);
	await expect(held(page)).toHaveCount(0);
	await touch("touchEnd");
	await expect
		.poll(() => page.evaluate(() => scrollY))
		.toBeGreaterThan(before + 50);
	await expect(page.locator("#experience details[open]")).toHaveCount(0);
	await page.close();
});

test("the marker and a new project move at the approved pace, and the last choice wins (FR-16)", async ({
	page,
}) => {
	await open(page, "/", "live");
	await page.locator("#work").scrollIntoViewIfNeeded();
	expect(
		await choose(project(page, "Honeypot"), [
			".s-index .s-marker",
			'[data-panel="honeypot"]',
		]),
	).toEqual([[["transform", 240]], [["translate", 240]]]);

	for (const name of ["Prize draw", "Leak tracing", "Honeypot", "Prize draw"])
		await project(page, name).check();
	await expect(page.locator("[data-leaving]")).toHaveCount(0);
	const panel = page.locator(".s-picker__panel:visible");
	await expect(panel).toHaveCount(1);
	await expect(panel).toHaveAttribute("data-panel", "prize-draw");
	await expect(panel).toHaveCSS("translate", "none");
	await expect(project(page, "Prize draw")).toBeChecked();
});

test("a chosen step moves at the approved pace, and the last choice wins (FR-16)", async ({
	page,
}) => {
	await open(page, "/work/prize-draw/", "live");
	const steps = page.locator(".steps input");
	const [marker, text] = await choose(steps.nth(2), [
		".steps .s-marker",
		"#step-3-text",
	]);
	expect(marker).toEqual([["transform", 240]]);
	expect(text).toContainEqual(["opacity", 140]);
	for (const step of [0, 4, 1, 3]) await steps.nth(step).check();
	await expect(page.locator(".steps__text:visible")).toHaveCount(1);
	await expect(page.locator("#step-4-text")).toHaveCSS("opacity", "1");
});

for (const [what, path, selector] of [
	["role", "/", "#experience .s-fold"],
	["question", "/work/prize-draw/", ".answers .s-fold"],
] as const) {
	test(`in Live a ${what} opens in 0.22 seconds and can be reversed halfway (FR-16)`, async ({
		page,
	}) => {
		await open(page, path, "live");
		const fold = page.locator(selector).nth(1);
		await fold.scrollIntoViewIfNeeded();
		expect(
			await fold.evaluate(
				(el) => getComputedStyle(el, "::details-content").transitionDuration,
			),
		).toBe("0.22s, 0.22s");
		const seen = await fold.evaluate(async (el) => {
			const row = el.querySelector("summary");
			const height = () => el.getBoundingClientRect().height;
			const frame = () => new Promise(requestAnimationFrame);
			const closed = height();
			row?.click();
			const until = performance.now() + 2000;
			while (height() < closed + 30 && performance.now() < until) await frame();
			const half = height();
			row?.click();
			// Where it is right after it turns back, and on every frame until it rests.
			const back = [height()];
			const end = performance.now() + 600;
			while (performance.now() < end) {
				await frame();
				back.push(height());
			}
			return { closed, half, back };
		});
		expect(seen.half).toBeGreaterThanOrEqual(seen.closed + 30);
		expect(Math.abs((seen.back[0] ?? 0) - seen.half)).toBeLessThan(2);
		expect(seen.back).toEqual([...seen.back].sort((a, b) => b - a));
		expect(seen.back.at(-1)).toBeCloseTo(seen.closed, 0);
		await expect(fold).not.toHaveAttribute("open");
	});
}

test("with reduced motion a press shows its line, and nothing moves (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page, "/", "live");
	const button = page.locator(".s-switch");
	await button.focus();
	await keepStill(page);
	await page.keyboard.down("Space");
	expect(await button.evaluate(shadow)).toMatch(LINE);
	await expect(button).toHaveCSS("transform", "none");
	await page.keyboard.up("Space");
	await project(page, "Honeypot").focus();
	await page.keyboard.press("ArrowDown");
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
	await expect(page.locator("[data-leaving]")).toHaveCount(0);
});

test("project names are at least 44 px wide and high, and nothing overflows (NFR-02)", async ({
	page,
}) => {
	await open(page, "/");
	for (const width of [320, 390, 768, 1024, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		const seen = await page.evaluate(() => {
			const sizes = [...document.querySelectorAll(".s-index label")].flatMap(
				(el) => {
					const box = el.getBoundingClientRect();
					return [box.width, box.height];
				},
			);
			const { scrollWidth, clientWidth } = document.documentElement;
			return { least: Math.min(...sizes), over: scrollWidth - clientWidth };
		});
		expect(seen.least, `${width}px`).toBeGreaterThanOrEqual(44);
		expect(seen.over, `${width}px`).toBeLessThanOrEqual(0);
	}
});
