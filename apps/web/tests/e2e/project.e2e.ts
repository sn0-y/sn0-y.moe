import { readdirSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { expect, type Page, type Route, test } from "@playwright/test";
import { isFrozenScript } from "./frozen";

interface ProjectSpec {
	slug: string;
	title: string;
	stepsTitle: string;
	ordered: boolean;
	stepCount: number;
	links: string[];
}

const orderedProjects: ProjectSpec[] = [
	{
		slug: "leak-tracing",
		title: "Leak tracing",
		stepsTitle: "Follow a picture",
		ordered: true,
		stepCount: 5,
		links: [],
	},
	{
		slug: "playtest-access",
		title: "Playtest access",
		stepsTitle: "Choose a version",
		ordered: false,
		stepCount: 3,
		links: [],
	},
	{
		slug: "honeypot",
		title: "Honeypot",
		stepsTitle: "Follow a scam",
		ordered: true,
		stepCount: 5,
		links: [],
	},
	{
		slug: "floe-modmail",
		title: "Floe Modmail",
		stepsTitle: "Follow a message",
		ordered: true,
		stepCount: 4,
		links: [],
	},
	{
		slug: "prize-draw",
		title: "Prize draw",
		stepsTitle: "Follow a ticket",
		ordered: true,
		stepCount: 6,
		links: ["https://github.com/sn0-y/aimdle-gtp-giveaway-app"],
	},
	{
		slug: "map-assistant",
		title: "Map Assistant",
		stepsTitle: "Make a plan",
		ordered: true,
		stepCount: 3,
		links: [
			"https://strinova.fsltech.cn/",
			"https://github.com/fsltech-team/Strinova-Map-Assistant",
		],
	},
	{
		slug: "oo-moderation-center",
		title: "OO Moderation Center",
		stepsTitle: "Follow a report",
		ordered: true,
		stepCount: 5,
		links: [],
	},
];

/** A project has a scene when it has a file for one, so adding a scene changes nothing here. */
const withScene = new Set(
	readdirSync(join(import.meta.dirname, "../../src/components/scenes")).map(
		(file) => file.replace(/\.astro$/, ""),
	),
);

const folio = (value: number) => String(value).padStart(2, "0");

test.describe("without JavaScript (FR-02, FR-03)", () => {
	test.use({ javaScriptEnabled: false });

	for (const [index, project] of orderedProjects.entries()) {
		const nextProject = orderedProjects[
			(index + 1) % orderedProjects.length
		] as ProjectSpec;

		test(`${project.title}: opening, steps, questions, ice and next link work`, async ({
			page,
		}) => {
			await page.goto(`/work/${project.slug}/`);

			const workLink = page.locator(".open__index a", { hasText: "Work" });
			await expect(workLink).toBeVisible();
			await expect(workLink).toHaveAttribute("href", "/#work");
			await expect(page.locator(".open__index")).toContainText(
				`${folio(index + 1)} / ${folio(orderedProjects.length)}`,
			);

			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				project.title,
			);
			await expect(page.locator("h1 + p")).toBeVisible();
			for (const href of project.links) {
				await expect(
					page.locator(`.open__text .links a[href="${href}"]`),
				).toBeVisible();
			}

			const ice = page.locator(".open .s-ice");
			await expect(ice).toBeVisible();
			expect(
				await ice.evaluate((el) => getComputedStyle(el).backgroundImage),
			).not.toBe("none");

			const steps = await page.getByRole("radio").all();
			const texts = page.locator(".steps__text");
			expect(steps).toHaveLength(project.stepCount);
			await expect(texts).toHaveCount(project.stepCount);
			await expect(page.getByRole("radio").first()).toBeChecked();
			if (project.ordered) {
				await expect(page.locator("[data-play]")).toBeHidden();
			} else {
				await expect(page.locator("[data-play]")).toHaveCount(0);
			}

			if (withScene.has(project.slug)) {
				await expect(page.locator("svg.scene")).toHaveCount(1);
				await expect(page.locator("svg.scene")).toHaveAttribute(
					"aria-hidden",
					"true",
				);
			} else {
				await expect(page.locator("svg.scene")).toHaveCount(0);
			}

			if (project.ordered) {
				const labels = page.locator("fieldset .folio");
				await expect(labels).toHaveCount(project.stepCount);
				for (let i = 0; i < project.stepCount; i++) {
					await expect(labels.nth(i)).toHaveText(folio(i + 1));
					await expect(labels.nth(i)).toHaveAttribute("aria-hidden", "true");
				}
			} else {
				await expect(page.locator("fieldset .folio")).toHaveCount(0);
			}

			const expectedTickets = [3, 25, 40, 40, 8, 8];
			const expectedCarts = [0, 0, 0, 0, 0, 8];
			for (const [chosen, step] of steps.entries()) {
				await step.check();
				if (project.slug === "floe-modmail")
					await expectFloeStage(page, chosen);
				for (let i = 0; i < steps.length; i++) {
					await expect(texts.nth(i)).toBeVisible({ visible: i === chosen });
					await expect(texts.nth(i).locator("b")).toBeHidden();
				}
				// The mark is an underline on the label text, separate from any folio number.
				await expect(page.locator(":checked + span")).toHaveCSS(
					"text-decoration-line",
					"underline",
				);
				if (project.slug === "prize-draw") {
					const stepNum = chosen + 1;
					const sceneState = await page.evaluate(() => {
						const layer = (k: number) => {
							const el = document.querySelector(`[data-k="${k}"]`);
							return el ? Number(getComputedStyle(el).opacity) : null;
						};
						const visible = (selector: string) =>
							[...document.querySelectorAll(selector)].filter(
								(el) => Number(getComputedStyle(el).opacity) === 1,
							).length;
						return {
							k1: layer(1),
							k2: layer(2),
							k3: layer(3),
							k5: layer(5),
							k6: layer(6),
							tickets: visible("svg.scene .t"),
							carts: visible("svg.scene .cart"),
						};
					});
					expect(sceneState.k1).toBe(stepNum === 1 ? 1 : 0);
					expect(sceneState.k2).toBe(stepNum === 2 ? 1 : 0);
					expect(sceneState.k3).toBe(stepNum === 3 ? 1 : 0);
					expect(sceneState.k5).toBe(stepNum === 5 ? 1 : 0);
					expect(sceneState.k6).toBe(stepNum === 6 ? 1 : 0);
					expect(sceneState.tickets).toBe(expectedTickets[chosen]);
					expect(sceneState.carts).toBe(expectedCarts[chosen]);
				}
			}

			const questions = page.locator(".answers details.s-fold");
			await expect(questions).toHaveCount(5);
			await expect(questions.first()).toHaveAttribute("open");
			for (const question of (await questions.all()).slice(1)) {
				await expect(question).not.toHaveAttribute("open");
				await question.locator("summary").click();
			}
			for (const question of await questions.all()) {
				await expect(question.locator("h3")).toBeVisible();
				await expect(question.locator("p").first()).toBeVisible();
			}
			await expect(page.getByText("to use this one.")).toBeHidden();
			await expect(page.locator("[data-demo] img").first()).toBeVisible();

			const nextLink = page.locator(".next a");
			await expect(nextLink).toHaveAttribute(
				"href",
				`/work/${nextProject.slug}/`,
			);
			await expect(nextLink).toHaveAccessibleName(`Next: ${nextProject.title}`);
		});
	}
});

test("opening places the Prize draw scene beside the title from 900px, stacks below it, and leaves sceneless pages clean", async ({
	page,
}) => {
	for (const width of [900, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto("/work/prize-draw/");
		const desktop = await page.evaluate(() => {
			const open = document.querySelector(".open__in") as HTMLElement;
			const text = document.querySelector(".open__text") as HTMLElement;
			const scene = document.querySelector("svg.scene") as SVGSVGElement;
			const steps = document.querySelector(".steps") as HTMLElement;
			const cols = getComputedStyle(open)
				.gridTemplateColumns.trim()
				.split(/\s+/);
			return {
				childCount: open.children.length,
				colCount: cols.length,
				openRect: open.getBoundingClientRect().toJSON(),
				textRect: text.getBoundingClientRect().toJSON(),
				sceneRect: scene.getBoundingClientRect().toJSON(),
				stepsRect: steps.getBoundingClientRect().toJSON(),
			};
		});
		expect(desktop.childCount, `${width}px`).toBe(3);
		expect(desktop.colCount, `${width}px`).toBe(2);
		expect(desktop.textRect.right, `${width}px`).toBeLessThanOrEqual(
			desktop.sceneRect.left + 1,
		);
		expect(desktop.stepsRect.top, `${width}px`).toBeGreaterThanOrEqual(
			Math.max(desktop.textRect.bottom, desktop.sceneRect.bottom) - 1,
		);
		expect(desktop.stepsRect.width, `${width}px`).toBeCloseTo(
			desktop.openRect.width,
			0,
		);
	}

	for (const width of [390, 768]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/work/prize-draw/");
		const stacked = await page.evaluate(() => {
			const menu = document.querySelector(".s-menu__bar") as HTMLElement;
			const open = document.querySelector(".open__in") as HTMLElement;
			const text = document.querySelector(".open__text") as HTMLElement;
			const scene = document.querySelector("svg.scene") as SVGSVGElement;
			const steps = document.querySelector(".steps") as HTMLElement;
			return {
				menuBottom: menu.getBoundingClientRect().bottom,
				colCount: getComputedStyle(open).gridTemplateColumns.trim().split(/\s+/)
					.length,
				textRect: text.getBoundingClientRect().toJSON(),
				sceneRect: scene.getBoundingClientRect().toJSON(),
				stepsRect: steps.getBoundingClientRect().toJSON(),
			};
		});
		expect(stacked.colCount, `${width}px`).toBe(1);
		expect(stacked.textRect.top, `${width}px`).toBeGreaterThan(
			stacked.menuBottom,
		);
		expect(stacked.sceneRect.top, `${width}px`).toBeGreaterThanOrEqual(
			stacked.textRect.bottom - 1,
		);
		expect(stacked.stepsRect.top, `${width}px`).toBeGreaterThanOrEqual(
			stacked.sceneRect.bottom - 1,
		);
	}

	for (const { slug } of orderedProjects.filter(
		(p) => !withScene.has(p.slug),
	)) {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(`/work/${slug}/`);
		const sceneless = await page.evaluate(() => {
			const open = document.querySelector(".open__in") as HTMLElement;
			const ice = document.querySelector(".open .s-ice") as HTMLElement;
			return {
				childCount: open.children.length,
				sceneCount: open.querySelectorAll("svg.scene").length,
				iceBg: getComputedStyle(ice).backgroundImage,
			};
		});
		expect(sceneless.childCount, slug).toBe(2);
		expect(sceneless.sceneCount, slug).toBe(0);
		expect(sceneless.iceBg, slug).not.toBe("none");
	}
});

test("facts name the status and the stack (FR-03)", async ({ page }) => {
	const fact = (label: string) => page.locator(`dt:text-is("${label}") + dd`);
	await page.goto("/work/floe-modmail/");
	await expect(fact("Status")).toHaveText("In development");
	await expect(fact("Stack")).toContainText("TypeScript");
	await page.goto("/work/honeypot/");
	await expect(fact("Status")).toHaveText("In use");
});

test("the steps work with the arrow keys and are explained (NFR-02)", async ({
	page,
}) => {
	await page.goto("/work/leak-tracing/");
	const step = (name: string) => page.getByRole("radio", { name });
	await step("Upload").focus();
	await page.keyboard.press("ArrowRight");
	await expect(step("Button")).toBeChecked();
	await expect(step("Button")).toBeFocused();
	await expect(step("Button")).toHaveAccessibleDescription(
		"The bot posts a button in chat under the tester’s name. The screenshots stay hidden.",
	);
	await expect(page.locator("#step-2-text")).toBeVisible();
});

test("choosing a step moves nothing else on the page", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/work/prize-draw/");
	const top = () =>
		page
			.locator("details")
			.first()
			.evaluate((el) => el.getBoundingClientRect().top + scrollY);
	const before = await top();
	for (const step of await page.getByRole("radio").all()) {
		await step.check();
		expect(await top()).toBe(before);
	}
});

for (const slug of ["leak-tracing", "playtest-access", "prize-draw"]) {
	for (const width of [390, 1440]) {
		test(`${slug}: without :has() every step is explained at ${width}px`, async ({
			page,
		}) => {
			let replaced = 0;
			const rewrite = async (route: Route) => {
				const response = await route.fetch();
				const text = await response.text();
				const body = text.replaceAll("selector(:has(*))", "selector(:nope(*))");
				if (body !== text) replaced++;
				await route.fulfill({ response, body });
			};
			await page.route(`**/work/${slug}/`, rewrite);
			await page.route("**/_astro/*.css", rewrite);
			await page.setViewportSize({ width, height: 844 });
			await page.goto(`/work/${slug}/`);
			expect(replaced).toBeGreaterThan(0);
			await expect(page.locator("fieldset")).toBeHidden();
			await expect(page.locator("[data-play]")).toBeHidden();
			for (const text of await page.locator(".steps__text").all()) {
				await expect(text).toBeVisible();
				await expect(text.locator("b")).toBeVisible();
			}
			if (slug === "prize-draw") {
				await expect(page.locator('[data-k="1"]')).toHaveCSS("opacity", "1");
			}
		});
	}
}

test("only ordered steps are numbered, connected, and offer Live playback", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	for (const project of orderedProjects) {
		await page.setViewportSize({ width: 1440, height: 844 });
		await page.goto(`/work/${project.slug}/`);
		const play = page.locator("[data-play]");

		if (project.ordered) {
			await expect(play).toHaveCount(1);
			await expect(play).toBeHidden();
			await expect(play).toHaveText("Play the steps");
			await expect(page.locator("fieldset.s-sequence")).toHaveCount(1);
			await expect(page.locator("fieldset .folio")).toHaveCount(
				project.stepCount,
			);
			for (const width of [768, 1440]) {
				await page.setViewportSize({ width, height: 844 });
				const connector = await page
					.locator("fieldset label")
					.first()
					.evaluate((el) => getComputedStyle(el, "::after").content);
				expect(connector, `${project.slug} @ ${width}px`).not.toBe("none");
			}
		} else {
			await expect(play).toHaveCount(0);
			await expect(page.locator("fieldset.s-sequence")).toHaveCount(0);
			await expect(page.locator("fieldset .folio")).toHaveCount(0);
			for (const width of [768, 1440]) {
				await page.setViewportSize({ width, height: 844 });
				const labels = await page.locator("fieldset label").evaluateAll((all) =>
					all.map((el) => ({
						connector: getComputedStyle(el, "::after").content,
						top: Math.round(el.getBoundingClientRect().top),
					})),
				);
				expect(labels).toHaveLength(3);
				for (const label of labels) {
					expect(label.connector, `${width}px`).toBe("none");
				}
				expect(
					new Set(labels.map((label) => label.top)).size,
					`${width}px`,
				).toBe(1);
			}
			await page.setViewportSize({ width: 390, height: 844 });
			const stackedTops = await page
				.locator("fieldset label")
				.evaluateAll((all) =>
					all.map((el) => Math.round(el.getBoundingClientRect().top)),
				);
			expect(new Set(stackedTops).size).toBe(3);
		}
	}

	// Verify Live playback button visibility and target size on ordered vs unordered pages.
	const modeSwitch = page.getByRole("switch", { name: /^Live/ });
	for (const slug of ["prize-draw", "leak-tracing", "playtest-access"]) {
		await page.setViewportSize({ width: 1440, height: 844 });
		await page.goto(`/work/${slug}/`);
		if (!(await modeSwitch.isChecked())) {
			await modeSwitch.click();
			await expect(modeSwitch).toBeChecked();
		}
		if (slug === "playtest-access") {
			await expect(
				page.getByRole("button", { name: "Play the steps" }),
			).toHaveCount(0);
		} else {
			const play = page.getByRole("button", { name: "Play the steps" });
			await expect(play).toBeVisible();
			expect((await play.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(
				44,
			);
		}
	}
});

test("sections follow the editorial order, use rules and real definition lists, and cycle next links", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/work/leak-tracing/");
	for (const [index, project] of orderedProjects.entries()) {
		await expect(page).toHaveURL(new RegExp(`/work/${project.slug}/$`));
		const headings = await page
			.locator("main h2")
			.evaluateAll((all) =>
				all.map((el) => el.textContent?.replace(/\s+/g, " ").trim()),
			);
		const nextProject = orderedProjects[
			(index + 1) % orderedProjects.length
		] as ProjectSpec;
		expect(headings).toEqual([
			project.stepsTitle,
			"Try it",
			...(project.slug === "oo-moderation-center"
				? ["What the bot handles"]
				: []),
			"Facts",
			"Questions",
			`Next ${nextProject.title}`,
		]);

		const ruleStyle = await page.evaluate(() => {
			const rule = document.querySelector(".s-rule") as Element;
			const before = getComputedStyle(rule, "::before");
			const after = getComputedStyle(rule, "::after");
			return {
				beforeMask: before.maskImage,
				afterContent: after.content,
			};
		});
		expect(ruleStyle.beforeMask).not.toBe("none");
		expect(ruleStyle.afterContent).not.toBe("none");

		await expect(page.locator("dl.facts > div")).toHaveCount(
			await page.locator("dl.facts dt").count(),
		);
		expect(
			await page
				.locator("dl.facts")
				.evaluate((el) => getComputedStyle(el).columnCount),
		).toBe("2");

		await page.locator(".next a").click();
	}
	await expect(page).toHaveURL(/\/work\/leak-tracing\/$/);

	await page.setViewportSize({ width: 768, height: 844 });
	expect(
		await page
			.locator("dl.facts")
			.evaluate((el) => getComputedStyle(el).columnCount),
	).toBe("auto");
});

test("a picture follows the theme, and only that one is downloaded", async ({
	page,
}) => {
	const pictures: string[] = [];
	page.on("request", (request) => {
		if (request.url().includes("prize-draw")) pictures.push(request.url());
	});
	await page.emulateMedia({ colorScheme: "light" });
	await page.goto("/work/prize-draw/");
	const picture = page.getByRole("img", { name: /Six carts/ });
	await expect(picture).toHaveCount(1);
	await picture.scrollIntoViewIfNeeded();
	await expect
		.poll(() => picture.evaluate((el: HTMLImageElement) => el.naturalWidth))
		.toBeGreaterThan(0);
	expect(pictures.filter((url) => url.includes("dark"))).toEqual([]);

	await page.getByRole("switch", { name: "Dark theme" }).click();
	await expect(picture).toHaveCount(1);
	await expect(picture).toHaveAttribute("src", /dark/);
});

for (const project of orderedProjects) {
	test(`${project.slug}: themes, widths, targets, keyboard, reduced motion, metadata and script budget`, async ({
		page,
	}) => {
		const errors: string[] = [];
		const scripts: string[] = [];
		page.on("pageerror", (error) => errors.push(error.message));
		page.on("request", (request) => {
			if (request.resourceType() === "script") scripts.push(request.url());
		});

		await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
		await page.setViewportSize({ width: 1440, height: 844 });
		await page.goto(`/work/${project.slug}/`, { waitUntil: "networkidle" });

		// Metadata (NFR-05)
		await expect(page).toHaveTitle(`${project.title} · sn0-y`);
		const summary = String(await page.locator("h1 + p").textContent());
		const meta = (name: string) =>
			page
				.locator(`meta[name="${name}"], meta[property="${name}"]`)
				.getAttribute("content");
		expect(await meta("description")).toBe(summary);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			"href",
			`https://sn0-y.moe/work/${project.slug}/`,
		);
		expect(await meta("og:title")).toBe(`${project.title} · sn0-y`);
		expect(await meta("og:description")).toBe(summary);
		expect(await meta("og:url")).toBe(
			`https://sn0-y.moe/work/${project.slug}/`,
		);
		expect(await meta("og:image")).toMatch(/^https:\/\/sn0-y\.moe\//);
		expect(await meta("twitter:card")).toBe("summary_large_image");

		for (const img of await page.locator("main img").all()) {
			expect((await img.getAttribute("alt"))?.length).toBeGreaterThan(20);
		}

		// Frozen script budget (NFR-01)
		expect(scripts.filter((url) => !isFrozenScript(url))).toEqual([]);
		const scriptBodies = await Promise.all(
			scripts.map(async (url) => (await page.request.get(url)).text()),
		);
		const gzippedBytes = scriptBodies.reduce(
			(total, body) => total + gzipSync(body).length,
			0,
		);
		expect(gzippedBytes).toBeLessThanOrEqual(10_240);

		// Reduced motion keeps animations at zero (NFR-03)
		expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

		// Keyboard focus is visible on main controls
		const workLink = page.locator(".open__index a");
		await workLink.focus();
		expect(
			await workLink.evaluate((el) => getComputedStyle(el).outlineStyle),
		).not.toBe("none");
		await page.getByRole("radio").first().focus();
		expect(
			await page
				.locator("fieldset :focus-visible + span")
				.evaluate((el) => getComputedStyle(el).outlineStyle),
		).not.toBe("none");

		// Four themes × four widths: no overflow and >= 44px controls owned by the sheet
		const modeSwitch = page.getByRole("switch", { name: /^Live/ });
		const themeSwitch = page.getByRole("switch", { name: "Dark theme" });
		const checkSizes = async (theme: string) => {
			await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
			for (const width of [320, 390, 768, 1440]) {
				await page.setViewportSize({ width, height: 844 });
				const metrics = await page.evaluate(() => {
					const scroll = document.documentElement.scrollWidth;
					const client = document.documentElement.clientWidth;
					const small = [
						...document.querySelectorAll("main :is(label, summary, a, button)"),
					]
						.filter((el) => !el.closest("[data-demo]"))
						.filter((el) => el.getClientRects().length > 0)
						.map((el) => ({
							text: el.textContent?.trim().slice(0, 30) || el.tagName,
							height: el.getBoundingClientRect().height,
						}))
						.filter((c) => c.height < 44);
					return { scroll, client, small };
				});
				expect(
					metrics.scroll,
					`${project.slug} ${theme} ${width}px`,
				).toBeLessThanOrEqual(metrics.client);
				expect(metrics.small, `${project.slug} ${theme} ${width}px`).toEqual(
					[],
				);
			}
		};

		await checkSizes("frozen");
		await page.setViewportSize({ width: 1440, height: 844 });
		await themeSwitch.click();
		await checkSizes("frozen-dark");
		await page.setViewportSize({ width: 1440, height: 844 });
		await modeSwitch.click();
		await checkSizes("live-dark");
		await page.setViewportSize({ width: 1440, height: 844 });
		await themeSwitch.click();
		await checkSizes("live");
		expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

		expect(errors).toEqual([]);
	});
}

test("Prize draw scene shows all six steps without overflow and transitions only in Live (FR-17, NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({
		colorScheme: "light",
		reducedMotion: "no-preference",
	});
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/work/prize-draw/");

	const steps = await page.getByRole("radio").all();
	const expectedTickets = [3, 25, 40, 40, 8, 8];
	const expectedCarts = [0, 0, 0, 0, 0, 8];

	const frozenTransition = await page.evaluate(() => ({
		ticket: getComputedStyle(document.querySelector("svg.scene .t") as Element)
			.transitionDuration,
		layer: getComputedStyle(document.querySelector("svg.scene .k") as Element)
			.transitionDuration,
		cart: getComputedStyle(document.querySelector("svg.scene .cart") as Element)
			.transitionDuration,
	}));
	expect(frozenTransition).toEqual({ ticket: "0s", layer: "0s", cart: "0s" });

	for (const [chosen, step] of steps.entries()) {
		await step.check();
		const stepNum = chosen + 1;
		const state = await page.evaluate(() => {
			const layer = (k: number) =>
				Number(
					getComputedStyle(document.querySelector(`[data-k="${k}"]`) as Element)
						.opacity,
				);
			const visible = (selector: string) =>
				[...document.querySelectorAll(selector)].filter(
					(el) => Number(getComputedStyle(el).opacity) === 1,
				).length;
			return {
				k1: layer(1),
				k2: layer(2),
				k3: layer(3),
				k5: layer(5),
				k6: layer(6),
				tickets: visible("svg.scene .t"),
				carts: visible("svg.scene .cart"),
			};
		});
		expect(state.k1).toBe(stepNum === 1 ? 1 : 0);
		expect(state.k2).toBe(stepNum === 2 ? 1 : 0);
		expect(state.k3).toBe(stepNum === 3 ? 1 : 0);
		expect(state.k5).toBe(stepNum === 5 ? 1 : 0);
		expect(state.k6).toBe(stepNum === 6 ? 1 : 0);
		expect(state.tickets).toBe(expectedTickets[chosen]);
		expect(state.carts).toBe(expectedCarts[chosen]);
		for (const width of [320, 390, 768, 1440]) {
			await page.setViewportSize({ width, height: 844 });
			const overflow = await page.evaluate(
				() =>
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth,
			);
			expect(overflow, `step ${stepNum} @ ${width}px`).toBeLessThanOrEqual(0);
		}
	}

	await page.setViewportSize({ width: 1440, height: 900 });
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);

	const liveTransition = await page.evaluate(() => ({
		ticket: Number.parseFloat(
			getComputedStyle(document.querySelector("svg.scene .t") as Element)
				.transitionDuration,
		),
		layer: Number.parseFloat(
			getComputedStyle(document.querySelector("svg.scene .k") as Element)
				.transitionDuration,
		),
		cart: Number.parseFloat(
			getComputedStyle(document.querySelector("svg.scene .cart") as Element)
				.transitionDuration,
		),
	}));
	expect(liveTransition.ticket).toBeGreaterThan(0);
	expect(liveTransition.layer).toBeGreaterThan(0);
	expect(liveTransition.cart).toBeGreaterThan(0);

	await page.emulateMedia({ reducedMotion: "reduce" });
	const reducedTransition = await page.evaluate(() => ({
		ticket: getComputedStyle(document.querySelector("svg.scene .t") as Element)
			.transitionDuration,
		layer: getComputedStyle(document.querySelector("svg.scene .k") as Element)
			.transitionDuration,
		cart: getComputedStyle(document.querySelector("svg.scene .cart") as Element)
			.transitionDuration,
	}));
	expect(reducedTransition).toEqual({ ticket: "0s", layer: "0s", cart: "0s" });
});

test("Play the steps advances, restarts, stops on user actions or tab hide, and resets on leaving Live (FR-17)", async ({
	page,
}) => {
	await page.clock.install();
	await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/work/prize-draw/");

	const modeSwitch = page.getByRole("switch", { name: /^Live/ });
	const play = page.locator("[data-play]");
	const checkedIndex = () =>
		page
			.locator('input[name="step"]')
			.evaluateAll((all) =>
				all.findIndex((el) => (el as HTMLInputElement).checked),
			);

	await modeSwitch.click();
	await expect(modeSwitch).toBeChecked();
	await expect(play).toBeVisible();
	await expect(play).toHaveText("Play the steps");

	// Advances 1 -> 6 and stops automatically.
	await play.click();
	await expect(play).toHaveText("Stop");
	expect(await checkedIndex()).toBe(1);
	for (const expected of [2, 3, 4, 5]) {
		await page.clock.runFor(2200);
		expect(await checkedIndex()).toBe(expected);
	}
	await expect(play).toHaveText("Play the steps");

	// Restarts from step 1 when pressed at the end.
	await play.click();
	await expect(play).toHaveText("Stop");
	expect(await checkedIndex()).toBe(0);
	await page.clock.runFor(1400);
	expect(await checkedIndex()).toBe(1);

	// Second press stops playback.
	await play.click();
	await expect(play).toHaveText("Play the steps");
	await page.clock.runFor(3000);
	expect(await checkedIndex()).toBe(1);

	// Clicking another step stops playback.
	await play.click();
	expect(await checkedIndex()).toBe(2);
	await page.locator("fieldset label").nth(0).click();
	await expect(play).toHaveText("Play the steps");
	expect(await checkedIndex()).toBe(0);
	await page.clock.runFor(3000);
	expect(await checkedIndex()).toBe(0);

	// Re-clicking the currently selected step also stops playback.
	await play.click();
	expect(await checkedIndex()).toBe(1);
	await page.locator("fieldset label").nth(1).click();
	await expect(play).toHaveText("Play the steps");
	await page.clock.runFor(3000);
	expect(await checkedIndex()).toBe(1);

	// Keyboard arrow navigation stops playback.
	await play.click();
	expect(await checkedIndex()).toBe(2);
	await page.locator('input[name="step"]').nth(2).focus();
	await page.keyboard.press("ArrowRight");
	expect(await checkedIndex()).toBe(3);
	await expect(play).toHaveText("Play the steps");
	await page.clock.runFor(3000);
	expect(await checkedIndex()).toBe(3);

	// Hiding the tab stops playback (NFR-06).
	await play.click();
	expect(await checkedIndex()).toBe(4);
	await page.evaluate(() => {
		Object.defineProperty(document, "hidden", {
			value: true,
			configurable: true,
		});
		document.dispatchEvent(new Event("visibilitychange"));
	});
	await expect(play).toHaveText("Play the steps");
	await page.clock.runFor(3000);
	expect(await checkedIndex()).toBe(4);
	await page.evaluate(() => {
		Object.defineProperty(document, "hidden", {
			value: false,
			configurable: true,
		});
	});

	// Turning Live off hides playback and stops cleanly.
	await play.click();
	expect(await checkedIndex()).toBe(5);
	await play.click();
	expect(await checkedIndex()).toBe(0);
	await modeSwitch.click();
	await expect(modeSwitch).not.toBeChecked();
	await expect(play).toBeHidden();
	await page.clock.runFor(3000);
	expect(await checkedIndex()).toBe(0);
	await modeSwitch.click();
	await expect(play).toBeVisible();
	await expect(play).toHaveText("Play the steps");
	await page.clock.runFor(3000);
	expect(await checkedIndex()).toBe(0);
});

test("Play the steps stays hidden in saved Live until the Live module has loaded (FR-17, #86)", async ({
	page,
}) => {
	await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
	await page.addInitScript(() => {
		localStorage.setItem("mode", "live");
	});
	let release = () => {};
	const held = new Promise<void>((done) => {
		release = done;
	});
	let sawLiveChunk = false;
	await page.route("**/live.*.js", async (route) => {
		sawLiveChunk = true;
		await held;
		await route.continue();
	});

	try {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto("/work/prize-draw/");

		const steps = page.locator("[data-steps]");
		const play = page.locator("[data-play]");
		await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
		await expect.poll(() => sawLiveChunk).toBe(true);
		await expect(steps).not.toHaveAttribute("data-play-ready", "");
		await expect(play).toBeHidden();

		release();
		await expect(steps).toHaveAttribute("data-play-ready", "");
		await expect(play).toBeVisible();
		await play.click();
		await expect(play).toHaveText("Stop");
		await expect(page.getByRole("radio").nth(1)).toBeChecked();
	} finally {
		release();
	}
});

test("opening ice parts in Live on project pages and restores Frozen DOM on stop (FR-15, NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({
		colorScheme: "light",
		reducedMotion: "no-preference",
	});
	await page.addInitScript(() => {
		const counts = { ice: 0 };
		Object.assign(window, { iceCounts: counts });
		const { drawImage } = CanvasRenderingContext2D.prototype;
		CanvasRenderingContext2D.prototype.drawImage = function (
			this: CanvasRenderingContext2D,
			...args: unknown[]
		) {
			if (this.canvas.closest(".open .s-ice")) counts.ice++;
			Reflect.apply(drawImage, this, args);
		} as typeof drawImage;
	});
	const iceDraws = () =>
		page.evaluate(
			() => (window as unknown as { iceCounts: { ice: number } }).iceCounts.ice,
		);
	const frames = () =>
		page.evaluate(async () => {
			for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
		});
	const waitRest = async () => {
		let now = await iceDraws();
		await expect(async () => {
			const before = now;
			await frames();
			now = await iceDraws();
			expect(now).toBeGreaterThan(0);
			expect(now).toBe(before);
		}).toPass({ intervals: [50] });
		return now;
	};

	const modeSwitch = page.getByRole("switch", { name: /^Live/ });
	for (const slug of ["prize-draw", "leak-tracing"]) {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(`/work/${slug}/`);
		await expect(page.locator(".s-controls")).toBeVisible();
		const frozenHtml = await page.evaluate(() => document.body.outerHTML);

		await modeSwitch.click();
		await expect(modeSwitch).toBeChecked();
		await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
		const canvas = page.locator(".open .s-ice canvas");
		await expect(canvas).toHaveCount(1);
		await page.mouse.move(10, 850);
		const quiet = await waitRest();
		const before = await canvas.evaluate((el: HTMLCanvasElement) =>
			el.toDataURL(),
		);
		await page.mouse.move(1100, 320);
		const moved = await waitRest();
		expect(moved, slug).toBeGreaterThan(quiet);
		expect(
			await canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL()),
			slug,
		).not.toBe(before);

		// Reduced motion keeps the opening ice still.
		await page.emulateMedia({ reducedMotion: "reduce" });
		const calmRest = await waitRest();
		await page.mouse.move(900, 260, { steps: 5 });
		await frames();
		expect(await iceDraws(), slug).toBe(calmRest);
		await page.emulateMedia({ reducedMotion: "no-preference" });

		// Leaving Live removes everything Live added.
		await modeSwitch.click();
		await expect(modeSwitch).not.toBeChecked();
		await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
		await expect(
			page.locator(".s-turning, [data-turning], .s-seam"),
		).toHaveCount(0);
		expect(await page.evaluate(() => document.body.outerHTML), slug).toBe(
			frozenHtml,
		);
	}
});

test("sliding marker tracks only the step name, text blends and questions unfold in Live (FR-16, NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({
		colorScheme: "light",
		reducedMotion: "no-preference",
	});
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/work/prize-draw/");

	const marker = page.locator(".steps .s-marker");
	await expect(marker).toHaveCount(1);
	await expect(marker).toHaveAttribute("aria-hidden", "true");
	await expect(page.locator(".steps :checked + span")).toHaveCSS(
		"text-decoration-color",
		"rgba(0, 0, 0, 0)",
	);
	expect(
		await marker.evaluate((el) => getComputedStyle(el).transitionDuration),
	).toBe("0s");

	const checkAlignment = async (label: string) => {
		const align = await page.evaluate(() => {
			const line = document.querySelector(".steps .s-marker") as HTMLElement;
			const span = document.querySelector(
				".steps :checked + span",
			) as HTMLElement;
			const folio = span.closest("label")?.querySelector(".folio");
			const l = line.getBoundingClientRect();
			const s = span.getBoundingClientRect();
			const f = folio?.getBoundingClientRect();
			return {
				leftDiff: Math.abs(l.left - s.left),
				widthDiff: Math.abs(l.width - s.width),
				folioGap: f
					? s.top >= f.bottom - 1
						? l.top - f.bottom
						: l.left - f.right
					: null,
			};
		});
		expect(align.leftDiff, label).toBeLessThanOrEqual(2);
		expect(align.widthDiff, label).toBeLessThanOrEqual(2);
		if (align.folioGap !== null) {
			expect(align.folioGap, label).toBeGreaterThanOrEqual(-1);
		}
	};

	await checkAlignment("initial 1440px");
	await page.getByRole("radio", { name: "Shortlist" }).check();
	expect(
		Number.parseFloat(
			await marker.evaluate((el) => getComputedStyle(el).transitionDuration),
		),
	).toBeGreaterThan(0);
	await expect
		.poll(() =>
			page.evaluate(() => {
				const l = (
					document.querySelector(".steps .s-marker") as HTMLElement
				).getBoundingClientRect();
				const s = (
					document.querySelector(".steps :checked + span") as HTMLElement
				).getBoundingClientRect();
				return Math.abs(l.left - s.left);
			}),
		)
		.toBeLessThanOrEqual(2);
	await checkAlignment("step 3 1440px");

	for (const width of [390, 768, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await expect
			.poll(() =>
				page.evaluate(() => {
					const l = (
						document.querySelector(".steps .s-marker") as HTMLElement
					).getBoundingClientRect();
					const s = (
						document.querySelector(".steps :checked + span") as HTMLElement
					).getBoundingClientRect();
					return Math.abs(l.left - s.left);
				}),
			)
			.toBeLessThanOrEqual(2);
		await checkAlignment(`resize ${width}px`);
	}

	// Frozen has instant step text and fold transitions.
	expect(
		await page
			.locator(".steps__text")
			.first()
			.evaluate((el) => getComputedStyle(el).transitionProperty),
	).toBe("none");
	expect(
		await page
			.locator(".answers .s-fold")
			.first()
			.evaluate(
				(el) => getComputedStyle(el, "::details-content").transitionDuration,
			),
	).toBe("0s");

	// Live blends step text and unfolds questions smoothly.
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	expect(
		await page
			.locator(".steps__text")
			.first()
			.evaluate((el) => getComputedStyle(el).transitionProperty),
	).toContain("opacity");
	const supportsDetailsContent = await page.evaluate(() =>
		CSS.supports("selector(::details-content)"),
	);
	if (supportsDetailsContent) {
		expect(
			Number.parseFloat(
				await page
					.locator(".answers .s-fold")
					.first()
					.evaluate(
						(el) =>
							getComputedStyle(el, "::details-content").transitionDuration,
					),
			),
		).toBeGreaterThan(0);
	}

	// Reduced motion disables marker, text, and fold transitions even in Live.
	await page.emulateMedia({ reducedMotion: "reduce" });
	expect(
		await marker.evaluate((el) => getComputedStyle(el).transitionDuration),
	).toBe("0s");
	expect(
		await page
			.locator(".steps__text")
			.first()
			.evaluate((el) => getComputedStyle(el).transitionDuration),
	).toMatch(/^0s(, 0s)*$/);
	await page
		.locator(".answers details.s-fold")
		.nth(1)
		.locator("summary")
		.click();
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("longest project title and mobile keyboard focus stay clear (FR-03, NFR-02)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/work/playtest-access/");
	const menuBottom = await page
		.locator(".s-menu__bar")
		.first()
		.evaluate((el) => el.getBoundingClientRect().bottom);
	const titleTop = await page
		.locator("h1.open__title")
		.evaluate((el) => el.getBoundingClientRect().top);
	expect(titleTop).toBeGreaterThan(menuBottom);

	const checkFocus = async (locator: ReturnType<typeof page.locator>) => {
		await locator.focus();
		expect(
			await locator.evaluate((el) => getComputedStyle(el).outlineStyle),
		).not.toBe("none");
	};
	await checkFocus(page.locator(".open__index a"));
	await page.getByRole("radio").first().focus();
	expect(
		await page
			.locator("fieldset :focus-visible + span")
			.evaluate((el) => getComputedStyle(el).outlineStyle),
	).not.toBe("none");
	await checkFocus(page.locator(".answers details.s-fold summary").first());
	await checkFocus(page.locator(".next a"));

	for (const width of [320, 390, 768, 900, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		const overflow = await page.evaluate(
			() =>
				document.documentElement.scrollWidth -
				document.documentElement.clientWidth,
		);
		expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
	}
});

test("Prize draw first load stays under 200 KB and scrolling causes no long task (NFR-01, NFR-06)", async ({
	page,
	browser,
}) => {
	const cdp = await page.context().newCDPSession(page);
	let bytes = 0;
	await cdp.send("Network.enable");
	cdp.on("Network.loadingFinished", (event) => {
		bytes += event.encodedDataLength;
	});
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/work/prize-draw/", { waitUntil: "networkidle" });
	expect(bytes).toBeGreaterThan(10_000);
	expect(bytes).toBeLessThan(200_000);

	await page.getByRole("button", { name: "Live and theme" }).click();
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	await page.keyboard.press("Escape");

	await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
	const longest = async () => {
		await browser.startTracing(page, { categories: ["toplevel"] });
		await page.mouse.move(200, 360);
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
		return Math.max(...tasks);
	};
	const all = [await longest()];
	while (Math.min(...all) >= 50 && all.length < 3) all.push(await longest());
	expect(Math.min(...all)).toBeLessThan(50);
});

async function expectFloeStage(page: Page, chosen: number) {
	const labels = [
		["Member", "Bot"],
		["Member", "API"],
		["Member", "Bot", "Discord", "Staff reply"],
		["Dashboard", "Staff notes"],
	];
	const stages = page.locator("svg.scene .stage");
	await expect(stages).toHaveCount(labels.length);
	for (const [index, expected] of labels.entries()) {
		await expect(stages.nth(index)).toHaveCSS(
			"opacity",
			index === chosen ? "1" : "0",
		);
		if (index === chosen)
			await expect(stages.nth(index).locator("text")).toHaveText(expected);
	}
}

test("Floe Modmail plays the four stages and changes immediately with reduced motion", async ({
	page,
}) => {
	await page.goto("/work/floe-modmail/");
	const first = page.locator("svg.scene .write");
	await expect(first).toHaveCSS("transition-duration", "0s");
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html:not(.s-changing)")).toHaveAttribute(
		"data-theme",
		"live",
	);
	await expect(first).not.toHaveCSS("transition-duration", "0s");
	const played = await page.evaluateHandle(() => {
		const steps: string[] = [];
		document
			.querySelectorAll<HTMLInputElement>('input[name="step"]')
			.forEach((radio) => {
				radio.addEventListener("change", () => steps.push(radio.id));
			});
		return steps;
	});
	await page.locator("[data-play]").click();
	await expect(page.getByRole("radio").last()).toBeChecked();
	await expectFloeStage(page, 3);
	expect(await played.jsonValue()).toEqual(["step-2", "step-3", "step-4"]);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect(first).toHaveCSS("transition-duration", "0s");
	await page.getByRole("radio").first().check();
	await expectFloeStage(page, 0);
});

test("Floe Modmail first load stays under 200 KB", async ({ page }) => {
	const cdp = await page.context().newCDPSession(page);
	let bytes = 0;
	await cdp.send("Network.enable");
	cdp.on("Network.loadingFinished", (event) => {
		bytes += event.encodedDataLength;
	});
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/work/floe-modmail/", { waitUntil: "networkidle" });
	expect(bytes).toBeGreaterThan(10_000);
	expect(bytes).toBeLessThan(200_000);
});
