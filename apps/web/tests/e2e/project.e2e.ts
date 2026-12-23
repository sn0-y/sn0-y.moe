import { gzipSync } from "node:zlib";
import { expect, type Route, test } from "@playwright/test";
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
];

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
				const labels = page.locator("fieldset .folio");
				await expect(labels).toHaveCount(project.stepCount);
				for (let i = 0; i < project.stepCount; i++) {
					await expect(labels.nth(i)).toHaveText(folio(i + 1));
					await expect(labels.nth(i)).toHaveAttribute("aria-hidden", "true");
				}
			} else {
				await expect(page.locator("fieldset .folio")).toHaveCount(0);
			}

			for (const [chosen, step] of steps.entries()) {
				await step.check();
				for (let i = 0; i < steps.length; i++) {
					await expect(texts.nth(i)).toBeVisible({ visible: i === chosen });
					await expect(texts.nth(i).locator("b")).toBeHidden();
				}
				// The mark is an underline on the label text, separate from any folio number.
				await expect(page.locator(":checked + span")).toHaveCSS(
					"text-decoration-line",
					"underline",
				);
			}

			const questions = page.locator("details.s-fold");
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

test("opening reserves the second column from 900px and stacks below it", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/work/prize-draw/");
	const desktop = await page.evaluate(() => {
		const open = document.querySelector(".open__in") as HTMLElement;
		const text = document.querySelector(".open__text") as HTMLElement;
		const steps = document.querySelector(".steps") as HTMLElement;
		const cols = getComputedStyle(open).gridTemplateColumns.trim().split(/\s+/);
		return {
			childCount: open.children.length,
			colCount: cols.length,
			openRect: open.getBoundingClientRect().toJSON(),
			textRect: text.getBoundingClientRect().toJSON(),
			stepsRect: steps.getBoundingClientRect().toJSON(),
		};
	});
	expect(desktop.childCount).toBe(2);
	expect(desktop.colCount).toBe(2);
	expect(desktop.textRect.right).toBeLessThanOrEqual(
		desktop.openRect.left + desktop.openRect.width / 2,
	);
	expect(desktop.stepsRect.top).toBeGreaterThanOrEqual(
		desktop.textRect.bottom - 1,
	);
	expect(desktop.stepsRect.width).toBeCloseTo(desktop.openRect.width, 0);

	for (const width of [390, 768]) {
		await page.setViewportSize({ width, height: 844 });
		const stacked = await page.evaluate(() => {
			const menu = document.querySelector(".s-menu__bar") as HTMLElement;
			const open = document.querySelector(".open__in") as HTMLElement;
			const text = document.querySelector(".open__text") as HTMLElement;
			const steps = document.querySelector(".steps") as HTMLElement;
			return {
				menuBottom: menu.getBoundingClientRect().bottom,
				colCount: getComputedStyle(open).gridTemplateColumns.trim().split(/\s+/)
					.length,
				textRect: text.getBoundingClientRect().toJSON(),
				stepsRect: steps.getBoundingClientRect().toJSON(),
			};
		});
		expect(stacked.colCount, `${width}px`).toBe(1);
		expect(stacked.textRect.top, `${width}px`).toBeGreaterThan(
			stacked.menuBottom,
		);
		expect(stacked.stepsRect.top, `${width}px`).toBeGreaterThanOrEqual(
			stacked.textRect.bottom - 1,
		);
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
		/The chat gets a message with a button/,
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

for (const slug of ["leak-tracing", "playtest-access"]) {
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
			for (const text of await page.locator(".steps__text").all()) {
				await expect(text).toBeVisible();
				await expect(text.locator("b")).toBeVisible();
			}
		});
	}
}

test("only ordered steps are numbered and connected, and no playback button renders", async ({
	page,
}) => {
	for (const project of orderedProjects) {
		await page.setViewportSize({ width: 1440, height: 844 });
		await page.goto(`/work/${project.slug}/`);
		await expect(
			page.getByRole("button", { name: "Play the steps" }),
		).toHaveCount(0);

		if (project.ordered) {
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
