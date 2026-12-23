import { expect, type Page, test } from "@playwright/test";

/** What each step shows, from its text in docs/content.md. */
const steps = [
	{ name: "Upload", shows: ["picture", "stored", "media-id", "bot"] },
	{ name: "Button", shows: ["media-id", "bot"] },
	{ name: "Open", shows: ["media-id", "bot", "viewer"] },
	{
		name: "Mark",
		shows: ["picture", "media-id", "viewer", "viewer-id", "copy"],
	},
	{ name: "Trace", shows: ["picture", "media-id", "viewer", "copy"] },
];

const shown = (page: Page) =>
	page.evaluate(() => {
		const visible = (el: Element) => getComputedStyle(el).opacity === "1";
		const scene = document.querySelector("svg.scene") as SVGSVGElement;
		return {
			layers: [...scene.querySelectorAll<SVGElement>("[data-k]")]
				.filter(visible)
				.map((el) => el.dataset.k),
			parts: [...scene.querySelectorAll<SVGElement>("[data-part]")]
				.filter(visible)
				.map((el) => el.dataset.part)
				.sort(),
		};
	});

const expectStep = async (page: Page, index: number) => {
	const step = steps[index] as (typeof steps)[number];
	expect(await shown(page), step.name).toEqual({
		layers: [String(index + 1)],
		parts: [...step.shows].sort(),
	});
};

const durations = (page: Page) =>
	page.evaluate(() =>
		[...document.querySelectorAll("svg.scene [data-part], svg.scene [data-k]")]
			.flatMap((el) => getComputedStyle(el).transitionDuration.split(", "))
			.map(Number.parseFloat),
	);

const goLive = async (page: Page) => {
	await page.getByRole("switch", { name: /^Live/ }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", /^live/);
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
};

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("Leak tracing scene shows the chosen step (FR-17)", async ({ page }) => {
		await page.goto("/work/leak-tracing/");
		await expectStep(page, 0);
		for (const [index, { name }] of steps.entries()) {
			await page.getByRole("radio", { name }).check();
			await expectStep(page, index);
		}
	});
});

test("Leak tracing scene stays inside its frame and the page at every step and width (FR-17)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/work/leak-tracing/");
	for (const width of [320, 390, 768, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		for (const { name } of steps) {
			await page.getByRole("radio", { name }).check();
			const outside = await page.evaluate(() => {
				const scene = document.querySelector("svg.scene") as SVGSVGElement;
				const frame = scene.getBoundingClientRect();
				const spills = [...scene.querySelectorAll("[data-part], [data-k]")]
					.filter((el) => getComputedStyle(el).opacity === "1")
					.filter((el) => {
						const box = el.getBoundingClientRect();
						return (
							box.left < frame.left - 1 ||
							box.right > frame.right + 1 ||
							box.top < frame.top - 1 ||
							box.bottom > frame.bottom + 1
						);
					}).length;
				const root = document.documentElement;
				return { spills, scroll: root.scrollWidth - root.clientWidth };
			});
			expect(outside, `${name} at ${width}px`).toEqual({
				spills: 0,
				scroll: 0,
			});
		}
	}
});

test("Leak tracing scene moves only in Live and changes at once with reduced motion (FR-17, NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto("/work/leak-tracing/");
	expect(Math.max(...(await durations(page)))).toBe(0);

	await goLive(page);
	expect(Math.min(...(await durations(page)))).toBeGreaterThan(0);

	// "Play the steps" moves on by itself, and the scene follows.
	await page.getByRole("button", { name: "Play the steps" }).click();
	await expect(page.getByRole("radio", { name: "Button" })).toBeChecked({
		timeout: 10_000,
	});
	await expect(page.locator('svg.scene [data-k="2"]')).toHaveCSS(
		"opacity",
		"1",
	);

	await page.emulateMedia({ reducedMotion: "reduce" });
	expect(Math.max(...(await durations(page)))).toBe(0);
	await page.getByRole("radio", { name: "Trace" }).check();
	await expectStep(page, 4);
});

test("Leak tracing first load stays under 200 KB (NFR-01)", async ({
	page,
}) => {
	const cdp = await page.context().newCDPSession(page);
	let bytes = 0;
	await cdp.send("Network.enable");
	cdp.on("Network.loadingFinished", (event) => {
		bytes += event.encodedDataLength;
	});
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/work/leak-tracing/", { waitUntil: "networkidle" });
	expect(bytes).toBeGreaterThan(10_000);
	expect(bytes).toBeLessThan(200_000);
});
