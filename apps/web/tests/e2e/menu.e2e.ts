import { expect, type Page, test } from "@playwright/test";

const link = (page: Page, name: string) =>
	page.getByRole("navigation").getByRole("link", { name, exact: true });
const line = (page: Page) => page.locator(".s-menu__bar > .s-marker");

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

async function open(page: Page, live: boolean, path: string) {
	if (live) {
		await page.addInitScript(() => localStorage.setItem("mode", "live"));
	}
	await page.goto(path);
	await expect(page.locator("html")).toHaveAttribute(
		"data-theme",
		live ? "live" : "frozen",
	);
}

/** The line rests under this link, and only this link says it is current. */
async function expectCurrent(page: Page, name: string) {
	await expect(link(page, name)).toHaveAttribute("aria-current", "location");
	await expect(page.locator(".s-menu [aria-current]")).toHaveCount(1);
	await expect
		.poll(() =>
			page.evaluate(() => {
				const box = (selector: string) =>
					document.querySelector(selector)?.getBoundingClientRect() ??
					new DOMRect();
				const mark = box(".s-menu__bar > .s-marker");
				const current = box(".s-menu [aria-current]");
				return (
					mark.width > 20 &&
					mark.width < current.width &&
					mark.bottom < current.bottom &&
					Math.abs(mark.left + mark.right - (current.left + current.right)) < 1
				);
			}),
		)
		.toBe(true);
}

async function expectNone(page: Page) {
	await expect(page.locator(".s-menu [aria-current]")).toHaveCount(0);
	await expect
		.poll(async () => (await line(page).boundingBox())?.width)
		.toBe(0);
}

/** Every slide of the line from now on: how long it takes. */
async function recordSlides(page: Page) {
	await page.evaluate(() => {
		const slides: number[] = [];
		Object.assign(window, { slides });
		document
			.querySelector(".s-menu__bar > .s-marker")
			?.addEventListener("transitionrun", (event) => {
				const [slide] = (event.target as Element).getAnimations();
				slides.push(Number(slide?.effect?.getTiming().duration));
			});
	});
	return () =>
		page.evaluate(() => (window as unknown as { slides: number[] }).slides);
}

for (const live of [false, true]) {
	const mode = live ? "Live" : "Frozen";

	test(`the line slides to each menu link that is followed, in ${mode} (FR-16)`, async ({
		page,
	}) => {
		await open(page, live, "/");
		await expectNone(page);
		const slides = await recordSlides(page);

		await link(page, "Work").click();
		await expectCurrent(page, "Work");
		await link(page, "Contact").focus();
		await page.keyboard.press("Enter");
		await expectCurrent(page, "Contact");
		expect(await slides()).toEqual([320, 320]);
		await expect(page).toHaveURL(/\/#contact$/);

		await page.getByRole("link", { name: "sn0-y, top of the page" }).click();
		await expectNone(page);
	});

	test(`quick choices end on the last one, in ${mode} (FR-16)`, async ({
		page,
	}) => {
		await open(page, live, "/");
		const running = await page.evaluate(async () => {
			const counts: number[] = [];
			const marker = document.querySelector(".s-menu__bar > .s-marker");
			for (const name of ["work", "contact", "experience", "contact", "work"]) {
				document
					.querySelector<HTMLElement>(`.s-menu nav a[href$="#${name}"]`)
					?.click();
				await new Promise((done) => setTimeout(done, 50));
				counts.push(marker?.getAnimations().length ?? 0);
			}
			return counts;
		});
		expect(Math.max(...running)).toBe(1);
		await expectCurrent(page, "Work");
	});
}

test("the line is right after a direct link, Back, Forward and a resize (FR-16)", async ({
	page,
}) => {
	await page.goto("/#experience");
	await expectCurrent(page, "Experience");
	await link(page, "Contact").click();
	await expectCurrent(page, "Contact");
	await page.goBack();
	await expectCurrent(page, "Experience");
	await page.goForward();
	await expectCurrent(page, "Contact");

	const slides = await recordSlides(page);
	for (const width of [390, 320, 768, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await expectCurrent(page, "Contact");
	}
	expect(await slides()).toEqual([]);

	// A link to one project leads into Work. The servers have no menu link.
	await page.goto("/#p-honeypot");
	await expectCurrent(page, "Work");
	for (const hash of ["servers", "p-no-such-project", "nowhere"]) {
		await page.goto(`/#${hash}`);
		await expectNone(page);
	}
});

test("a project page marks Work, and so does going back to it (FR-16)", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("link", { name: "More about Leak tracing" }).click();
	await expect(page).toHaveURL(/\/work\/leak-tracing\/$/);
	await expectCurrent(page, "Work");
	await link(page, "Contact").click();
	await expect(page).toHaveURL(/\/#contact$/);
	await expectCurrent(page, "Contact");
	await page.goBack();
	await expect(page).toHaveURL(/\/work\/leak-tracing\/$/);
	await expectCurrent(page, "Work");
});

test("a chosen project and an open role stay as they were (FR-16)", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("radio", { name: "Honeypot" }).check();
	const role = page.locator("#experience details").first();
	await role.locator("summary").click();
	const before = await page.evaluate(() => history.length);
	for (const name of ["Contact", "Work"]) {
		await link(page, name).click();
		await expectCurrent(page, name);
	}
	expect(await page.evaluate(() => history.length)).toBe(before + 2);
	await expect(page.getByRole("radio", { name: "Honeypot" })).toBeChecked();
	await expect(role).toHaveAttribute("open", "");
});

/** Every time a section's rule draws in, from now on, and in which mode. */
async function recordRules(page: Page) {
	await page.evaluate(() => {
		const rules: string[] = [];
		Object.assign(window, { rules });
		const look = () => {
			for (const animation of document.getAnimations()) {
				const { target, pseudoElement } = animation.effect as KeyframeEffect;
				if (
					pseudoElement === "::after" &&
					target?.matches(".part > .s-rule") &&
					animation.playState === "running"
				) {
					const { duration } = animation.effect?.getTiming() ?? {};
					const seen = `${target.parentElement?.id} ${duration}`;
					if (rules.at(-1) !== seen) rules.push(seen);
				}
			}
			requestAnimationFrame(look);
		};
		look();
	});
	return () =>
		page.evaluate(() => (window as unknown as { rules: string[] }).rules);
}

test("the rule draws in only in Live, and a change of mode or theme doesn't repeat it (FR-16)", async ({
	page,
}) => {
	await page.goto("/");
	const rules = await recordRules(page);
	await link(page, "Experience").click();
	await expectCurrent(page, "Experience");
	expect(await rules()).toEqual([]);

	const settled = (theme: string) =>
		expect(
			page.locator(`html:not(.s-changing)[data-theme=${theme}]`),
		).toHaveCount(1);
	await page.getByRole("switch", { name: /^Live/ }).click();
	await settled("live");
	await page.getByRole("switch", { name: "Dark theme" }).click();
	await settled("live-dark");
	expect(await rules()).toEqual([]);

	await link(page, "Contact").click();
	await expect.poll(rules).toEqual(["contact 320"]);
});

test("pages blend in 0.18 seconds and carry the title in 0.32 (FR-16)", async ({
	page,
}) => {
	await page.addInitScript(() => {
		addEventListener("pagereveal", async (event) => {
			const { viewTransition } = event as Event & {
				viewTransition: ViewTransition | null;
			};
			if (!viewTransition) return;
			await viewTransition.ready;
			const times: Record<string, unknown> = {};
			for (const { effect } of document.getAnimations()) {
				const { pseudoElement } = effect as KeyframeEffect;
				if (pseudoElement?.startsWith("::view-transition")) {
					times[pseudoElement] = effect?.getTiming().duration;
				}
			}
			Object.assign(window, { times });
		});
	});
	await page.goto("/");
	await page.getByRole("link", { name: "More about Leak tracing" }).click();
	await expect(page).toHaveURL(/\/work\/leak-tracing\/$/);
	await expect
		.poll(() =>
			page.evaluate(() => (window as unknown as { times: unknown }).times),
		)
		.toMatchObject({
			"::view-transition-old(root)": 180,
			"::view-transition-new(root)": 180,
			"::view-transition-group(title-leak-tracing)": 320,
			"::view-transition-old(title-leak-tracing)": 320,
			"::view-transition-new(title-leak-tracing)": 320,
		});
});

test("with reduced motion the line and the rule change at once (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page, true, "/");
	const slides = await recordSlides(page);
	const rules = await recordRules(page);
	for (const name of ["Work", "Contact"]) {
		await link(page, name).click();
		await expectCurrent(page, name);
	}
	expect(await slides()).toEqual([]);
	expect(await rules()).toEqual([]);
});

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("the menu links work and there is no line", async ({ page }) => {
		await page.goto("/work/leak-tracing/");
		await expect(line(page)).toHaveCount(0);
		await link(page, "Experience").click();
		await expect(page).toHaveURL(/\/#experience$/);
		await expect(page.locator("#experience > h2")).toBeInViewport();
		await link(page, "Contact").click();
		await expect(page).toHaveURL(/\/#contact$/);
		await expect(line(page)).toHaveCount(0);
	});
});
