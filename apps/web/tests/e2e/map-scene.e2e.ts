import { expect, type Page, test } from "@playwright/test";

const url = "/work/map-assistant/";
const names = ["Map", "Draw", "Place"];

/** What each step shows, as its text in docs/content.md says. */
const expected = [
	// Three maps to choose from, and the chosen one on the canvas with nothing over it.
	{ layers: ["1"], maps: 3, chosen: 1, canvas: 1, lines: 0, characters: 0 },
	// A line over the map for each of three characters.
	{ layers: [], maps: 0, chosen: 0, canvas: 1, lines: 3, characters: 0 },
	// The characters are pictures over the same map.
	{ layers: ["3"], maps: 0, chosen: 0, canvas: 1, lines: 3, characters: 3 },
];

const sceneState = (page: Page) =>
	page.evaluate(() => {
		const visible = (el: Element) => {
			for (let at: Element | null = el; at; at = at.parentElement) {
				if (getComputedStyle(at).opacity !== "1") return false;
			}
			return true;
		};
		const shown = (selector: string) =>
			[...document.querySelectorAll(`svg.scene ${selector}`)].filter(visible);
		return {
			layers: shown(".k").map((el) => el.getAttribute("data-k")),
			maps: shown(".choice").length,
			chosen: shown(".chosen").length,
			canvas: shown(".board > use").length,
			lines: shown(".line").filter((line) => [...line.children].every(visible))
				.length,
			characters: shown(".character").length,
		};
	});

const step = (page: Page, name: string) =>
	page.getByRole("radio", { name, exact: true });

const running = (page: Page) =>
	page
		.locator("svg.scene")
		.evaluate((el) => el.getAnimations({ subtree: true }).length);

const goLive = async (page: Page) => {
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live");
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
};

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("each step has its own state in the scene (FR-17)", async ({ page }) => {
		await page.goto(url);
		expect(await sceneState(page)).toEqual(expected[0]);
		for (const [i, name] of names.entries()) {
			await step(page, name).check();
			expect(await sceneState(page), name).toEqual(expected[i]);
		}
	});
});

test("the map is under the lines, and each character is over the map at the start of a line (FR-17)", async ({
	page,
}) => {
	await page.goto(url);
	await step(page, "Place").check();
	const { inOrder, offStart } = await page.evaluate(() => {
		const all = (selector: string) => [
			...document.querySelectorAll<SVGGraphicsElement>(`svg.scene ${selector}`),
		];
		const middle = (el: Element) => {
			const { left, top, width, height } = el.getBoundingClientRect();
			return [left + width / 2, top + height / 2] as const;
		};
		const [map] = all(".board > use");
		const lines = all(".line");
		const characters = all(".character");
		const after = (a?: Element, b?: Element) =>
			Boolean(
				a &&
					b &&
					a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING,
			);
		return {
			inOrder:
				lines.every((line) => after(map, line)) &&
				characters.every((one) => after(lines.at(-1), one)),
			offStart: characters.map((one, i) => {
				const origin = (one as SVGGElement).getScreenCTM() as DOMMatrix;
				const start = middle(lines[i]?.querySelector(".corner") as Element);
				return Math.hypot(origin.e - start[0], origin.f - start[1]);
			}),
		};
	});
	expect(inOrder).toBe(true);
	expect(offStart).toHaveLength(3);
	for (const distance of offStart) expect(distance).toBeLessThan(1);
});

test("the scene stays inside its drawing at every width (FR-17)", async ({
	page,
}) => {
	for (const width of [320, 390, 768, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto(url);
		for (const name of names) {
			await step(page, name).check();
			const outside = await page.evaluate(() => {
				const box = document
					.querySelector("svg.scene")
					?.getBoundingClientRect() as DOMRect;
				const parts = [
					...document.querySelectorAll(
						"svg.scene .k, svg.scene .board, svg.scene .character",
					),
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

test("Live moves from one step to the next, and rests within 5 seconds (FR-17, NFR-02)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto(url);
	await step(page, "Draw").check();
	expect(await running(page), "Frozen changes at once").toBe(0);
	await step(page, "Map").check();

	await goLive(page);
	for (const index of [1, 2, 0]) {
		// Read in the same task as the change, before anything can finish.
		const { moving, longest } = await step(
			page,
			names[index] as string,
		).evaluate((el) => {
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
		// "Play the steps" stays 2.2 seconds on each, so a step has to finish before that.
		expect(longest).toBeLessThan(2200);
		await expect.poll(() => running(page)).toBe(0);
		expect(await sceneState(page)).toEqual(expected[index]);
	}
});

test("Play the steps ends on the finished plan (FR-17)", async ({ page }) => {
	await page.goto(url);
	await goLive(page);
	await page.locator("[data-play]").click();
	await expect(step(page, "Draw")).toBeChecked();
	await expect(step(page, "Place")).toBeChecked();
	await expect.poll(() => sceneState(page)).toEqual(expected[2]);
	await expect(page.locator("[data-play]")).toHaveText("Play the steps");
});

test("with reduced motion the scene changes at once in Live (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto(url);
	await goLive(page);
	for (const [i, name] of names.entries()) {
		await step(page, name).check();
		expect(await sceneState(page), name).toEqual(expected[i]);
		expect(await running(page)).toBe(0);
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
