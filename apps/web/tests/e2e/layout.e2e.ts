import { expect, type Page, test } from "@playwright/test";

const themeOf = (page: Page) =>
	page.evaluate(() => document.documentElement.dataset.theme);
const groundOf = (page: Page) =>
	page.evaluate(
		() => getComputedStyle(document.documentElement).backgroundColor,
	);
const themeSwitch = (page: Page) =>
	page.getByRole("switch", { name: "Dark theme" });

const LIGHT = "rgb(242, 249, 250)";
const DARK = "rgb(6, 14, 37)";
/** Waits for a change of theme to end. It begins in the same task as the press. */
const changed = (page: Page) =>
	expect(page.locator("html:not(.s-changing)")).toHaveCount(1);

test.describe("theme (FR-10)", () => {
	test("follows the device until the switch is used", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "dark" });
		await page.goto("/");
		expect(await themeOf(page)).toBe("frozen-dark");
		expect(await groundOf(page)).toBe(DARK);
		await expect(themeSwitch(page)).toHaveAttribute("aria-checked", "true");

		await page.emulateMedia({ colorScheme: "light" });
		await expect(themeSwitch(page)).toHaveAttribute("aria-checked", "false");
		expect(await themeOf(page)).toBe("frozen");
		expect(await groundOf(page)).toBe(LIGHT);
		expect(await page.evaluate(() => localStorage.length)).toBe(0);
	});

	test("remembers the choice over the device", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "light" });
		await page.goto("/");
		await themeSwitch(page).click();
		await changed(page);
		expect(await themeOf(page)).toBe("frozen-dark");
		expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
			"dark",
		);

		await page.reload();
		expect(await themeOf(page)).toBe("frozen-dark");
		await expect(themeSwitch(page)).toHaveAttribute("aria-checked", "true");

		await themeSwitch(page).click();
		await changed(page);
		await page.emulateMedia({ colorScheme: "dark" });
		await page.reload();
		expect(await themeOf(page)).toBe("frozen");
	});

	test("is set before the page is drawn", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "light" });
		await page.addInitScript(() => {
			localStorage.setItem("theme", "dark");
			new MutationObserver((_, observer) => {
				if (!document.body) return;
				observer.disconnect();
				document.documentElement.dataset.themeAtBody =
					document.documentElement.dataset.theme;
			}).observe(document, { childList: true, subtree: true });
		});
		await page.goto("/");
		await expect(page.locator("html")).toHaveAttribute(
			"data-theme-at-body",
			"frozen-dark",
		);
	});

	test("ignores a saved value it doesn't know", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "dark" });
		await page.addInitScript(() => localStorage.setItem("theme", "purple"));
		await page.goto("/");
		expect(await themeOf(page)).toBe("frozen-dark");
	});

	test("keeps Live on when the theme changes", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "light" });
		await page.goto("/");
		await page.getByRole("switch", { name: /^Live/ }).click();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
		await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
		await expect(page.locator(".s-turning, [data-turning]")).toHaveCount(0);
		await themeSwitch(page).click();
		await changed(page);
		expect(await themeOf(page)).toBe("live-dark");
		await themeSwitch(page).click();
		await changed(page);
		expect(await themeOf(page)).toBe("live");
	});

	test("works with a keyboard", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "light" });
		await page.goto("/");
		await themeSwitch(page).focus();
		await page.keyboard.press("Space");
		await changed(page);
		expect(await themeOf(page)).toBe("frozen-dark");
		await page.keyboard.press("Enter");
		await changed(page);
		expect(await themeOf(page)).toBe("frozen");
	});

	test("keeps the choice for this page when storage is blocked", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (error) => errors.push(error.message));
		await page.emulateMedia({ colorScheme: "light" });
		await page.addInitScript(() => {
			Object.defineProperty(window, "localStorage", {
				get() {
					throw new DOMException("Blocked", "SecurityError");
				},
			});
		});
		await page.goto("/");
		expect(await themeOf(page)).toBe("frozen");
		await themeSwitch(page).click();
		await changed(page);
		expect(await themeOf(page)).toBe("frozen-dark");
		// The device changing afterwards doesn't undo what the visitor chose.
		await page.emulateMedia({ colorScheme: "dark" });
		await page.emulateMedia({ colorScheme: "light" });
		expect(await themeOf(page)).toBe("frozen-dark");
		expect(errors).toEqual([]);
	});

	test("catches up when the back button restores an old page", async ({
		page,
	}) => {
		await page.emulateMedia({ colorScheme: "light" });
		await page.goto("/");
		await page.evaluate(() => {
			localStorage.setItem("theme", "dark");
			dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
		});
		expect(await themeOf(page)).toBe("frozen-dark");
		await expect(themeSwitch(page)).toHaveAttribute("aria-checked", "true");
	});
});

test.describe("without JavaScript (FR-02)", () => {
	test.use({ javaScriptEnabled: false });

	for (const [colorScheme, ground] of [
		["light", LIGHT],
		["dark", DARK],
	] as const) {
		test(`follows a ${colorScheme} device and hides the switch`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme });
			await page.goto("/");
			await expect(page.locator("html")).toHaveCSS("background-color", ground);
			await expect(page.locator(".s-controls")).toBeHidden();
			await expect(page.locator("[role=switch]:visible")).toHaveCount(0);
			await expect(
				page.getByRole("navigation", { name: "Main" }),
			).toBeVisible();
		});
	}
});

test("every page describes itself for search and sharing (NFR-05)", async ({
	page,
	request,
}) => {
	await page.goto("/");
	const meta = (name: string) =>
		page
			.locator(`meta[name="${name}"], meta[property="${name}"]`)
			.getAttribute("content");

	await expect(page).toHaveTitle("sn0-y");
	expect(await meta("description")).toBeTruthy();
	expect(await meta("og:title")).toBe("sn0-y");
	expect(await meta("og:description")).toBe(await meta("description"));
	expect(await meta("og:url")).toBe("https://sn0-y.moe/");
	expect(await meta("og:image:alt")).toBeTruthy();
	expect(await meta("twitter:card")).toBe("summary_large_image");

	const image = new URL(String(await meta("og:image")));
	expect(image.origin).toBe("https://sn0-y.moe");
	const png = await (await request.get(image.pathname)).body();
	expect(png.toString("latin1", 1, 4)).toBe("PNG");
	expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);

	for (const icon of await page.locator('link[rel*="icon"]').all()) {
		const href = String(await icon.getAttribute("href"));
		expect((await request.get(href)).ok(), href).toBe(true);
	}
});

test("everything comes from this site, and the font loads once (NFR-04)", async ({
	page,
	baseURL,
}) => {
	const urls: string[] = [];
	page.on("request", (request) => urls.push(request.url()));
	await page.goto("/", { waitUntil: "networkidle" });
	expect(urls.filter((url) => !url.startsWith(String(baseURL)))).toEqual([]);
	expect(urls.filter((url) => url.endsWith(".woff2"))).toHaveLength(1);
	expect(
		await page.evaluate(() => document.fonts.check("16px Geologica")),
	).toBe(true);
	await expect(page.locator("body")).toHaveCSS("font-family", /^Geologica/);
});

test.describe("the switches on a phone", () => {
	test.use({ viewport: { width: 390, height: 844 } });
	const opener = (page: Page) =>
		page.getByRole("button", { name: "Live and theme" });
	const switches = (page: Page) => page.getByRole("switch");
	const expectOpen = async (page: Page, open: boolean) => {
		await expect(opener(page)).toHaveAttribute("aria-expanded", String(open));
		await expect(switches(page)).toHaveCount(open ? 2 : 0);
		await expect(
			page.locator("header").getByText("Work", { exact: true }),
		).toBeVisible({ visible: !open });
	};

	test("one icon opens and closes them", async ({ page }) => {
		for (const path of ["/", "/work/leak-tracing/"]) {
			await page.goto(path);
			await expectOpen(page, false);
			await opener(page).click();
			await expectOpen(page, true);
			await opener(page).click();
			await expectOpen(page, false);
			await opener(page).click();
			await page.locator("h1").click();
			await expectOpen(page, false);
		}
	});

	test("they work by keyboard, and Escape gives the focus back", async ({
		page,
	}) => {
		await page.goto("/");
		await page.getByRole("link", { name: "Contact" }).focus();
		await page.keyboard.press("Tab");
		await expect(opener(page)).toBeFocused();
		await page.keyboard.press("Enter");
		await expectOpen(page, true);
		await page.keyboard.press("Tab");
		await page.keyboard.press("Tab");
		await expect(themeSwitch(page)).toBeFocused();
		const before = await themeOf(page);
		await page.keyboard.press("Space");
		await changed(page);
		expect(await themeOf(page)).not.toBe(before);
		// Both can be changed without opening them twice.
		await expectOpen(page, true);
		await page.keyboard.press("Escape");
		await expectOpen(page, false);
		await expect(opener(page)).toBeFocused();
	});

	test("they close when the keyboard moves on into the page", async ({
		page,
	}) => {
		await page.goto("/");
		await opener(page).click();
		await themeSwitch(page).focus();
		await page.keyboard.press("Tab");
		await expect(
			page.getByRole("button", { name: "Break the ice" }),
		).toBeFocused();
		await expectOpen(page, false);
	});
});

for (const width of [768, 1440]) {
	test(`both switches show without opening anything at ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/work/leak-tracing/");
		await expect(page.getByRole("switch")).toHaveCount(2);
		await expect(
			page.getByRole("button", { name: "Live and theme" }),
		).toHaveCount(0);
	});
}

for (const width of [320, 390, 767, 768, 1440]) {
	test(`fits a ${width}px screen, below the menu and without sideways scrolling`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		const { scroll, client } = await page.evaluate(() => ({
			scroll: document.documentElement.scrollWidth,
			client: document.documentElement.clientWidth,
		}));
		expect(scroll).toBeLessThanOrEqual(client);
		// The menu floats and takes no space, so the page has to start below it.
		const menu = await page.locator(".s-menu__bar").first().boundingBox();
		const controls = await page.locator(".s-controls").boundingBox();
		expect(controls?.x).toBeGreaterThanOrEqual(
			(menu?.x ?? 0) + (menu?.width ?? 0) + 4,
		);
		const heading = await page.locator("h1").boundingBox();
		expect(heading?.y).toBeGreaterThan((menu?.y ?? 0) + (menu?.height ?? 0));
		const expectFit = async () => {
			for (const control of await page
				.locator("header :is(a, button):visible")
				.all()) {
				const box = await control.boundingBox();
				expect(box?.height).toBeGreaterThanOrEqual(44);
				expect(box?.width).toBeGreaterThanOrEqual(44);
				expect(box?.x).toBeGreaterThanOrEqual(0);
				expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
			}
		};
		await expectFit();
		if (width < 768) {
			const opener = page.getByRole("button", { name: "Live and theme" });
			await opener.click();
			await expect(page.getByRole("switch")).toHaveCount(2);
			await expect(
				page.locator("header").getByText("Work", { exact: true }),
			).toBeHidden();
			await expectFit();
			await page.keyboard.press("Escape");
			await expect(opener).toHaveAttribute("aria-expanded", "false");
			await expect(opener).toBeFocused();
		} else {
			await expect(
				page.getByRole("button", { name: "Live and theme" }),
			).toHaveCount(0);
			await expect(page.getByRole("switch")).toHaveCount(2);
		}
	});
}

for (const path of ["/", "/work/leak-tracing/"]) {
	for (const [width, expectedWidth] of [
		[768, 768 - 2 * (768 * 0.05)],
		[1440, 1200],
	] as const) {
		test(`${path}: menu bars and content share the ${expectedWidth}px spread at ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 844 });
			await page.goto(path);
			const menuBox = await page.locator(".s-menu").boundingBox();
			const leftBar = await page.locator(".s-menu__bar").first().boundingBox();
			const rightBar = await page.locator(".s-controls").boundingBox();
			const spreads = await page.locator(".s-spread").all();
			expect(spreads.length).toBeGreaterThan(0);
			expect(menuBox?.width ?? 0).toBeCloseTo(expectedWidth, 0);
			for (const spread of spreads) {
				const box = await spread.boundingBox();
				expect(box?.width ?? 0).toBeCloseTo(expectedWidth, 0);
				expect(Math.abs((menuBox?.x ?? 0) - (box?.x ?? 0))).toBeLessThanOrEqual(
					1,
				);
				expect(Math.abs((leftBar?.x ?? 0) - (box?.x ?? 0))).toBeLessThanOrEqual(
					1,
				);
				expect(
					Math.abs(
						(rightBar?.x ?? 0) +
							(rightBar?.width ?? 0) -
							((box?.x ?? 0) + (box?.width ?? 0)),
					),
				).toBeLessThanOrEqual(1);
			}
		});
	}
}

for (const width of [320, 767, 768]) {
	test(`header controls show visible keyboard focus at ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		const checkFocus = async () => {
			const focus = await page.evaluate(() => {
				const el = document.activeElement;
				if (!el) return null;
				const style = getComputedStyle(el);
				return {
					tag: el.tagName,
					outlineStyle: style.outlineStyle,
					outlineWidth: Number.parseFloat(style.outlineWidth),
				};
			});
			expect(focus?.outlineStyle).not.toBe("none");
			expect(focus?.outlineWidth ?? 0).toBeGreaterThanOrEqual(2);
		};
		await page.keyboard.press("Tab");
		await checkFocus();
		for (let i = 0; i < 4; i++) {
			await page.keyboard.press("Tab");
			await checkFocus();
		}
		if (width < 768) {
			const opener = page.getByRole("button", { name: "Live and theme" });
			await expect(opener).toBeFocused();
			await page.keyboard.press("Enter");
			await page.keyboard.press("Tab");
			await checkFocus();
			await page.keyboard.press("Escape");
			await expect(opener).toBeFocused();
			await checkFocus();
		}
	});
}
