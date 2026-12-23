import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { isFrozenScript } from "./frozen";

const copy = readFileSync(
	new URL("../../../../docs/content.md", import.meta.url),
	"utf8",
);

/** The part of docs/content.md under one `##` heading. */
function part(name: string): string {
	const text = copy.split(`\n## ${name}\n`)[1]?.split("\n## ")[0];
	if (!text) throw new Error(`content.md has no "${name}"`);
	return text;
}

/** What it says in quotes and bullets, without the Markdown. */
function lines(text: string): string[] {
	return [...text.matchAll(/^(?:>|-) (.+)$/gm)].map(([, line]) =>
		String(line).replace(/\*\*|^_|_$/g, ""),
	);
}

const projects = [
	...part("Work").matchAll(/^\| \d \| (.+?) \| (.+?) \| /gm),
].map(([, title, summary]) => ({
	title: String(title),
	summary: String(summary),
}));

/** The page's text in one line, folded roles included. */
const textOf = (page: Page) =>
	page
		.locator("main")
		.evaluate((main) => String(main.textContent).replace(/\s+/g, " "));

const picker = (page: Page) =>
	page.getByRole("group", { name: "Choose a project" });
const choose = (page: Page, title: string) =>
	picker(page).getByRole("radio", { name: title }).check();
const shown = (page: Page) => page.locator(".s-picker__panel:visible");

test("loads without errors, and asks for no demo code while it is used (FR-02)", async ({
	page,
}) => {
	const problems: string[] = [];
	const scripts: string[] = [];
	page.on("pageerror", (error) => problems.push(error.message));
	page.on("console", (message) => {
		if (["error", "warning"].includes(message.type())) {
			problems.push(message.text());
		}
	});
	page.on("request", (request) => {
		if (request.resourceType() === "script") scripts.push(request.url());
	});

	const response = await page.goto("/");
	expect(response?.status()).toBe(200);
	await expect(page).toHaveTitle("sn0-y");

	for (const { title } of projects) {
		await choose(page, title);
	}
	for (const role of await page.locator("summary").all()) await role.click();
	await page.waitForLoadState("networkidle");

	// Frozen allows only finite FR-02 animations on the emblem, mode change, and small answers.
	const active = await page.evaluate(() => {
		const allowed =
			".s-shards, .s-shards *, .s-turning, .s-turning *, .s-button, .s-fold summary svg, .s-marker";
		return document.getAnimations().map((animation) => {
			const target =
				animation.effect instanceof KeyframeEffect
					? animation.effect.target
					: null;
			const iterations = animation.effect?.getTiming().iterations ?? 0;
			return {
				allowed: target instanceof Element && target.matches(allowed),
				finite: Number.isFinite(iterations),
			};
		});
	});
	expect(active.every((a) => a.allowed && a.finite)).toBe(true);
	await expect
		.poll(() => page.evaluate(() => document.getAnimations().length))
		.toBe(0);
	expect(problems).toEqual([]);
	expect(scripts.filter((url) => !isFrozenScript(url))).toEqual([]);
});

test("with reduced motion nothing moves in Frozen (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	for (const { title } of projects) {
		await choose(page, title);
	}
	for (const role of await page.locator("summary").all()) await role.click();
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("the first screen fits a phone (FR-01)", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	const hero = page.locator("#top");
	const brand = hero.getByRole("heading", { level: 1, name: "sn0-y" });
	const standfirst = hero.locator(".standfirst");
	const breakIce = hero.getByRole("button", { name: "Break the ice" });
	const plate = hero.locator(".s-plate");
	const name = hero.getByText("Sheikh Showhanur Rahman, United Arab Emirates");
	const workLink = page
		.getByRole("navigation", { name: "Main" })
		.getByRole("link", { name: "Work" });
	await expect(standfirst).toHaveText(
		"I build and run the software that online communities depend on.",
	);
	for (const item of [
		brand,
		standfirst,
		breakIce,
		workLink,
		plate,
		name,
		page.getByRole("button", { name: "Live and theme" }),
	]) {
		await expect(item).toBeInViewport({ ratio: 1 });
	}
	expect((await breakIce.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(
		44,
	);
	expect((await workLink.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(
		44,
	);
	const size = (el: Element) =>
		Number.parseFloat(getComputedStyle(el).fontSize);
	expect(await name.evaluate(size)).toBeLessThan(await brand.evaluate(size));

	await workLink.click();
	await expect(picker(page)).toBeInViewport();
});

for (const width of [320, 390, 767]) {
	test(`cover stacks the drawing above the type without overlap at ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		const menu = await page.locator(".s-menu__bar").first().boundingBox();
		const plate = await page.locator(".s-plate").boundingBox();
		const brand = await page.locator("h1.masthead").boundingBox();
		const standfirst = await page.locator(".standfirst").boundingBox();
		const breakIce = await page
			.getByRole("button", { name: "Break the ice" })
			.boundingBox();
		const byline = await page.locator(".s-cover__by").boundingBox();
		const menuBottom = (menu?.y ?? 0) + (menu?.height ?? 0);
		expect(plate?.y ?? 0).toBeGreaterThanOrEqual(menuBottom);
		expect((plate?.y ?? 0) + (plate?.height ?? 0)).toBeLessThanOrEqual(
			(brand?.y ?? 0) + 1,
		);
		expect((brand?.y ?? 0) + (brand?.height ?? 0)).toBeLessThanOrEqual(
			(standfirst?.y ?? 0) + 1,
		);
		expect(
			(standfirst?.y ?? 0) + (standfirst?.height ?? 0),
		).toBeLessThanOrEqual((breakIce?.y ?? 0) + 1);
		expect((breakIce?.y ?? 0) + (breakIce?.height ?? 0)).toBeLessThanOrEqual(
			(byline?.y ?? 0) + 1,
		);
		expect(breakIce?.height ?? 0).toBeGreaterThanOrEqual(44);
	});
}

for (const width of [768, 1440]) {
	test(`cover pairs the type and drawing side by side without overlap at ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto("/");
		const textCol = await page
			.locator(".s-cover__in > div:first-child")
			.boundingBox();
		const plate = await page.locator(".s-plate").boundingBox();
		const brand = await page.locator("h1.masthead").boundingBox();
		const standfirst = await page.locator(".standfirst").boundingBox();
		const breakIce = await page
			.getByRole("button", { name: "Break the ice" })
			.boundingBox();
		const byline = await page.locator(".s-cover__by").boundingBox();
		const textRight = (textCol?.x ?? 0) + (textCol?.width ?? 0);
		expect(plate?.x ?? 0).toBeGreaterThanOrEqual(textRight - 1);
		for (const item of [brand, standfirst, breakIce]) {
			const itemRight = (item?.x ?? 0) + (item?.width ?? 0);
			expect(itemRight).toBeLessThanOrEqual((plate?.x ?? 0) + 1);
		}
		expect((plate?.y ?? 0) + (plate?.height ?? 0)).toBeLessThanOrEqual(
			(byline?.y ?? 0) + 1,
		);
	});
}

test("editorial drawing and byline mark load as decorative CSS masks", async ({
	page,
}) => {
	await page.goto("/");
	const masks = await page.evaluate(() => {
		const plateBefore = getComputedStyle(
			document.querySelector(".s-plate") as Element,
			"::before",
		);
		const bylineBefore = getComputedStyle(
			document.querySelector(".s-cover__by") as Element,
			"::before",
		);
		return {
			plateMask: plateBefore.maskImage,
			platePointerEvents: plateBefore.pointerEvents,
			bylineMask: bylineBefore.maskImage,
		};
	});
	expect(masks.plateMask).not.toBe("none");
	expect(masks.platePointerEvents).toBe("none");
	expect(masks.bylineMask).not.toBe("none");
	await expect(
		page
			.locator(".s-plate")
			.locator("a, button, input, select, textarea, [tabindex]"),
	).toHaveCount(0);
});

test("says what docs/content.md says, and no more roles or projects", async ({
	page,
}) => {
	await page.goto("/");
	const text = await textOf(page);
	const expected = [
		"First screen",
		"Work",
		"Servers",
		"Experience",
		"Contact",
	].flatMap((name) => lines(part(name)));
	expect(expected.length).toBeGreaterThan(25);
	expect(expected.filter((line) => !text.includes(line))).toEqual([]);

	const roles = [...part("Experience").matchAll(/^\*\*(.+?)\*\*, (.+)$/gm)].map(
		([, title, place]) => [
			title,
			// A sentence there, a line of its own here.
			String(place).replace(/^\w/, (letter) => letter.toUpperCase()),
		],
	);
	const rows = await page
		.locator("summary")
		.evaluateAll((all) =>
			all.map((row) => [
				row.querySelector("h3")?.textContent,
				row.querySelector("span")?.textContent,
			]),
		);
	expect(rows).toEqual(roles);
	await expect(page.locator(".s-picker__panel")).toHaveCount(projects.length);
});

test("shows one project at a time, and works with a keyboard (FR-03)", async ({
	page,
}) => {
	await page.goto("/");
	expect(projects).toHaveLength(6);
	await picker(page).getByRole("radio").first().focus();
	for (const { title, summary } of projects) {
		await expect(
			picker(page).getByRole("radio", { name: title }),
		).toBeChecked();
		await expect(shown(page)).toHaveCount(1);
		await expect(shown(page).getByRole("heading")).toHaveText(title);
		await expect(shown(page)).toContainText(summary);
		await page.keyboard.press("ArrowDown");
	}
	await expect(picker(page).getByRole("radio").first()).toBeChecked();
});

test("the stills say what the approved page says", async ({ page }) => {
	const approved = readFileSync(
		new URL("../../../../docs/site/index.html", import.meta.url),
		"utf8",
	).replaceAll("img/", "http://127.0.0.1/none/");
	const words = (panels: Element[]) =>
		panels.map((panel) => {
			const still = panel.cloneNode(true) as Element;
			// The links differ, because only this page has project pages.
			for (const el of still.querySelectorAll("a")) el.remove();
			return String(still.textContent).replace(/\s+/g, "");
		});
	await page.goto("/");
	const here = await page.locator(".s-picker__panel").evaluateAll(words);
	await page.setContent(approved, { waitUntil: "commit" });
	const there = await page.locator(".s-picker__panel").evaluateAll(words);
	expect(there).toHaveLength(6);
	expect(here).toEqual(there);
});

test("a role leads to its projects (FR-04)", async ({ page }) => {
	await page.goto("/");
	const role = page.locator("details", { hasText: "Game Test Pilot" }).last();
	await role.locator("summary").click();
	await role.getByRole("link", { name: "Prize draw" }).click();
	await expect(shown(page).getByRole("heading")).toHaveText("Prize draw");
	await expect(page.locator("#work")).toBeInViewport();
	await expect(page).toHaveURL(/#work$/);
});

test("the race picture follows the theme, and only one is loaded", async ({
	page,
}) => {
	const pictures: string[] = [];
	page.on("request", (request) => {
		if (request.url().includes("prize-draw")) pictures.push(request.url());
	});
	await page.emulateMedia({ colorScheme: "light" });
	await page.goto("/");
	await choose(page, "Prize draw");
	const race = shown(page).getByRole("img");
	await expect(race).toHaveCount(1);
	await race.scrollIntoViewIfNeeded();
	await expect.poll(() => pictures.length).toBe(1);

	const light = await race.getAttribute("src");
	await page.getByRole("switch", { name: "Dark theme" }).click();
	await expect(race).toHaveCount(1);
	expect(await race.getAttribute("src")).not.toBe(light);
});

test("the first load stays under 200 KB (NFR-01)", async ({ page }) => {
	const cdp = await page.context().newCDPSession(page);
	let bytes = 0;
	await cdp.send("Network.enable");
	cdp.on("Network.loadingFinished", (event) => {
		bytes += event.encodedDataLength;
	});
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/", { waitUntil: "networkidle" });
	expect(bytes).toBeGreaterThan(10_000);
	expect(bytes).toBeLessThan(200_000);
});

test.describe("with a finger", () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

	test("dragging across the map scrolls the page", async ({ page }) => {
		await page.goto("/");
		await choose(page, "Map Assistant");
		const map = page.getByRole("img", { name: /game map/ });
		await map.scrollIntoViewIfNeeded();
		const box = await map.boundingBox();
		if (!box) throw new Error("The map is not on the page");
		const before = await page.evaluate(() => scrollY);
		const cdp = await page.context().newCDPSession(page);
		const x = box.x + box.width / 2;
		const y = box.y + box.height / 2;
		// Real touches: with `touch-action: none` on the map, these don't scroll.
		const touch = (type: "touchStart" | "touchMove" | "touchEnd", up = 0) =>
			cdp.send("Input.dispatchTouchEvent", {
				type,
				touchPoints: type === "touchEnd" ? [] : [{ x, y: y - up }],
			});
		await touch("touchStart");
		for (let up = 10; up <= 150; up += 10) await touch("touchMove", up);
		await touch("touchEnd");
		await expect
			.poll(() => page.evaluate(() => scrollY))
			.toBeGreaterThan(before + 100);
	});
});

test.describe("without JavaScript (FR-02)", () => {
	test.use({ javaScriptEnabled: false });

	test("projects can be chosen, roles opened, and no switch shows", async ({
		page,
	}) => {
		await page.goto("/");
		for (const { title, summary } of projects) {
			await choose(page, title);
			await expect(shown(page)).toHaveCount(1);
			await expect(shown(page)).toContainText(summary);
		}
		const roles = await page.locator("details").all();
		expect(roles).toHaveLength(5);
		for (const role of roles) {
			const inside = role.locator(".s-fold__in");
			await expect(inside).toBeHidden();
			await role.locator("summary").click();
			await expect(inside).toBeVisible();
		}
		await expect(page.locator("[role=switch]:visible")).toHaveCount(0);
		await expect(
			page.getByRole("button", { name: "Break the ice" }),
		).toBeHidden();
		await expect(
			page.locator("button:visible", { hasText: "Break the ice" }),
		).toHaveCount(0);
	});

	test("every link leads somewhere", async ({ page }) => {
		await page.goto("/");
		// A project named under a role can't be picked without a script, so it leads to its page.
		const chips = await page
			.locator(".s-chip")
			.evaluateAll((all) => all.map((chip) => chip.getAttribute("href")));
		expect(chips).toHaveLength(7);
		for (const href of chips) expect(href).toMatch(/^\/work\/[a-z-]+$/);

		const contact = page.locator("#contact");
		await expect(
			contact.getByRole("link", { name: "Email me" }),
		).toHaveAttribute("href", /^mailto:/);
		await expect(contact.getByRole("link", { name: "LinkedIn" })).toBeVisible();
		await expect(contact.getByRole("link", { name: "GitHub" })).toBeVisible();
	});
});

for (const width of [320, 390, 768, 1440]) {
	test(`every project and open role fits ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		for (const role of await page.locator("summary").all()) await role.click();
		for (const { title } of projects) {
			await choose(page, title);
			const wide = await page.evaluate(
				() =>
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth,
			);
			expect(wide, title).toBeLessThanOrEqual(0);
		}
	});
}
