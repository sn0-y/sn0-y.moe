import { expect, type Page, test } from "@playwright/test";

const url = "/work/playtest-access/";
const versions = [
	"Member list",
	"First come, first served",
	"Matched in advance",
];

/** What each version shows, as its text in docs/content.md says. */
const expected = [
	// You are on the list, so you get the role. Someone who isn't stops there.
	{ layers: ["1"], people: 2, accounts: 0, keys: 0, mine: 1 },
	// Five accounts for six people, so none are left for the last one.
	{ layers: ["2"], people: 6, accounts: 5, keys: 0, mine: 2 },
	// A key for each person, and only yours has left its place.
	{ layers: ["3"], people: 5, accounts: 0, keys: 5, mine: 2 },
];

const sceneState = (page: Page) =>
	page.evaluate(() => {
		const shown = (selector: string) =>
			[...document.querySelectorAll(`svg.scene ${selector}`)].filter((el) => {
				for (let at: Element | null = el; at; at = at.parentElement) {
					if (getComputedStyle(at).opacity === "0") return false;
				}
				return true;
			});
		return {
			layers: shown(".k").map((el) => el.getAttribute("data-k")),
			people: shown(".person").length,
			accounts: shown(".account").length,
			keys: shown(".key").length,
			mine: shown(".t.mine").filter(
				(el) => el.matches(".person") || el.querySelector(".account, .key"),
			).length,
		};
	});

const gifts = (page: Page) =>
	page
		.locator("svg.scene .gift")
		.evaluateAll((all) =>
			all.map((el) => new DOMMatrix(getComputedStyle(el).transform).toJSON()),
		)
		.then((all) => all.map(({ e, f }) => [e, f]));

const goLive = async (page: Page) => {
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
};

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("each version has its own state in the scene (FR-17)", async ({
		page,
	}) => {
		await page.goto(url);
		expect(await sceneState(page)).toEqual(expected[0]);
		for (const [i, name] of versions.entries()) {
			await page.getByRole("radio", { name }).check();
			expect(await sceneState(page), name).toEqual(expected[i]);
		}
	});
});

test("only the visitor's key leaves its place (FR-17)", async ({ page }) => {
	await page.goto(url);
	await page.getByRole("radio", { name: "Matched in advance" }).check();
	const moved = (await gifts(page)).map(([x]) => x !== 76);
	expect(moved).toEqual([false, false, false, true, false]);
});

test("the scene stays inside its drawing at every width (FR-17)", async ({
	page,
}) => {
	for (const width of [320, 390, 768, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto(url);
		for (const name of versions) {
			await page.getByRole("radio", { name }).check();
			const outside = await page.evaluate(() => {
				const box = document
					.querySelector("svg.scene")
					?.getBoundingClientRect() as DOMRect;
				const parts = [
					...document.querySelectorAll("svg.scene .k, svg.scene .t"),
				].filter((el) => getComputedStyle(el).opacity !== "0");
				return {
					page:
						document.documentElement.scrollWidth -
						document.documentElement.clientWidth,
					parts: parts.filter((el) => {
						const r = el.getBoundingClientRect();
						return (
							r.left < box.left - 1 ||
							r.right > box.right + 1 ||
							r.top < box.top - 1 ||
							r.bottom > box.bottom + 1
						);
					}).length,
				};
			});
			expect(outside, `${name} @ ${width}px`).toEqual({ page: 0, parts: 0 });
		}
	}
});

test("Live moves from one version to the next, and rests within 5 seconds (FR-17, NFR-02)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto(url);
	const second = page.getByRole("radio", { name: "First come, first served" });
	const third = page.getByRole("radio", { name: "Matched in advance" });
	const running = () =>
		page
			.locator("svg.scene")
			.evaluate((el) => el.getAnimations({ subtree: true }).length);

	await second.check();
	expect(await running(), "Frozen changes at once").toBe(0);

	await goLive(page);
	for (const [i, radio] of [third, second].entries()) {
		// Read in the same task as the change, before anything can finish.
		const { moving, longest } = await radio.evaluate((el) => {
			(el as HTMLInputElement).click();
			const all =
				document.querySelector("svg.scene")?.getAnimations({ subtree: true }) ??
				[];
			return {
				moving: all.length,
				longest: Math.max(
					...all.map((a) => Number(a.effect?.getComputedTiming().endTime ?? 0)),
				),
			};
		});
		expect(moving).toBeGreaterThan(0);
		expect(longest).toBeLessThan(5000);
		await expect.poll(running).toBe(0);
		expect(await sceneState(page)).toEqual(expected[2 - i]);
	}
	await expect(page.locator("[data-play]")).toHaveCount(0);
});

test("with reduced motion the scene changes at once in Live (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto(url);
	await goLive(page);
	for (const [i, name] of versions.entries()) {
		await page.getByRole("radio", { name }).check();
		expect(await sceneState(page), name).toEqual(expected[i]);
		expect(
			await page
				.locator("svg.scene")
				.evaluate((el) => el.getAnimations({ subtree: true }).length),
		).toBe(0);
	}
});

test("the first load stays under 200 KB (NFR-01)", async ({ page }) => {
	const cdp = await page.context().newCDPSession(page);
	let bytes = 0;
	await cdp.send("Network.enable");
	cdp.on("Network.loadingFinished", (event) => {
		bytes += event.encodedDataLength;
	});
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(url, { waitUntil: "networkidle" });
	console.log(`first load: ${bytes} bytes`);
	expect(bytes).toBeGreaterThan(10_000);
	expect(bytes).toBeLessThan(200_000);
});
