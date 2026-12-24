import { gzipSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";
import { isFrozenScript } from "./frozen";

// How Live starts, stops and fails, whatever the demos do. Each demo has a test file of its own.
const FAILED = "Live couldn't load. Check your connection and try again.";

const mode = (page: Page) => page.getByRole("switch", { name: /^Live/ });
const themeOf = (page: Page) =>
	page.evaluate(() => document.documentElement.dataset.theme);
const slot = (page: Page, name: string) =>
	page.locator(`[data-demo="${name}"]`);
/** The first control of the demos used here. */
const controls = { honeypot: "Mirror", leak: "Amna" };
const demo = (page: Page, name: keyof typeof controls) =>
	slot(page, name).getByRole("button", { name: controls[name] });
const loading = (page: Page) => page.locator(".s-turning, [data-turning]");
const status = (page: Page) =>
	page.locator('[role="status"]', { hasText: "Loading the live version" });
const savedMode = (page: Page) =>
	page.evaluate(() => localStorage.getItem("mode"));
const settled = async (page: Page) => {
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	await expect(page.locator(".s-turning, [data-turning], .s-seam")).toHaveCount(
		0,
	);
};

async function goLive(page: Page) {
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	await settled(page);
}

async function expectFrozen(page: Page) {
	await expect(mode(page)).not.toBeChecked();
	await settled(page);
	expect(await themeOf(page)).toMatch(/^frozen/);
	await expect(page.locator(".s-ice canvas")).toHaveCount(0);
	// Not by role: another project may be chosen, and then this still is hidden.
	await expect(slot(page, "leak").locator("img")).toHaveCount(1);
}

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test("asks for demo code only once the switch is on (FR-02, FR-06)", async ({
	page,
}) => {
	const scripts: string[] = [];
	page.on("request", (request) => {
		if (request.resourceType() === "script") scripts.push(request.url());
	});
	await page.goto("/", { waitUntil: "networkidle" });
	await page.locator("#servers").scrollIntoViewIfNeeded();
	await page.locator("#contact").scrollIntoViewIfNeeded();
	await page.waitForLoadState("networkidle");
	const frozen = [...scripts];
	expect(frozen.filter((url) => !isFrozenScript(url))).toEqual([]);
	const read = (urls: string[]) =>
		Promise.all(urls.map(async (url) => (await page.request.get(url)).text()));
	const code = await read(frozen);
	expect(code.join("")).toContain("aria-checked");
	expect(code.join("")).not.toContain("demo stopped working");
	const compressed = code.reduce(
		(total, text) => total + gzipSync(text).length,
		0,
	);
	expect(compressed).toBeLessThanOrEqual(10_240);

	await goLive(page);
	const live = (await read(scripts.slice(frozen.length))).join("");
	expect(live).toContain("demo stopped working");
	await slot(page, "leak").scrollIntoViewIfNeeded();
	await expect(demo(page, "leak")).toBeVisible();
	await expect(slot(page, "leak").locator("img")).toHaveCount(0);

	await mode(page).click();
	await expectFrozen(page);
	scripts.length = 0;
	await page.reload({ waitUntil: "networkidle" });
	expect(scripts.filter((url) => !frozen.includes(url))).toEqual([]);
});

test("shows the emblem turning for about a turn, then Live", async ({
	page,
}) => {
	await page.goto("/");
	const began = Date.now();
	await mode(page).click();
	await expect(loading(page)).toHaveCount(1);
	expect(
		await loading(page)
			.locator("svg")
			.evaluate((svg) => getComputedStyle(svg).animationName),
	).toBe("s-turn");
	await expect(page.locator("html.s-changing .s-seam")).toHaveCount(1);
	const spreadBegan = Date.now();
	await expect(mode(page)).toBeChecked();
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	const spreadTook = Date.now() - spreadBegan;
	await settled(page);
	expect(Date.now() - began).toBeGreaterThanOrEqual(1050);
	expect(spreadTook).toBeGreaterThanOrEqual(900);
	expect(spreadTook).toBeLessThan(2200);
	expect(await themeOf(page)).toBe("live");
});

test("both directions spread a soft gradient from the control and turn the emblem (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	const checkFrom = async (
		trigger: () => Promise<void>,
		control: ReturnType<Page["locator"]>,
		expectTheme: string,
		overlay: boolean,
	) => {
		const box = await control.boundingBox();
		if (!box) throw new Error("Control has no bounding box");
		await trigger();
		await expect(page.locator("html.s-changing .s-seam")).toHaveCount(1);
		const snap = await page.evaluate(() => {
			const root = document.documentElement;
			const style = getComputedStyle(root, "::view-transition");
			const seam = document.querySelector(".s-seam");
			const turning = document.querySelector(".s-turning, [data-turning]");
			const svg = turning?.querySelector("svg");
			return {
				fromX: Number.parseFloat(style.getPropertyValue("--from-x")),
				fromY: Number.parseFloat(style.getPropertyValue("--from-y")),
				reach: Number.parseFloat(style.getPropertyValue("--reach")),
				grow: Number.parseFloat(style.getPropertyValue("--grow")),
				hasSeam: Boolean(seam),
				overlay: Boolean(turning?.classList.contains("s-turning")),
				animation: svg ? getComputedStyle(svg).animationName : "",
				theme: root.dataset.theme,
			};
		});
		expect(Math.abs(snap.fromX - (box.x + box.width / 2))).toBeLessThan(4);
		expect(Math.abs(snap.fromY - (box.y + box.height / 2))).toBeLessThan(4);
		expect(snap.reach).toBeGreaterThan(500);
		expect(snap.grow).toBeCloseTo(snap.reach / 256, 1);
		expect(snap.hasSeam).toBe(true);
		expect(snap.overlay).toBe(overlay);
		expect(snap.animation).toBe("s-turn");
		expect(snap.theme).toBe(expectTheme);
		await settled(page);
	};

	// Hero emblem is in view: turn it in place in both directions.
	await checkFrom(() => mode(page).click(), mode(page), "live", false);
	await checkFrom(() => mode(page).click(), mode(page), "frozen", false);

	// Pressing the emblem originates from the emblem itself.
	const shard = page.locator(".s-shards");
	await checkFrom(() => shard.click(), shard, "live", false);
	await mode(page).click();
	await expectFrozen(page);

	// Going Live from "Go live" originates from that link, with overlay when scrolled away.
	const goLink = page.getByRole("button", { name: "Go live" });
	await goLink.scrollIntoViewIfNeeded();
	await checkFrom(() => goLink.click(), goLink, "live", true);
	await checkFrom(() => mode(page).click(), mode(page), "frozen", true);

	// Project page has no hero emblem: uses the overlay in both directions.
	await page.goto("/work/leak-tracing/");
	await checkFrom(() => mode(page).click(), mode(page), "live", true);
	await checkFrom(() => mode(page).click(), mode(page), "frozen", true);
});

test("going back to Frozen also takes about one turn (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	await goLive(page);
	const began = Date.now();
	await mode(page).click();
	await expect(loading(page)).toHaveCount(1);
	await expectFrozen(page);
	const took = Date.now() - began;
	expect(took).toBeGreaterThanOrEqual(1050);
	expect(took).toBeLessThan(2500);
});

test("waits longer only while Live is still loading (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	let release = () => {};
	const held = new Promise<void>((done) => {
		release = done;
	});
	await page.route("**/live.*.js", async (route) => {
		await held;
		await route.continue();
	});
	const began = Date.now();
	await mode(page).click();
	await expect(status(page)).toHaveCount(1);
	await expect(loading(page)).toHaveCount(1);
	await page.waitForTimeout(1800);
	expect(await themeOf(page)).toBe("frozen");
	await expect(mode(page)).not.toBeChecked();
	release();
	await expect(mode(page)).toBeChecked();
	await settled(page);
	expect(Date.now() - began).toBeGreaterThanOrEqual(2800);
});

/** Holds the Live code back until the returned function is called. */
async function holdLive(page: Page) {
	let release = () => {};
	const held = new Promise<void>((done) => {
		release = done;
	});
	await page.route("**/live.*.js", async (route) => {
		await held;
		await route.continue();
	});
	return () => release();
}

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/** Empty when the browser may move the page with its content. */
const anchor = (page: Page) =>
	page.evaluate(() => document.documentElement.style.overflowAnchor);

const scrollInstantly = (page: Page, top: number) =>
	page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);

/** Presses the switch where it is. Playwright's own click scrolls the page first. */
async function pressSwitch(page: Page) {
	const box = await mode(page).boundingBox();
	if (!box) throw new Error("The switch has no bounding box");
	await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** Scrolling and presses work again, and nothing of the hold is left. */
async function expectGivenBack(page: Page) {
	expect(
		await page.evaluate(() => document.documentElement.style.overflow),
	).toBe("");
	const before = await scrollY(page);
	await page.mouse.move(400, 500);
	await page.mouse.wheel(0, 150);
	await expect.poll(() => scrollY(page)).toBeGreaterThan(before);
	const theme = page.getByRole("switch", { name: "Dark theme" });
	const dark = await theme.getAttribute("aria-checked");
	await theme.click();
	await expect(theme).not.toHaveAttribute("aria-checked", dark ?? "");
	await settled(page);
	await theme.click();
	await settled(page);
}

// With reduced motion Chromium follows the content too, as Firefox does in every change.
test("demos taller than their stills don't move the page (FR-06)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 844 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await scrollInstantly(page, 1500);
	const top = await scrollY(page);
	for (const live of ["true", "false"]) {
		await pressSwitch(page);
		await expect(mode(page)).toHaveAttribute("aria-checked", live);
		// Some demos are drawn just after the change.
		await page.waitForTimeout(500);
		expect(await scrollY(page)).toBe(top);
	}
	// Then the page may follow its content again.
	await page.mouse.move(400, 500);
	await page.mouse.wheel(0, 150);
	await expect.poll(() => anchor(page)).toBe("");
});

test("nothing the visitor does interrupts the change or scrolls the page (FR-06)", async ({
	page,
}) => {
	test.slow();
	await page.goto("/");
	const acts: Record<string, () => Promise<void>> = {
		"presses the switch": async () => {
			for (let i = 0; i < 3; i++) await pressSwitch(page);
		},
		"presses the page": () => page.mouse.click(400, 500),
		"uses the wheel": () => page.mouse.wheel(0, 400),
		"uses the keys": async () => {
			for (const key of [
				"Space",
				"Enter",
				"Tab",
				"Escape",
				"PageDown",
				"End",
				"Control+End",
			]) {
				await page.keyboard.press(key);
			}
		},
	};
	let live = false;
	for (const [name, act] of Object.entries(acts)) {
		for (const direction of ["on", "off"]) {
			await test.step(`${name}, turning Live ${direction}`, async () => {
				await scrollInstantly(page, 600);
				live = !live;
				const top = await scrollY(page);
				await pressSwitch(page);
				await expect(page.locator("html.s-changing")).toHaveCount(1);
				const began = Date.now();
				await act();
				await page.waitForTimeout(300);
				await expect(page.locator("html.s-changing")).toHaveCount(1);
				expect(await scrollY(page)).toBe(top);
				await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
				expect(Date.now() - began).toBeGreaterThanOrEqual(850);
				await settled(page);
				expect(await scrollY(page)).toBe(top);
				await expect(mode(page)).toHaveAttribute("aria-checked", String(live));
				await expect(mode(page)).toBeFocused();
				await expectGivenBack(page);
			});
		}
	}
});

test("a scroll already on its way stops when the change starts (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	const [top, later] = await page.evaluate(async () => {
		const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
		scrollTo({ top: 3000, behavior: "smooth" });
		while (window.scrollY === 0) await wait(20);
		document.querySelector<HTMLElement>(".s-switch")?.click();
		// The browser still reports the last step of the scroll it dropped.
		await wait(50);
		const top = scrollY;
		await wait(500);
		return [top, scrollY];
	});
	expect(top).toBeGreaterThan(0);
	expect(later).toBe(top);
	await settled(page);
	expect(await scrollY(page)).toBe(top);
});

test("a swipe doesn't scroll the page during the change, and does after it (FR-06)", async ({
	browser,
	baseURL,
}) => {
	const context = await browser.newContext({
		baseURL,
		hasTouch: true,
		viewport: { width: 1024, height: 768 },
	});
	const page = await context.newPage();
	const cdp = await context.newCDPSession(page);
	const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
		cdp.send("Input.dispatchTouchEvent", {
			type,
			touchPoints: y === undefined ? [] : [{ x: 400, y }],
		});
	// Sent together, so that it is over before the change is.
	const swipe = () =>
		Promise.all([
			touch("touchStart", 600),
			touch("touchMove", 450),
			touch("touchMove", 300),
			touch("touchEnd"),
		]);
	await page.goto("/");
	for (const on of [true, false]) {
		await scrollInstantly(page, 600);
		const top = await scrollY(page);
		const box = await mode(page).boundingBox();
		if (!box) throw new Error("The switch has no bounding box");
		await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
		await expect(page.locator("html.s-changing")).toHaveCount(1);
		await swipe();
		await expect(page.locator("html.s-changing")).toHaveCount(1);
		await settled(page);
		expect(await scrollY(page)).toBe(top);
		await expect(mode(page)).toHaveAttribute("aria-checked", String(on));
		await swipe();
		await expect.poll(() => scrollY(page)).toBeGreaterThan(top);
		// Let the page come to rest: a tap on a gliding page only stops it.
		let last = -1;
		await expect
			.poll(async () => {
				const still = last === (await scrollY(page));
				last = await scrollY(page);
				return still;
			})
			.toBe(true);
	}
	await context.close();
});

test("nothing moves sideways when the scrollbar is locked (FR-06)", async ({
	playwright,
	baseURL,
}) => {
	// Headless Chromium hides scrollbars unless told otherwise.
	const browser = await playwright.chromium.launch({
		ignoreDefaultArgs: ["--hide-scrollbars"],
	});
	try {
		const page = await browser.newPage({ baseURL });
		// It opens on a screen so tall that nothing scrolls, and gets its scrollbar later.
		await page.setViewportSize({ width: 1280, height: 9000 });
		await page.goto("/");
		expect(
			await page.evaluate(
				() => innerWidth - document.documentElement.clientWidth,
			),
		).toBe(0);
		await page.setViewportSize({ width: 1280, height: 720 });
		// The page answers the new size a frame later.
		await expect(page.locator("html")).toHaveCSS("scrollbar-gutter", "stable");
		const measure = () =>
			page.evaluate(() => ({
				bar: innerWidth - document.documentElement.clientWidth,
				lefts: [".s-switch", "h1", "#work"].map(
					(name) => document.querySelector(name)?.getBoundingClientRect().left,
				),
			}));
		const before = await measure();
		expect(before.bar).toBeGreaterThan(0);
		for (const _ of ["on", "off"]) {
			await mode(page).click();
			await expect(page.locator("html.s-changing")).toHaveCount(1);
			expect(
				await page.evaluate(
					() => getComputedStyle(document.documentElement).overflowY,
				),
			).toBe("hidden");
			expect((await measure()).lefts).toEqual(before.lefts);
			await settled(page);
			expect(await measure()).toEqual(before);
		}
	} finally {
		await browser.close();
	}
});

test("the page is held while Live loads, but browser shortcuts still work (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	await scrollInstantly(page, 600);
	const release = await holdLive(page);
	const top = await scrollY(page);
	await pressSwitch(page);
	await expect(status(page)).toHaveCount(1);
	await page.mouse.wheel(0, 400);
	await page.keyboard.press("End");
	await page.waitForTimeout(300);
	expect(await scrollY(page)).toBe(top);
	const blocked = await page.evaluate(() => {
		const press = (key: string, more: KeyboardEventInit = {}) =>
			!(document.activeElement ?? document.body).dispatchEvent(
				new KeyboardEvent("keydown", {
					key,
					bubbles: true,
					cancelable: true,
					...more,
				}),
			);
		return {
			reload: press("r", { ctrlKey: true }),
			macReload: press("r", { metaKey: true }),
			back: press("ArrowLeft", { altKey: true }),
			f5: press("F5"),
			volume: press("AudioVolumeUp"),
			tab: press("Tab"),
			letter: press("r"),
			space: press(" "),
		};
	});
	expect(blocked).toEqual({
		reload: false,
		macReload: false,
		back: false,
		f5: false,
		volume: false,
		tab: false,
		letter: true,
		space: true,
	});
	release();
	await expect(mode(page)).toBeChecked();
	await settled(page);
	await expectGivenBack(page);
});

for (const how of ["touch", "mouse", "keyboard"] as const) {
	test(`Cancel gives up on a slow load by ${how} (FR-06, NFR-02)`, async ({
		browser,
		baseURL,
	}) => {
		const context = await browser.newContext({
			baseURL,
			hasTouch: how === "touch",
			viewport: { width: how === "touch" ? 390 : 1280, height: 844 },
		});
		const page = await context.newPage();
		await page.goto("/");
		const release = await holdLive(page);
		const cancel = page.getByRole("button", { name: "Cancel" });
		const start = page.getByRole("button", { name: "Break the ice" });
		// Not by the switch: on a phone it is behind the menu icon.
		const stillFrozen = async () => {
			await settled(page);
			expect(await themeOf(page)).toMatch(/^frozen/);
			await expect(page.locator(".s-ice canvas")).toHaveCount(0);
		};
		await start.focus();
		await page.keyboard.press("Enter");
		await expect(status(page)).toHaveCount(1);
		await expect(cancel).toBeVisible();
		await expect(cancel).toBeInViewport({ ratio: 1 });
		const box = await cancel.boundingBox();
		if (!box) throw new Error("Cancel has no bounding box");
		expect(box.height).toBeGreaterThanOrEqual(44);
		expect(box.width).toBeGreaterThanOrEqual(44);
		const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
		if (how === "touch") await page.touchscreen.tap(...at);
		else if (how === "mouse") await page.mouse.click(...at);
		else {
			await page.keyboard.press("Tab");
			await expect(cancel).toBeFocused();
			await page.keyboard.press("Enter");
		}
		await expect(cancel).toHaveCount(0);
		await stillFrozen();
		await expect(page.getByText(FAILED)).toHaveCount(0);
		await expect(start).toBeFocused();
		expect(await savedMode(page)).toBeNull();
		// The late answer changes nothing.
		release();
		await page.waitForTimeout(500);
		await stillFrozen();
		await context.close();
	});
}

test("Cancel doesn't show when Live loads quickly, and goes when a slow load ends (FR-06)", async ({
	page,
}) => {
	await page.addInitScript(() => {
		const seen = { cancel: false };
		Object.assign(window, { seen });
		new MutationObserver(() => {
			if (document.querySelector(".s-cancel")) seen.cancel = true;
		}).observe(document, { childList: true, subtree: true });
	});
	await page.clock.install();
	await page.goto("/");
	const release = await holdLive(page);
	const cancel = page.getByRole("button", { name: "Cancel" });
	await mode(page).click();
	await expect(status(page)).toHaveCount(1);
	await page.clock.runFor(500);
	expect(
		await page.evaluate(
			() => (window as unknown as { seen: { cancel: boolean } }).seen.cancel,
		),
	).toBe(false);
	await page.clock.runFor(1000);
	await expect(cancel).toBeVisible();
	release();
	await expect(cancel).toHaveCount(0);
	await expect(mode(page)).toBeChecked();
});

test("a cancelled or failed change gives back scrolling, input and focus (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	await holdLive(page);
	await mode(page).click();
	await expect(status(page)).toHaveCount(1);
	await page.keyboard.press("Escape");
	await expectFrozen(page);
	await expect(mode(page)).toBeFocused();
	expect(await anchor(page)).toBe("");
	await expectGivenBack(page);
	await page.unroute("**/live.*.js");

	await page.route("**/live.*.js", (route) => route.abort());
	await page.reload();
	await mode(page).click();
	await expect(page.locator("header").getByText(FAILED)).toBeVisible();
	await expect(mode(page)).toBeFocused();
	expect(await anchor(page)).toBe("");
	await expectGivenBack(page);
	await page.unroute("**/live.*.js");

	// Live loads, but breaks as the page changes.
	await page.addInitScript(() => {
		const { observe } = IntersectionObserver.prototype;
		IntersectionObserver.prototype.observe = function (target) {
			if (target.matches("[data-demo]")) throw new Error("Broken on purpose");
			observe.call(this, target);
		};
	});
	await page.reload();
	await mode(page).click();
	await expect(page.locator("header").getByText(FAILED)).toBeVisible();
	await expectFrozen(page);
	await expect(mode(page)).toBeFocused();
	await expectGivenBack(page);
});

test("with reduced motion the change is immediate and holds nothing (FR-06, NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	const release = await holdLive(page);
	await mode(page).click();
	await expect(status(page)).toHaveCount(1);
	await page.mouse.move(400, 500);
	await page.mouse.wheel(0, 300);
	await expect.poll(() => scrollY(page)).toBeGreaterThan(0);
	release();
	await expect(mode(page)).toBeChecked();
	await expectGivenBack(page);
	const changed = await page.evaluate(() => {
		document.querySelector<HTMLElement>(".s-switch")?.click();
		return document.documentElement.dataset.theme;
	});
	expect(changed).toBe("frozen");
	await expect(page.locator("html.s-changing, .s-seam")).toHaveCount(0);
	await expectGivenBack(page);
});

test("pressing Escape while Live is loading stays Frozen (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	let release = () => {};
	const held = new Promise<void>((done) => {
		release = done;
	});
	await page.route("**/live.*.js", async (route) => {
		await held;
		await route.continue();
	});
	await mode(page).focus();
	await mode(page).click();
	await expect(status(page)).toHaveCount(1);
	await page.keyboard.press("Escape");
	await expect(status(page)).toHaveCount(0);
	await expect(page.getByText(FAILED)).toHaveCount(0);
	await expectFrozen(page);
	expect(await savedMode(page)).toBeNull();
	await expect(mode(page)).toBeFocused();

	const loaded = page.waitForResponse("**/live.*.js");
	release();
	await loaded;
	await page.waitForTimeout(400);
	await expectFrozen(page);
	expect(await savedMode(page)).toBeNull();

	await page.unroute("**/live.*.js");
	await goLive(page);
	await expect(demo(page, "leak")).toBeVisible();
});

test("pressing the switch several times quickly changes the mode once (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	for (let i = 0; i < 4; i++) await pressSwitch(page);
	await expect(page.locator("html.s-changing")).toHaveCount(1);
	await settled(page);
	await expect(mode(page)).toBeChecked();
	expect(await themeOf(page)).toBe("live");
	await expect(page.locator(".s-ice canvas")).toHaveCount(1);

	for (let i = 0; i < 3; i++) await pressSwitch(page);
	await expect(page.locator("html.s-changing")).toHaveCount(1);
	await settled(page);
	await expectFrozen(page);
	await expect(page.locator('[id^="glass-"]')).toHaveCount(0);
	await expect(slot(page, "leak").getByRole("button")).toHaveCount(0);
});

test("a press or a key still held when the change ends doesn't change the mode back (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	await pressSwitch(page);
	await page.mouse.down();
	await expect(page.locator("html.s-changing")).toHaveCount(1);
	await settled(page);
	await page.mouse.up();
	await page.waitForTimeout(200);
	await expect(mode(page)).toBeChecked();
	await expect(page.locator("html.s-changing")).toHaveCount(0);
	// The next press counts.
	await pressSwitch(page);
	await expectFrozen(page);

	await mode(page).focus();
	for (let i = 0; i < 50; i++) {
		await page.keyboard.down("Enter");
		await page.waitForTimeout(50);
	}
	await page.keyboard.up("Enter");
	await expect(mode(page)).toBeChecked();
	await expect(page.locator("html.s-changing")).toHaveCount(0);
	await settled(page);
	await page.keyboard.press("Enter");
	await expectFrozen(page);
});

test("saved Live opens in Live colours from first paint with no loading screen (FR-06)", async ({
	page,
}) => {
	for (const colorScheme of ["light", "dark"] as const) {
		await page.emulateMedia({ colorScheme });
		await page.addInitScript(() => {
			localStorage.setItem("mode", "live");
			let sawLoading = false;
			Object.assign(window, { sawLoading: () => sawLoading });
			new MutationObserver((_, observer) => {
				if (document.body && !document.documentElement.dataset.themeAtBody) {
					document.documentElement.dataset.themeAtBody =
						document.documentElement.dataset.theme;
				}
				if (
					document.querySelector(".s-turning") ||
					document.body?.textContent?.includes("Loading the live version")
				) {
					sawLoading = true;
				}
				if (document.readyState === "complete") observer.disconnect();
			}).observe(document, { childList: true, subtree: true });
		});
		await page.goto("/");
		await expect(page.locator("html")).toHaveAttribute(
			"data-theme-at-body",
			colorScheme === "dark" ? "live-dark" : "live",
		);
		await expect(mode(page)).toBeChecked();
		await expect(demo(page, "leak")).toBeVisible();
		expect(
			await page.evaluate(() =>
				(window as unknown as { sawLoading: () => boolean }).sawLoading(),
			),
		).toBe(false);
	}
});

test("saved Live returns to Frozen with message if it can't load, with no loading screen", async ({
	page,
}) => {
	await page.addInitScript(() => {
		localStorage.setItem("mode", "live");
		let sawLoading = false;
		Object.assign(window, { sawLoading: () => sawLoading });
		new MutationObserver(() => {
			if (document.body && !document.documentElement.dataset.themeAtBody) {
				document.documentElement.dataset.themeAtBody =
					document.documentElement.dataset.theme;
			}
			if (
				document.querySelector(".s-turning") ||
				document.body?.textContent?.includes("Loading the live version")
			) {
				sawLoading = true;
			}
		}).observe(document, { childList: true, subtree: true });
	});
	await page.route("**/live.*.js", (route) => route.abort());
	await page.goto("/");
	await expect(page.locator("html")).toHaveAttribute(
		"data-theme-at-body",
		"live",
	);
	await expect(page.locator("header").getByText(FAILED)).toBeVisible();
	await expectFrozen(page);
	expect(await savedMode(page)).toBe("live");
	expect(
		await page.evaluate(() =>
			(window as unknown as { sawLoading: () => boolean }).sawLoading(),
		),
	).toBe(false);
});

test("saved Live falls back to Frozen and records failure if the page script fails to load", async ({
	page,
}) => {
	await page.addInitScript(() => {
		localStorage.setItem("mode", "live");
	});
	await page.route("**/_astro/Layout.astro*.js", (route) => route.abort());
	await page.goto("/");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "frozen");
	expect(await page.evaluate(() => sessionStorage.getItem("live-failed"))).toBe(
		"",
	);
	expect(await savedMode(page)).toBe("live");
	await page.unroute("**/_astro/Layout.astro*.js");
	await page.goto("/work/leak-tracing/");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "frozen");
});

test("without view transitions the change is immediate and everything else works (FR-06)", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(document, "startViewTransition", {
			value: undefined,
			configurable: true,
		});
	});
	await page.goto("/");
	const beganOn = Date.now();
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	expect(Date.now() - beganOn).toBeLessThan(1000);
	await expect(page.locator("html.s-changing, .s-seam")).toHaveCount(0);
	await expect(demo(page, "leak")).toBeVisible();

	const beganOff = Date.now();
	await mode(page).click();
	await expectFrozen(page);
	expect(Date.now() - beganOff).toBeLessThan(1000);
	await expect(page.locator("html.s-changing, .s-seam")).toHaveCount(0);
});

test("Frozen allows only FR-02 movement rules", async ({ page }) => {
	await page.goto("/");
	const styles = await page.evaluate(() => {
		const foldSvg = document.querySelector(".s-fold summary svg");
		const button = document.querySelector(".s-button");
		const panel = document.querySelector(".s-picker__panel");
		const menu = document.querySelector(".s-controls__in");
		return {
			foldSvg: foldSvg ? getComputedStyle(foldSvg).transitionProperty : "",
			button: button ? getComputedStyle(button).transitionProperty : "",
			panel: panel ? getComputedStyle(panel).transitionProperty : "",
			menu: menu ? getComputedStyle(menu).animationName : "",
		};
	});
	expect(styles.foldSvg).toContain("transform");
	expect(styles.button).toContain("background-color");
	expect(styles.panel).toBe("none");
	expect(styles.menu).toBe("none");
});

test("the switch works by keyboard and says its state (NFR-02)", async ({
	page,
}) => {
	await page.goto("/");
	await expect(mode(page)).toHaveAttribute("aria-checked", "false");
	await page.getByRole("link", { name: "Contact" }).focus();
	await page.keyboard.press("Tab");
	await expect(mode(page)).toBeFocused();
	await page.keyboard.press("Space");
	await expect(mode(page)).toHaveAttribute("aria-checked", "true");
	await expect(mode(page)).toBeFocused();
	await settled(page);
	await page.keyboard.press("Enter");
	await expect(mode(page)).toHaveAttribute("aria-checked", "false");
	await expectFrozen(page);
});

test("Live can be turned off on a project page", async ({ page }) => {
	await page.goto("/work/leak-tracing/");
	await goLive(page);
	await expect(demo(page, "leak")).toBeVisible();
	await mode(page).click();
	await expectFrozen(page);
	expect(await savedMode(page)).toBe("frozen");
});

test("remembers the choice on every page", async ({ page }) => {
	await page.goto("/");
	await goLive(page);
	expect(await savedMode(page)).toBe("live");
	await page.reload();
	await expect(mode(page)).toBeChecked();
	await page.goto("/work/leak-tracing/");
	await expect(demo(page, "leak")).toBeVisible();

	await page.goto("/");
	await expect(mode(page)).toBeChecked();
	await expect(loading(page)).toHaveCount(0);
	await mode(page).click();
	await expect.poll(() => savedMode(page)).toBe("frozen");
	await page.reload();
	await expectFrozen(page);
});

test("blocked storage does not break the switch", async ({ page }) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.addInitScript(() => {
		Object.defineProperty(window, "localStorage", {
			get() {
				throw new DOMException("Blocked", "SecurityError");
			},
		});
	});
	await page.goto("/");
	await expectFrozen(page);
	await goLive(page);
	await expect(demo(page, "leak")).toBeVisible();
	await mode(page).click();
	await expectFrozen(page);
	expect(errors).toEqual([]);
});

test("catches up when the back button restores an old page", async ({
	page,
}) => {
	await page.goto("/");
	const restore = (saved: string) =>
		page.evaluate((value) => {
			localStorage.setItem("mode", value);
			dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
		}, saved);
	await restore("live");
	await expect(mode(page)).toBeChecked();
	await expect(loading(page)).toHaveCount(0);
	await restore("frozen");
	await expectFrozen(page);
});

test("a Frozen choice restored during a load cancels it", async ({ page }) => {
	await page.goto("/");
	let answer = () => {};
	const held = new Promise<void>((done) => {
		answer = done;
	});
	await page.route("**/*.js", async (route) => {
		await held;
		await route.continue();
	});
	await mode(page).click();
	await expect(loading(page)).toBeVisible();
	await page.evaluate(() => {
		localStorage.setItem("mode", "frozen");
		dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
	});
	await expect(loading(page)).toHaveCount(0);
	await expect(page.getByText(FAILED)).toHaveCount(0);

	// The old load finishes now, and changes nothing.
	const loaded = page.waitForResponse("**/live.*.js");
	answer();
	await loaded;
	await page.waitForTimeout(1_500);
	await expectFrozen(page);
	expect(await savedMode(page)).toBe("frozen");
	await goLive(page);
});

test("the page behind the loading screen can't be reached by keyboard (NFR-02)", async ({
	page,
}) => {
	await page.clock.install();
	await page.goto("/");
	await page.route("**/*.js", () => {});
	await page.getByRole("link", { name: "Contact" }).focus();
	await page.keyboard.press("Tab");
	await expect(mode(page)).toBeFocused();
	await page.keyboard.press("Space");
	await expect(status(page)).toBeFocused();
	for (const key of ["Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
		await page.keyboard.press(key);
		expect(
			await page.evaluate(() =>
				Boolean(document.activeElement?.closest("header, main")),
			),
		).toBe(false);
	}
	await page.clock.runFor(21_000);
	await expect(page.locator("header").getByText(FAILED)).toBeVisible();
	await expect(mode(page)).toBeFocused();
	await page.keyboard.press("Shift+Tab");
	await expect(page.getByRole("link", { name: "Contact" })).toBeFocused();
});

test.describe("when Live can't load", () => {
	test("later pages don't try again on their own, and the choice is kept", async ({
		page,
	}) => {
		await page.goto("/");
		await goLive(page);
		await page.route("**/live.*.js", (route) => route.abort());
		await page.reload();
		await expect(page.locator("header").getByText(FAILED)).toBeVisible();
		expect(await savedMode(page)).toBe("live");

		await page.goto("/work/leak-tracing/", { waitUntil: "networkidle" });
		await expect(page.getByRole("button", { name: "Go live" })).toBeVisible();
		await expect(loading(page)).toHaveCount(0);
		await expect(page.getByText(FAILED)).toHaveCount(0);

		// Asking for it works, and then the choice counts again.
		await page.unroute("**/live.*.js");
		await page.getByRole("button", { name: "Go live" }).click();
		await expect(demo(page, "leak")).toBeVisible();
		await page.goto("/");
		await expect(mode(page)).toBeChecked();
	});

	test("the page stays Frozen, says what to do, and that works", async ({
		page,
	}) => {
		await page.goto("/");
		await page.route("**/*.js", (route) => route.abort());
		await mode(page).click();
		await expect(page.locator("header").getByText(FAILED)).toBeVisible();
		await expectFrozen(page);
		expect(await savedMode(page)).toBeNull();
		await expect(mode(page)).toBeFocused();

		await page.unroute("**/*.js");
		await goLive(page);
		await expect(page.getByText(FAILED)).toHaveCount(0);
		await expect(demo(page, "leak")).toBeVisible();
	});

	test("the message is next to the link that was used", async ({ page }) => {
		for (const path of ["/", "/work/leak-tracing/"]) {
			await page.goto(path);
			await page.route("**/*.js", (route) => route.abort());
			await page.getByRole("button", { name: "Go live" }).click();
			await expect(page.getByText(FAILED)).toHaveCount(1);
			await expect(page.getByText(FAILED)).toBeInViewport();
			await expect(page.getByRole("button", { name: "Go live" })).toBeVisible();
			await page.unroute("**/*.js");
		}
	});

	test("the message is in view wherever the page is, and a press clears it", async ({
		page,
	}) => {
		for (const width of [320, 1440]) {
			await page.setViewportSize({ width, height: 844 });
			await page.goto("/");
			await page.route("**/*.js", (route) => route.abort());
			await page.locator("#contact").scrollIntoViewIfNeeded();
			const opener = page.getByRole("button", { name: "Live and theme" });
			if (width < 768) await opener.click();
			await mode(page).click();
			const note = page.locator("header").getByText(FAILED);
			await expect(note).toBeInViewport({ ratio: 1 });
			await expect(mode(page)).toBeFocused();
			await expect(loading(page)).toHaveCount(0);
			await page.locator("#contact").click({ position: { x: 2, y: 2 } });
			await expect(note).toHaveCount(0);
			await page.unroute("**/*.js");
		}
	});

	test("the message stays when the focus goes back into the page", async ({
		page,
	}) => {
		await page.goto("/");
		// As after the back button: the link that was followed still has the focus.
		const link = page.getByRole("link", { name: "More about Leak tracing" });
		await link.focus();
		await page.route("**/*.js", (route) => route.abort());
		await page.evaluate(() => {
			localStorage.setItem("mode", "live");
			dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
		});
		await expect(link).toBeFocused();
		await expect(page.locator("header").getByText(FAILED)).toBeVisible();
		await expect(status(page)).toHaveCount(0);
	});

	test("a stalled connection doesn't cover the page for good", async ({
		page,
	}) => {
		await page.clock.install();
		await page.goto("/");
		// Never answered.
		await page.route("**/*.js", () => {});
		await mode(page).click();
		await expect(loading(page)).toBeVisible();
		await page.clock.runFor(21_000);
		await expect(page.locator("header").getByText(FAILED)).toBeVisible();
		await expectFrozen(page);
	});
});

test("when Live fails partway, everything already started is stopped", async ({
	page,
}) => {
	await page.addInitScript(() => {
		const { observe } = IntersectionObserver.prototype;
		const started: Element[] = [];
		Object.assign(window, { started });
		// The last demo on the page: by then the others are being watched.
		IntersectionObserver.prototype.observe = function (target) {
			if (target.matches('[data-demo="servers"]') && !("mended" in window)) {
				throw new Error("Broken on purpose");
			}
			if (target.matches("[data-demo]")) started.push(target);
			observe.call(this, target);
		};
	});
	await page.goto("/");
	await mode(page).click();
	await expect(page.locator("header").getByText(FAILED)).toBeVisible();
	expect(
		await page.evaluate(
			() => (window as unknown as { started: Element[] }).started.length,
		),
	).toBe(6);
	// A demo starts when it comes near the screen, so go and look.
	await slot(page, "leak").scrollIntoViewIfNeeded();
	await page.getByRole("radio", { name: "Honeypot" }).check();
	await slot(page, "honeypot").scrollIntoViewIfNeeded();
	await page.waitForTimeout(300);
	await expectFrozen(page);
	expect(await savedMode(page)).toBeNull();

	await page.evaluate(() => Object.assign(window, { mended: true }));
	await goLive(page);
	await expect(demo(page, "honeypot")).toBeVisible();
});

test("a demo whose name is misspelt keeps its still, and the others run", async ({
	page,
}) => {
	const logged: string[] = [];
	page.on("console", (message) => logged.push(message.text()));
	await page.goto("/");
	const misspelt = slot(page, "laek");
	await slot(page, "leak").evaluate((el) => {
		(el as HTMLElement).dataset.demo = "laek";
	});
	await goLive(page);
	await misspelt.scrollIntoViewIfNeeded();
	await expect
		.poll(() => logged.filter((line) => line.includes("laek")))
		.toHaveLength(1);
	await expect(misspelt.getByRole("img")).toBeVisible();
	await expect(misspelt).toContainText("It was Chen's copy");

	await expect(mode(page)).toBeChecked();
	await page.getByRole("radio", { name: "Honeypot" }).check();
	await demo(page, "honeypot").click();
	await expect(slot(page, "honeypot")).toContainText("Slipped past");
});

for (const [when, breakIt] of [
	[
		"while it is put on the page",
		() => {
			const { insertBefore } = Node.prototype;
			Node.prototype.insertBefore = function <T extends Node>(
				node: T,
				child: Node | null,
			) {
				if (this instanceof Element && this.matches('[data-demo="leak"]')) {
					throw new Error("Broken on purpose");
				}
				return insertBefore.call(this, node, child) as T;
			};
		},
	],
	[
		"while it draws itself",
		() => {
			const { getContext } = HTMLCanvasElement.prototype;
			HTMLCanvasElement.prototype.getContext = function (
				this: HTMLCanvasElement,
				...args: unknown[]
			) {
				if (this.closest('[data-demo="leak"]')) {
					throw new Error("Broken on purpose");
				}
				return Reflect.apply(getContext, this, args);
			} as typeof getContext;
		},
	],
] as const) {
	test(`one demo that fails ${when} gives its still back, and the others run`, async ({
		page,
	}) => {
		const logged: string[] = [];
		page.on("console", (message) => logged.push(message.text()));
		await page.addInitScript(breakIt);
		await page.goto("/");
		await goLive(page);
		await slot(page, "leak").scrollIntoViewIfNeeded();
		await expect
			.poll(() => logged.filter((line) => line.includes("leak")))
			.toHaveLength(1);
		await expect(slot(page, "leak").getByRole("img")).toBeVisible();
		await expect(slot(page, "leak")).toContainText("It was Chen's copy");

		await expect(mode(page)).toBeChecked();
		await expect(page.getByText(FAILED)).toHaveCount(0);
		await page.getByRole("radio", { name: "Honeypot" }).check();
		await demo(page, "honeypot").click();
		await expect(slot(page, "honeypot")).toContainText("Slipped past");

		await mode(page).click();
		await expectFrozen(page);
	});
}

test("one demo that can't stop doesn't keep the others running", async ({
	page,
}) => {
	await page.addInitScript(() => {
		const { remove } = Element.prototype;
		Element.prototype.remove = function () {
			if (this.closest('[data-demo="honeypot"]')) {
				throw new Error("Broken on purpose");
			}
			remove.call(this);
		};
	});
	const logged: string[] = [];
	page.on("console", (message) => logged.push(message.text()));
	await page.goto("/");
	await goLive(page);
	// Stopped newest first: one demo before the broken one on the page, and one after it.
	for (const [title, name] of [
		["Leak tracing", "leak"],
		["Honeypot", "honeypot"],
		["Prize draw", "race"],
	] as const) {
		await page.getByRole("radio", { name: title }).check();
		await expect(slot(page, name).getByRole("button").first()).toBeVisible();
	}
	await mode(page).click();
	await expectFrozen(page);
	await expect(slot(page, "honeypot").locator("img")).toHaveCount(1);
	await expect(slot(page, "race").locator("img")).toHaveCount(2);
	expect(logged.join()).toContain("didn't stop cleanly");
});

test("a demo keeps its state while another project or theme is chosen", async ({
	page,
}) => {
	await page.goto("/");
	await goLive(page);
	await demo(page, "leak").click();
	await expect(demo(page, "leak")).toHaveAttribute("aria-pressed", "true");
	await page.getByRole("radio", { name: "Honeypot" }).check();
	await expect(slot(page, "honeypot")).toContainText("Caught by its picture");
	await page.getByRole("switch", { name: "Dark theme" }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live-dark");
	await settled(page);
	await page.getByRole("radio", { name: "Leak tracing" }).check();
	await expect(demo(page, "leak")).toHaveAttribute("aria-pressed", "true");
});

test("a demo draws itself again when the theme changes", async ({ page }) => {
	await page.goto("/");
	await goLive(page);
	await page.getByRole("radio", { name: "Prize draw" }).check();
	const canvas = slot(page, "race").locator("canvas");
	await expect(canvas).toBeVisible();
	const drawing = () =>
		canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
	const light = await drawing();
	const theme = page.getByRole("switch", { name: "Dark theme" });
	await theme.click();
	await expect.poll(drawing).not.toBe(light);
	await settled(page);
	await theme.click();
	// Compared here, because `toBe` spends the whole wait on showing how two long texts differ.
	await expect
		.poll(
			async () => (await drawing()) === light,
			"the picture is the light one again",
		)
		.toBe(true);
});

test("Go live under a still starts it, and focus moves to the demo", async ({
	page,
}) => {
	for (const path of ["/", "/work/leak-tracing/"]) {
		await page.goto(path);
		await page.evaluate(() => localStorage.clear());
		await page.reload();
		await page.getByRole("button", { name: "Go live" }).focus();
		await page.keyboard.press("Enter");
		await expect(demo(page, "leak")).toBeVisible();
		await expect(page.locator("p:visible", { hasText: "Go live" })).toHaveCount(
			0,
		);
		await expect(slot(page, "leak")).toBeFocused();
		// Keys are dropped until the change ends (FR-06).
		await settled(page);
		await page.keyboard.press("Tab");
		await expect(demo(page, "leak")).toBeFocused();
	}
});

test("pressing the emblem starts Live, and it stays out of the tab order", async ({
	page,
}) => {
	await page.goto("/");
	await page.locator(".s-shards").click();
	await expect(mode(page)).toBeChecked();
	await expect(page.locator(".s-shards")).toHaveAttribute(
		"aria-hidden",
		"true",
	);
	await expect(page.locator(".s-shards")).not.toHaveAttribute("tabindex");
});

test("Break the ice activates Live through the emblem without scrolling and restores on Freeze (FR-01, FR-06)", async ({
	page,
}) => {
	for (const [width, focusTarget] of [
		[1440, () => mode(page)],
		[390, () => page.getByRole("button", { name: "Live and theme" })],
	] as const) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		await page.evaluate(() => localStorage.clear());
		await page.reload();
		const breakIce = page.getByRole("button", { name: "Break the ice" });
		await expect(breakIce).toBeVisible();
		const emblemBox = await page.locator(".hero .s-shards").boundingBox();
		if (!emblemBox) throw new Error("Hero emblem has no bounding box");
		await breakIce.focus();
		await page.keyboard.press("Enter");
		await expect(page.locator("html.s-changing .s-seam")).toHaveCount(1);
		const snap = await page.evaluate(() => {
			const style = getComputedStyle(
				document.documentElement,
				"::view-transition",
			);
			const turning = document.querySelector(".s-turning, [data-turning]");
			return {
				fromX: Number.parseFloat(style.getPropertyValue("--from-x")),
				fromY: Number.parseFloat(style.getPropertyValue("--from-y")),
				overlay: Boolean(turning?.classList.contains("s-turning")),
				scrollY: window.scrollY,
			};
		});
		expect(snap.scrollY).toBe(0);
		expect(
			Math.abs(snap.fromX - (emblemBox.x + emblemBox.width / 2)),
		).toBeLessThan(4);
		expect(
			Math.abs(snap.fromY - (emblemBox.y + emblemBox.height / 2)),
		).toBeLessThan(4);
		expect(snap.overlay).toBe(false);
		await settled(page);
		await expect(breakIce).toBeHidden();
		await expect(focusTarget()).toBeFocused();
		expect(await page.evaluate(() => window.scrollY)).toBe(0);
		if (width < 768) await focusTarget().click();
		await expect(mode(page)).toBeChecked();
		await mode(page).click();
		await expectFrozen(page);
		await expect(breakIce).toBeVisible();
	}
});

test("Break the ice cancels on Escape, reports load failure, retries, and respects reduced motion (FR-01, FR-06, NFR-03)", async ({
	page,
}) => {
	await page.goto("/");
	const breakIce = page.getByRole("button", { name: "Break the ice" });

	// Escape while loading stays Frozen and keeps focus on Break the ice.
	let release = () => {};
	const held = new Promise<void>((done) => {
		release = done;
	});
	await page.route("**/live.*.js", async (route) => {
		await held;
		await route.continue();
	});
	await breakIce.focus();
	await page.keyboard.press("Enter");
	await expect(status(page)).toHaveCount(1);
	await page.keyboard.press("Escape");
	await expect(status(page)).toHaveCount(0);
	await expect(page.getByText(FAILED)).toHaveCount(0);
	await expectFrozen(page);
	await expect(breakIce).toBeVisible();
	await expect(breakIce).toBeFocused();
	const loaded = page.waitForResponse("**/live.*.js");
	release();
	await loaded;
	await page.waitForTimeout(300);
	await expectFrozen(page);
	await page.unroute("**/live.*.js");

	// Fresh page so the ES module loaded above isn't cached before testing abort failure.
	await page.goto("/");
	await page.route("**/live.*.js", (route) => route.abort());
	await breakIce.click();
	await expect(page.locator("#top").getByText(FAILED)).toBeVisible();
	await expectFrozen(page);
	await expect(breakIce).toBeVisible();
	await expect(breakIce).toBeFocused();
	await page.unroute("**/live.*.js");

	// Reduced motion changes immediately without scrolling or transition layers.
	await page.emulateMedia({ reducedMotion: "reduce" });
	const began = Date.now();
	await breakIce.click();
	await expect(mode(page)).toBeChecked();
	expect(Date.now() - began).toBeLessThan(1000);
	await expect(page.locator("html.s-changing, .s-seam")).toHaveCount(0);
	await expect(page.locator("#top").getByText(FAILED)).toHaveCount(0);
	await expect(breakIce).toBeHidden();
	await expect(mode(page)).toBeFocused();
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("saved Live opens with Break the ice hidden and restores it on Freeze or failure (FR-01, FR-06)", async ({
	page,
}) => {
	await page.addInitScript(() => localStorage.setItem("mode", "live"));
	await page.goto("/");
	const breakIce = page.getByRole("button", { name: "Break the ice" });
	await expect(mode(page)).toBeChecked();
	await expect(breakIce).toBeHidden();
	await mode(page).click();
	await expectFrozen(page);
	await expect(breakIce).toBeVisible();

	await page.addInitScript(() => localStorage.setItem("mode", "live"));
	await page.route("**/live.*.js", (route) => route.abort());
	await page.goto("/");
	await expect(page.locator("header").getByText(FAILED)).toBeVisible();
	await expectFrozen(page);
	await expect(breakIce).toBeVisible();
});

test("with reduced motion nothing turns, waits or moves (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await page.evaluate(() => {
		const seen: number[] = [];
		const sawTransition = { value: false };
		Object.assign(window, { seen, sawTransition });
		new MutationObserver(() => {
			seen.push(document.getAnimations().length);
			if (
				document.documentElement.classList.contains("s-changing") ||
				document.querySelector(".s-turning, .s-seam")
			) {
				sawTransition.value = true;
			}
		}).observe(document, { attributes: true, childList: true, subtree: true });
	});
	const began = Date.now();
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	const took = Date.now() - began;
	await settled(page);
	expect(took).toBeLessThan(1_000);
	await demo(page, "leak").click();
	await expect(slot(page, "leak")).toContainText("It was Amna's copy");
	const offBegan = Date.now();
	await mode(page).click();
	await expect(mode(page)).not.toBeChecked();
	expect(Date.now() - offBegan).toBeLessThan(500);
	await expectFrozen(page);
	const { seen, sawTransition } = await page.evaluate(() => {
		const w = window as unknown as {
			seen: number[];
			sawTransition: { value: boolean };
		};
		return { seen: w.seen, sawTransition: w.sawTransition.value };
	});
	expect(seen.length).toBeGreaterThan(0);
	expect(Math.max(...seen)).toBe(0);
	expect(sawTransition).toBe(false);
});

for (const width of [320, 390, 768, 1440]) {
	test(`Live fits a ${width}px screen, with targets of 44px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		if (width < 768) {
			await page.getByRole("button", { name: "Live and theme" }).click();
		}
		await goLive(page);
		// On narrow screens the editorial cover places Leak tracing past the initial observer margin.
		await slot(page, "leak").scrollIntoViewIfNeeded();
		await expect(demo(page, "leak")).toBeVisible();
		for (const control of [mode(page), demo(page, "leak")]) {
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
	});
}
