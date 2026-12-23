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
/** The first control of each demo that is built. The placeholder stands in for the others. */
const controls: Record<string, string> = { honeypot: "Mirror", leak: "Amna" };
const demo = (page: Page, name: string) =>
	slot(page, name).getByRole("button", { name: controls[name] ?? "Press" });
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
	await expect(page.getByText("Placeholder demo")).toHaveCount(0);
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
	const code = await Promise.all(
		frozen.map(async (url) => (await page.request.get(url)).text()),
	);
	expect(code.join("")).toContain("aria-checked");
	expect(code.join("")).not.toContain("Placeholder demo");
	const compressed = code.reduce(
		(total, text) => total + gzipSync(text).length,
		0,
	);
	expect(compressed).toBeLessThanOrEqual(10_240);

	await goLive(page);
	expect(scripts.length).toBeGreaterThan(frozen.length);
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
			const style = getComputedStyle(root);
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

test("pressing, typing or scrolling finishes a change at once once loaded (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	const finishEarly = async (
		start: () => Promise<void>,
		act: () => Promise<void>,
		expectedLive: boolean,
	) => {
		await start();
		await expect(page.locator("html.s-changing")).toHaveCount(1);
		const began = Date.now();
		await act();
		await settled(page);
		expect(Date.now() - began).toBeLessThan(700);
		await expect(mode(page)).toHaveAttribute(
			"aria-checked",
			String(expectedLive),
		);
	};

	await finishEarly(
		() => mode(page).click(),
		() => page.locator("#work").dispatchEvent("pointerdown"),
		true,
	);
	await finishEarly(
		() => mode(page).click(),
		() => page.keyboard.press("Shift"),
		false,
	);
	await finishEarly(
		() => mode(page).click(),
		() => page.mouse.wheel(0, 120),
		true,
	);
	await finishEarly(
		() => mode(page).click(),
		() => page.locator("#work").dispatchEvent("pointerdown"),
		false,
	);
	await finishEarly(
		() => mode(page).click(),
		() => page.keyboard.press("Shift"),
		true,
	);
	await finishEarly(
		() => mode(page).click(),
		() => page.mouse.wheel(0, 120),
		false,
	);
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

test("pressing the switch several times quickly matches the switch with no demo running (FR-06)", async ({
	page,
}) => {
	await page.goto("/");
	// Even number of presses: settles on Frozen with nothing left running.
	await mode(page).click();
	await expect(page.locator("html.s-changing")).toHaveCount(1);
	for (let i = 0; i < 3; i++) {
		await mode(page).click();
		await page.waitForTimeout(40);
	}
	await settled(page);
	await expectFrozen(page);
	await expect(page.locator('[id^="glass-"]')).toHaveCount(0);
	await expect(slot(page, "leak").getByRole("button")).toHaveCount(0);

	// Odd number of presses: settles on Live.
	await mode(page).click();
	await expect(page.locator("html.s-changing")).toHaveCount(1);
	for (let i = 0; i < 2; i++) {
		await mode(page).click();
		await page.waitForTimeout(120);
	}
	await settled(page);
	await expect(mode(page)).toBeChecked();
	expect(await themeOf(page)).toBe("live");
	await expect(page.locator(".s-ice canvas")).toHaveCount(1);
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
		await expect(slot(page, "leak")).not.toContainText("Placeholder demo");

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
	expect(await themeOf(page)).toBe("live-dark");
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
	await theme.click();
	await expect.poll(drawing).toBe(light);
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
			const style = getComputedStyle(document.documentElement);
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
	test(`Live fits a ${width}px screen, with targets of 44px, or 40px for chips`, async ({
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
		for (const [control, height] of [
			[mode(page), 44],
			[demo(page, "leak"), 40],
		] as const) {
			const box = await control.boundingBox();
			expect(box?.height).toBeGreaterThanOrEqual(height);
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
