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
const loading = (page: Page) => page.locator(".s-loading");
const savedMode = (page: Page) =>
	page.evaluate(() => localStorage.getItem("mode"));

async function goLive(page: Page) {
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	await expect(loading(page)).toHaveCount(0);
}

async function expectFrozen(page: Page) {
	await expect(mode(page)).not.toBeChecked();
	await expect(loading(page)).toHaveCount(0);
	expect(await themeOf(page)).toMatch(/^frozen/);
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
	expect(code.join("").length).toBeLessThan(6_000);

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

test("shows the emblem turning for at least a turn, then Live", async ({
	page,
}) => {
	await page.goto("/");
	const began = Date.now();
	await mode(page).click();
	await expect(loading(page)).toBeVisible();
	await expect(loading(page)).toHaveRole("status");
	await expect(loading(page)).toHaveText("Loading the live version");
	expect(await themeOf(page)).toBe("frozen");
	await expect(mode(page)).not.toBeChecked();
	expect(
		await loading(page)
			.locator("svg")
			.evaluate((svg) => getComputedStyle(svg).animationName),
	).toBe("s-turn");
	await expect(mode(page)).toBeChecked();
	expect(Date.now() - began).toBeGreaterThanOrEqual(1150);
	expect(await themeOf(page)).toBe("live");
	await expect(loading(page)).toHaveCount(0);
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
	await expect(loading(page)).toHaveCount(0);
	await page.keyboard.press("Enter");
	// At once: no waiting for anything.
	expect(await mode(page).getAttribute("aria-checked")).toBe("false");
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
	expect(await savedMode(page)).toBe("frozen");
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
	await mode(page).focus();
	await page.keyboard.press("Space");
	await expect(loading(page)).toBeFocused();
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
		await expect(loading(page)).toBeVisible();
		await expect(loading(page)).toHaveCount(0);
		await expect(link).toBeFocused();
		await expect(page.locator("header").getByText(FAILED)).toBeVisible();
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
			started.push(target);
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

test("with reduced motion nothing turns, waits or moves (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await page.evaluate(() => {
		const seen: number[] = [];
		Object.assign(window, { seen });
		new MutationObserver(() =>
			seen.push(document.getAnimations().length),
		).observe(document, { attributes: true, childList: true, subtree: true });
	});
	const began = Date.now();
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	await expect(loading(page)).toHaveCount(0);
	expect(Date.now() - began).toBeLessThan(1_000);
	await demo(page, "leak").click();
	await expect(slot(page, "leak")).toContainText("It was Amna's copy");
	const seen = await page.evaluate(
		() => (window as unknown as { seen: number[] }).seen,
	);
	expect(seen.length).toBeGreaterThan(0);
	expect(Math.max(...seen)).toBe(0);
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
