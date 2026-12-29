import { expect, type Page, test } from "@playwright/test";
import { isFrozenScript } from "./frozen";

// The order of the project pages, with the last one linking to the first.
const PROJECTS = [
	["leak-tracing", "Leak tracing"],
	["playtest-access", "Playtest access"],
	["honeypot", "Honeypot"],
	["floe-modmail", "Floe Modmail"],
	["prize-draw", "Prize draw"],
	["map-assistant", "Map Assistant"],
	["oo-moderation-center", "OO Moderation Center"],
] as const;

type Arrival = {
	path: string;
	blended: boolean;
	/** Names with both an old and a new picture: what was carried from one page to the other. */
	carried: string[];
	themes: string[];
	grounds: string[];
};

/** Records how each page arrives, from inside it. The site itself needs no script for any of this. */
async function record(page: Page): Promise<Arrival[]> {
	const arrivals: Arrival[] = [];
	await page.exposeFunction("arrived", (arrival: Arrival) => {
		arrivals.push(arrival);
	});
	await page.addInitScript(() => {
		addEventListener("pagereveal", async (event) => {
			const { viewTransition: transition } = event as Event & {
				viewTransition: ViewTransition | null;
			};
			const themes = new Set<string>();
			const grounds = new Set<string>();
			const look = () => {
				const root = document.documentElement;
				themes.add(root.dataset.theme ?? "");
				grounds.add(getComputedStyle(root).backgroundColor);
			};
			look();
			let blended = false;
			const carried: string[] = [];
			if (transition) {
				try {
					await transition.ready;
					blended = true;
				} catch {
					// Skipped: the page changed at once.
				}
				const seen = document
					.getAnimations()
					.map(({ effect }) => (effect as KeyframeEffect).pseudoElement ?? "");
				for (const pseudo of seen) {
					const name = /^::view-transition-old\((.+)\)$/.exec(pseudo)?.[1];
					if (name && seen.includes(`::view-transition-new(${name})`)) {
						carried.push(name);
					}
				}
				let done = false;
				void transition.finished.then(() => {
					done = true;
				});
				while (!done) {
					look();
					await new Promise(requestAnimationFrame);
				}
			}
			look();
			(window as unknown as { arrived: (arrival: Arrival) => void }).arrived({
				path: location.pathname,
				blended,
				carried: [...new Set(carried)].filter((name) => name !== "root"),
				themes: [...themes],
				grounds: [...grounds],
			});
		});
	});
	return arrivals;
}

async function arrive(
	arrivals: Arrival[],
	go: () => Promise<unknown>,
): Promise<Arrival> {
	const before = arrivals.length;
	await go();
	await expect.poll(() => arrivals.length).toBeGreaterThan(before);
	return arrivals[before] as Arrival;
}

const choose = (page: Page, title: string) =>
	page.getByRole("radio", { name: title }).check();
const more = (page: Page, title: string) =>
	page.getByRole("link", { name: `More about ${title}` });
const heading = (page: Page, title: string) =>
	page.getByRole("heading", { level: 1, name: title, exact: true });

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

/** Opens a page in the given mode. Every later arrival has to blend and keep that mode's colours. */
async function start(page: Page, live: boolean, path: string) {
	if (live) {
		await page.addInitScript(() => localStorage.setItem("mode", "live"));
	}
	const arrivals = await record(page);
	const first = await arrive(arrivals, () => page.goto(path));
	const expectArrival = (arrival: Arrival, to: string, carried: string[]) =>
		expect(arrival).toEqual({
			path: to,
			blended: true,
			carried,
			themes: [live ? "live" : "frozen"],
			grounds: first.grounds,
		});
	return { arrivals, expectArrival };
}

for (const live of [false, true]) {
	const mode = live ? "a saved Live" : "Frozen";

	test(`opening a project and going back blend the pages and carry the title in ${mode} (FR-16)`, async ({
		page,
	}) => {
		const { arrivals, expectArrival } = await start(page, live, "/");

		// Home to a project that isn't the first, back and forward.
		await choose(page, "Honeypot");
		expectArrival(
			await arrive(arrivals, () => more(page, "Honeypot").click()),
			"/work/honeypot/",
			["title-honeypot"],
		);
		await expect(heading(page, "Honeypot")).toBeVisible();
		// This browser has no back/forward cache, so it loads the home page again and may choose the project only
		// after the blend has begun. Then no title is carried, but never a wrong one.
		const back = await arrive(arrivals, () => page.goBack());
		expectArrival(back, "/", back.carried.length ? ["title-honeypot"] : []);
		await expect(page.getByRole("radio", { name: "Honeypot" })).toBeChecked();
		expectArrival(
			await arrive(arrivals, () => page.goForward()),
			"/work/honeypot/",
			["title-honeypot"],
		);

		// Between two projects, back carries the title every time.
		expectArrival(
			await arrive(arrivals, () =>
				page.getByRole("link", { name: "Next: Floe Modmail" }).click(),
			),
			"/work/floe-modmail/",
			["title-floe-modmail"],
		);
		expectArrival(
			await arrive(arrivals, () => page.goBack()),
			"/work/honeypot/",
			["title-floe-modmail"],
		);
	});

	test(`every Next link blends the pages and carries the title in ${mode} (FR-16)`, async ({
		page,
	}) => {
		const { arrivals, expectArrival } = await start(
			page,
			live,
			"/work/leak-tracing/",
		);

		// Through the last project and round to the first.
		for (const [slug, title] of [...PROJECTS.slice(1), PROJECTS[0]]) {
			expectArrival(
				await arrive(arrivals, () =>
					page.getByRole("link", { name: `Next: ${title}` }).click(),
				),
				`/work/${slug}/`,
				[`title-${slug}`],
			);
			await expect(heading(page, title)).toBeInViewport();
		}
	});
}

for (const width of [390, 768, 1440]) {
	test(`the Work link lands below the menu at ${width}px (FR-16)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		const arrivals = await record(page);
		await arrive(arrivals, () => page.goto("/work/leak-tracing/"));
		const home = await arrive(arrivals, () =>
			page.locator(".open__index").getByRole("link", { name: "Work" }).click(),
		);
		expect(home.blended).toBe(true);
		await expect(page).toHaveURL(/\/#work$/);
		const work = page.locator("#work > h2");
		await expect(work).toBeInViewport();
		const [top, menu] = await page.evaluate(() => [
			document.querySelector("#work > h2")?.getBoundingClientRect().top ?? 0,
			Math.max(
				...[...document.querySelectorAll(".s-menu__bar")].map(
					(bar) => bar.getBoundingClientRect().bottom,
				),
			),
		]);
		expect(top).toBeGreaterThan(menu as number);
	});
}

test("with reduced motion the page changes at once (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	const arrivals = await record(page);
	await arrive(arrivals, () => page.goto("/"));
	const project = await arrive(arrivals, () =>
		more(page, "Leak tracing").click(),
	);
	expect(project).toMatchObject({
		path: "/work/leak-tracing/",
		blended: false,
	});
	await expect(heading(page, "Leak tracing")).toHaveCSS(
		"view-transition-name",
		"none",
	);
});

test("links with a # and opening in a new tab work as before (FR-16)", async ({
	page,
	context,
}) => {
	const arrivals = await record(page);
	await arrive(arrivals, () => page.goto("/"));
	await page
		.getByRole("navigation")
		.getByRole("link", { name: "Work" })
		.click();
	await expect(page).toHaveURL(/#work$/);
	await expect(page.locator("#work > h2")).toBeInViewport();
	expect(arrivals).toHaveLength(1);

	const [tab] = await Promise.all([
		context.waitForEvent("page"),
		more(page, "Leak tracing").click({ modifiers: ["ControlOrMeta"] }),
	]);
	await expect(heading(tab, "Leak tracing")).toBeVisible();
	await expect(page).toHaveURL(/\/#work$/);
});

test("a change of mode leaves the titles out, and they come back after it (FR-06)", async ({
	page,
}) => {
	await page.goto("/work/leak-tracing/");
	const title = heading(page, "Leak tracing");
	const name = () =>
		title.evaluate((el) =>
			getComputedStyle(el).getPropertyValue("view-transition-name"),
		);
	expect(await name()).toBe("title-leak-tracing");
	await page.evaluate(() => {
		const start = document.startViewTransition.bind(document);
		document.startViewTransition = (update) => {
			(window as unknown as { during: string }).during = getComputedStyle(
				document.querySelector(".open__title") as Element,
			).getPropertyValue("view-transition-name");
			return start(update);
		};
	});
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(
		page.locator("html:not(.s-changing)[data-theme=live]"),
	).toHaveCount(1);
	expect(
		await page.evaluate(() => (window as unknown as { during: string }).during),
	).toBe("none");
	await expect.poll(name).toBe("title-leak-tracing");
});

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("a project opens and its page loads no script of its own (NFR-01)", async ({
		page,
	}) => {
		const scripts: string[] = [];
		page.on("request", (request) => {
			if (request.resourceType() === "script") scripts.push(request.url());
		});
		await page.goto("/");
		await more(page, "Leak tracing").click();
		await expect(heading(page, "Leak tracing")).toBeVisible();
		expect(scripts.filter((url) => !isFrozenScript(url))).toEqual([]);
	});
});
