import { readFileSync } from "node:fs";
import { expect, type Locator, type Page, test } from "@playwright/test";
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

/** Where something sits. Fails when it is hidden, so a missing box can't pass as zero. */
const boxOf = async (locator: Locator) => {
	await expect(locator).toBeVisible();
	const box = await locator.boundingBox();
	if (!box) throw new Error(`${locator} has no box`);
	return box;
};

test("Work menu link lands on the rule and intro clear of the sticky menu, and intros pair from 768px", async ({
	page,
}) => {
	for (const width of [390, 768, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		await page
			.getByRole("navigation", { name: "Main" })
			.getByRole("link", { name: "Work" })
			.click();
		const rule = page.locator("#work h2.s-rule");
		const intro = page.locator("#work .part__intro");
		await expect(rule).toBeInViewport({ ratio: 1 });
		await expect(intro).toBeInViewport({ ratio: 1 });
		const menuBox = await boxOf(page.locator(".s-menu__bar").first());
		const ruleBox = await boxOf(rule);
		expect(ruleBox.y, `${width}px`).toBeGreaterThan(menuBox.y + menuBox.height);
	}

	const pairs = [
		"#work .part__intro",
		"#servers .part__intro",
		"#contact .closing",
	];
	for (const width of [390, 767]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		for (const selector of pairs) {
			const children = page.locator(`${selector} > *`);
			const first = await boxOf(children.nth(0));
			const second = await boxOf(children.nth(1));
			expect(
				first.y + first.height,
				`${selector} ${width}px`,
			).toBeLessThanOrEqual(second.y + 1);
		}
	}
	for (const width of [768, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		for (const selector of pairs) {
			const children = page.locator(`${selector} > *`);
			const first = await boxOf(children.nth(0));
			const second = await boxOf(children.nth(1));
			expect(second.x, `${selector} ${width}px`).toBeGreaterThanOrEqual(
				first.x + first.width - 1,
			);
		}
	}
});

test("numbered project index changes columns at 640px and 900px and shows focus", async ({
	page,
}) => {
	await page.goto("/");
	const labels = picker(page).locator("label");
	await expect(labels).toHaveCount(projects.length);
	for (const [i, { title }] of projects.entries()) {
		const folio = labels.nth(i).locator("i.folio");
		await expect(folio).toHaveText(String(i + 1).padStart(2, "0"));
		await expect(folio).toHaveAttribute("aria-hidden", "true");
		await expect(
			picker(page).getByRole("radio", { name: title, exact: true }),
		).toHaveCount(1);
	}

	const checkColumns = async (
		width: number,
		expectedCols: number,
		leftOfShow: boolean,
	) => {
		await page.setViewportSize({ width, height: 844 });
		const boxes = await labels.evaluateAll((els) =>
			els.map((el) => {
				const r = el.getBoundingClientRect();
				return {
					x: Math.round(r.x),
					y: Math.round(r.y),
					w: r.width,
					h: r.height,
				};
			}),
		);
		const showBox = await boxOf(page.locator(".s-picker__show"));
		const colXs = new Set(boxes.map((b) => b.x));
		expect(colXs.size, `${width}px columns`).toBe(expectedCols);
		const namesBox = await boxOf(picker(page));
		if (leftOfShow) {
			expect(
				namesBox.x + namesBox.width,
				`${width}px left`,
			).toBeLessThanOrEqual(showBox.x + 1);
		} else {
			expect(
				namesBox.y + namesBox.height,
				`${width}px above`,
			).toBeLessThanOrEqual(showBox.y + 1);
		}
	};

	for (const width of [320, 390, 639]) await checkColumns(width, 2, false);
	for (const width of [640, 768, 899]) await checkColumns(width, 3, false);
	for (const width of [900, 1440]) await checkColumns(width, 1, true);

	await page.setViewportSize({ width: 1440, height: 844 });
	const firstRadio = picker(page).getByRole("radio").first();
	await firstRadio.focus();
	const outline = await page
		.locator(".s-picker__names :focus-visible + .choice")
		.evaluate((el) => {
			const style = getComputedStyle(el);
			return {
				style: style.outlineStyle,
				width: Number.parseFloat(style.outlineWidth),
			};
		});
	expect(outline.style).not.toBe("none");
	expect(outline.width).toBeGreaterThanOrEqual(2);

	await page.keyboard.press("ArrowRight");
	await expect(
		picker(page).getByRole("radio", { name: projects[1].title }),
	).toBeChecked();
	await page.keyboard.press("ArrowLeft");
	await expect(
		picker(page).getByRole("radio", { name: projects[0].title }),
	).toBeChecked();
	await page.keyboard.press("ArrowUp");
	await expect(
		picker(page).getByRole("radio", {
			name: projects[projects.length - 1].title,
		}),
	).toBeChecked();
	await page.keyboard.press("ArrowDown");
	await expect(
		picker(page).getByRole("radio", { name: projects[0].title }),
	).toBeChecked();
});

test("all seven projects keep links, status, Live demos and state, and Servers works in both modes", async ({
	page,
}) => {
	const slugs = [
		"leak-tracing",
		"playtest-access",
		"honeypot",
		"floe-modmail",
		"prize-draw",
		"map-assistant",
		"oo-moderation-center",
	];
	await page.goto("/");
	for (const [i, { title, summary }] of projects.entries()) {
		await choose(page, title);
		const panel = shown(page);
		await expect(panel).toContainText(summary);
		await expect(panel.locator("[data-demo]")).toHaveCount(1);
		await expect(panel.getByRole("button", { name: "Go live" })).toBeVisible();
		await expect(
			panel.getByRole("link", { name: `More about ${title}` }),
		).toHaveAttribute("href", `/work/${slugs[i]}/`);
		if (title === "Floe Modmail") {
			await expect(panel).toContainText("In development");
		}
		if (title === "Map Assistant") {
			await expect(
				panel.getByRole("link", { name: "Open the real tool" }),
			).toHaveAttribute("href", "https://strinova.fsltech.cn/");
		}
	}

	const servers = page.locator("#servers [data-demo='servers']");
	await expect(servers.getByRole("listitem")).toHaveCount(7);
	await expect(servers.locator("button, [role]")).toHaveCount(0);

	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);

	await choose(page, "Leak tracing");
	const leakBtn = shown(page).getByRole("button", { name: "Amna" });
	await expect(leakBtn).toBeVisible();
	await leakBtn.click();
	await expect(leakBtn).toHaveAttribute("aria-pressed", "true");

	for (const { title } of projects.slice(1)) {
		await choose(page, title);
		const panel = shown(page);
		await expect(
			panel.locator("button:visible, input:visible").first(),
		).toBeVisible();
		await expect(panel.getByRole("button", { name: "Go live" })).toBeHidden();
	}

	await choose(page, "Leak tracing");
	await expect(
		shown(page).getByRole("button", { name: "Amna" }),
	).toHaveAttribute("aria-pressed", "true");

	await servers.scrollIntoViewIfNeeded();
	await expect(
		servers.getByRole("switch", { name: "Control server" }),
	).toBeVisible();
	await expect(servers.getByRole("switch", { name: "Worker 1" })).toBeVisible();
	await expect(servers.getByRole("switch", { name: "Worker 2" })).toBeVisible();
});

test("every role link selects its project and Contact matches the prototype (FR-04)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 844 });
	await page.goto("/");
	const roles = page.locator("#experience details.s-fold");
	await expect(roles).toHaveCount(5);
	for (const role of await roles.all()) await role.locator("summary").click();
	for (const role of await roles.all())
		await expect(role).toHaveAttribute("open");
	await roles.nth(1).locator("summary").click();
	await expect(roles.nth(1)).not.toHaveAttribute("open");
	for (const [i, role] of (await roles.all()).entries()) {
		if (i !== 1) await expect(role).toHaveAttribute("open");
	}
	await roles.nth(1).locator("summary").click();

	const chips = page.locator("#experience a[data-pick]");
	await expect(chips).toHaveCount(8);
	const expectedTitles = await chips.evaluateAll((els) =>
		els.map((el) => el.textContent?.trim() ?? ""),
	);
	for (let i = 0; i < expectedTitles.length; i++) {
		const chip = chips.nth(i);
		await chip.scrollIntoViewIfNeeded();
		await chip.click();
		await expect(shown(page).getByRole("heading")).toHaveText(
			expectedTitles[i],
		);
		const menuBox = await boxOf(page.locator(".s-menu__bar").first());
		const ruleBox = await boxOf(page.locator("#work h2.s-rule"));
		expect(ruleBox.y).toBeGreaterThan(menuBox.y + menuBox.height);
	}

	const contact = page.locator("#contact");
	await expect(contact.locator("h2.s-rule")).toHaveText("Contact");
	await expect(contact.locator(".display")).toHaveText("Say hello");
	const email = contact.getByRole("link", { name: "Email me" });
	await expect(email).toHaveClass(/s-button--primary/);
	await expect(email).toHaveAttribute("href", "mailto:showhanur@hotmail.com");
	await expect(contact.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
		"href",
		"https://www.linkedin.com/in/showhanur",
	);
	await expect(contact.getByRole("link", { name: "GitHub" })).toHaveAttribute(
		"href",
		"https://github.com/sn0-y",
	);
	await expect(contact.locator('a[href$=".pdf"]')).toHaveCount(0);
});

test("controls meet 44px targets and long unbreakable names wrap without overflow", async ({
	page,
}) => {
	for (const width of [320, 390, 768, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		for (const role of await page.locator("#experience summary").all())
			await role.click();
		for (const selector of [
			"#work label",
			"#work .links a:visible",
			"#work button:visible",
			"#experience summary",
			"#experience .s-chip",
			"#contact a",
		]) {
			for (const control of await page.locator(selector).all()) {
				const box = await control.boundingBox();
				expect(
					box?.height ?? 0,
					`${selector} at ${width}px`,
				).toBeGreaterThanOrEqual(44);
			}
		}
	}

	for (const width of [320, 768]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/");
		await page.evaluate(() => {
			const word = "SupercalifragilisticexpialidociousLongUnbreakableName";
			const choice = document.querySelector(".s-index .choice");
			if (choice) choice.textContent = word;
			const what = document.querySelector(".s-picker__panel .what");
			if (what) what.textContent = `${word}${word}`;
			const roleTitle = document.querySelector("#experience summary h3");
			if (roleTitle) roleTitle.textContent = word;
			const rolePlace = document.querySelector("#experience summary span");
			if (rolePlace) rolePlace.textContent = word;
		});
		const overflow = await page.evaluate(
			() =>
				document.documentElement.scrollWidth -
				document.documentElement.clientWidth,
		);
		expect(overflow, `${width}px overflow`).toBeLessThanOrEqual(0);
		const overlap = await page
			.locator(".s-index label")
			.first()
			.evaluate((label) => {
				const folio = label.querySelector("i.folio");
				const choice = label.querySelector(".choice");
				if (!folio || !choice) return null;
				const f = folio.getBoundingClientRect();
				const c = choice.getBoundingClientRect();
				return {
					folioHeight: f.height,
					folioRight: f.right,
					choiceLeft: c.left,
				};
			});
		expect(
			overlap?.folioHeight ?? 999,
			`${width}px folio single line`,
		).toBeLessThan(30);
		expect(
			overlap?.folioRight ?? 999,
			`${width}px folio clear`,
		).toBeLessThanOrEqual((overlap?.choiceLeft ?? 0) + 1);
	}
});

test("shows one project at a time, and works with a keyboard (FR-03)", async ({
	page,
}) => {
	await page.goto("/");
	expect(projects).toHaveLength(7);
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
	expect(there).toHaveLength(7);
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
	await expect(race).not.toHaveAttribute("src", light ?? "");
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
			await expect(
				page.locator(".s-picker__names :checked + .choice"),
			).toHaveCSS("text-decoration-line", "underline");
			await expect(
				page.locator(".s-picker__names label:has(:checked) i.folio"),
			).toHaveCSS("text-decoration-line", "none");
		}
		const roles = await page.locator("details").all();
		expect(roles).toHaveLength(5);
		for (const role of roles) {
			const inside = role.locator(".s-fold__in");
			await expect(inside).toBeHidden();
			await role.locator("summary").click();
			await expect(inside).toBeVisible();
		}
		for (const role of roles) {
			await expect(role.locator(".s-fold__in")).toBeVisible();
		}
		await roles[0].locator("summary").click();
		await expect(roles[0].locator(".s-fold__in")).toBeHidden();
		for (const role of roles.slice(1)) {
			await expect(role.locator(".s-fold__in")).toBeVisible();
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
		expect(chips).toHaveLength(8);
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

for (const mode of ["frozen", "live"]) {
	test(`in ${mode}, a press at the very edge of a control still counts (FR-16)`, async ({
		page,
	}) => {
		await page.addInitScript((m) => localStorage.setItem("mode", m), mode);
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto("/");
		await expect(page.locator("html")).toHaveAttribute(
			"data-theme",
			new RegExp(`^${mode}`),
		);
		const fold = page.locator("#experience .s-fold").nth(1);
		const row = fold.locator("summary");
		const chip = page.locator("#experience .s-chip").first();
		const hold = async (control: typeof row, x: number) => {
			await control.scrollIntoViewIfNeeded();
			// In Live a fold above may still be opening or closing, which moves this one.
			await page.evaluate(() =>
				Promise.allSettled(
					document
						.getAnimations()
						.filter((move) => move instanceof CSSTransition)
						.map((move) => move.finished),
				),
			);
			await control.scrollIntoViewIfNeeded();
			const box = await control.boundingBox();
			if (!box) throw new Error("Nothing to press");
			await page.mouse.move(
				x < 0 ? box.x + box.width + x : box.x + x,
				box.y + box.height / 2,
			);
			await page.mouse.down();
			// As long as a real press, so the control has its pressed size.
			await page.waitForTimeout(80);
			await page.mouse.up();
		};
		// The left end, then the plus.
		await hold(row, 2);
		await expect(fold).toHaveAttribute("open", "");
		await hold(row, -10);
		await expect(fold).not.toHaveAttribute("open");

		await chip.evaluate((el) => {
			el.closest("details")?.setAttribute("open", "");
			el.addEventListener("click", (event) => {
				event.preventDefault();
				el.setAttribute("data-clicked", "");
			});
		});
		await hold(chip, 1);
		await expect(chip).toHaveAttribute("data-clicked", "");
	});
}

test("a press that ends on the next menu link opens neither (FR-16)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	const nav = page.getByRole("navigation", { name: "Main" });
	const work = await nav.getByRole("link", { name: "Work" }).boundingBox();
	const next = await nav
		.getByRole("link", { name: "Experience" })
		.boundingBox();
	if (!work || !next) throw new Error("No menu links");
	const y = work.y + work.height / 2;
	await page.mouse.move(work.x + work.width - 1, y);
	await page.mouse.down();
	await page.mouse.move(next.x + 1.5, y);
	// What a release here would land on.
	expect(
		await page.evaluate(
			([x, y]) =>
				document.elementFromPoint(x as number, y as number)?.textContent,
			[next.x + 1.5, y],
		),
	).toBe("Experience");
	await page.mouse.up();
	expect(new URL(page.url()).hash).toBe("");
});
