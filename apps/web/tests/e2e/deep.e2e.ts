import { expect, type Page, test } from "@playwright/test";
import { passed as worked } from "../../src/live/deep";
import { isFrozenScript } from "./frozen";

const PROJECTS = [
	"leak-tracing",
	"playtest-access",
	"honeypot",
	"floe-modmail",
	"prize-draw",
	"map-assistant",
	"oo-moderation-center",
].map((slug) => `/work/${slug}/`);

const mode = (page: Page) => page.getByRole("switch", { name: /^Live/ });
const sheets = (page: Page) => page.locator(".deep__sheet");

async function goLive(page: Page) {
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	await expect(page.locator(".s-turning, [data-turning], .s-seam")).toHaveCount(
		0,
	);
}

/** Where the script has put each sheet. */
const moved = (page: Page) =>
	sheets(page).evaluateAll((all) =>
		all.map((el) => (el as HTMLElement).style.transform),
	);
/** Where scrolling has put each sheet. */
const passed = (page: Page) =>
	sheets(page).evaluateAll((all) =>
		all.map((el) =>
			Number.parseFloat(getComputedStyle(el).translate.split(" ")[1] ?? "0"),
		),
	);
const frames = (page: Page) =>
	page.evaluate(async () => {
		for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
	});

/** Counts how often each sheet is moved by the script. */
async function countMoves(page: Page) {
	await page.evaluate(() => {
		const all = [...document.querySelectorAll(".deep__sheet")];
		const counts = all.map(() => 0);
		Object.assign(window, { counts });
		new MutationObserver((list) => {
			for (const { target } of list) {
				const i = all.indexOf(target as Element);
				counts[i] = (counts[i] ?? 0) + 1;
			}
		}).observe(document.querySelector(".deep") as Element, {
			subtree: true,
			attributeFilter: ["style"],
		});
	});
	return () =>
		page.evaluate(() => [
			...(window as unknown as { counts: number[] }).counts,
		]);
}

async function rest(page: Page, count: () => Promise<number[]>) {
	let now = await count();
	await expect(async () => {
		const before = now;
		await frames(page);
		now = await count();
		expect(now).toEqual(before);
	}).toPass({ intervals: [50] });
	return now;
}

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	for (const [colorScheme, colours] of [
		[
			"light",
			["rgb(242, 249, 250)", "rgb(223, 241, 245)", "rgb(201, 231, 240)"],
		],
		["dark", ["rgb(6, 14, 37)", "rgb(10, 24, 54)", "rgb(14, 38, 80)"]],
	] as const) {
		test(`the page gets deeper on a ${colorScheme} device, with still sheets under it (FR-16)`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme });
			for (const path of ["/", ...PROJECTS]) {
				await page.goto(path);
				const deep = page.locator(".deep");
				await expect(deep).toHaveAttribute("aria-hidden", "true");
				const water = await deep.evaluate(
					(el) => getComputedStyle(el).backgroundImage,
				);
				const at = colours.map((colour) => water.indexOf(colour));
				expect(at).not.toContain(-1);
				expect(at).toEqual([...at].sort((a, b) => a - b));
				await expect(sheets(page)).toHaveCount(path === "/" ? 8 : 5);
				await expect(sheets(page).first()).toHaveCSS("animation-name", "none");
				// It ends with the page and starts below the first screen.
				const [top, bottom, end] = await deep.evaluate((el) => {
					const box = el.getBoundingClientRect();
					return [box.top, box.bottom, document.body.scrollHeight];
				});
				expect(top).toBeGreaterThan(500);
				expect(Math.abs(Number(bottom) - Number(end))).toBeLessThanOrEqual(1);
			}
		});
	}
});

test("Frozen loads no script for it and leaves the sheets alone (NFR-01)", async ({
	page,
}) => {
	const scripts: string[] = [];
	page.on("request", (request) => {
		if (request.resourceType() === "script") scripts.push(request.url());
	});
	await page.goto("/", { waitUntil: "networkidle" });
	const before = await moved(page);
	await page.mouse.wheel(0, 1500);
	await page.mouse.move(1000, 300, { steps: 5 });
	await frames(page);
	expect(await moved(page)).toEqual(before);
	expect(scripts.filter((url) => !isFrozenScript(url))).toEqual([]);
});

test("in Live each sheet passes at its own speed, and CSS does it (FR-16)", async ({
	page,
}) => {
	await page.goto("/");
	await goLive(page);
	await expect(sheets(page).first()).toHaveCSS("animation-timeline", /^view\(/);
	const before = await passed(page);
	await page.evaluate(() => scrollTo(0, 1500));
	await frames(page);
	const after = await passed(page);
	const speeds = after
		.map((y, i) => Math.round(y - (before[i] as number)))
		.filter((y) => y !== 0);
	expect(speeds.length).toBeGreaterThan(1);
	expect(new Set(speeds).size).toBeGreaterThan(1);

	// The script works out the same places as CSS, so the pointer meets each sheet where it is. The page still grows when
	// a demo arrives, and CSS follows a frame later: wait for a frame without growth, then read both at once.
	const places = await sheets(page).evaluateAll(async (all) => {
		const start = document.querySelector(".deep") as HTMLElement;
		let height: number;
		do {
			height = start.offsetHeight;
			await new Promise(requestAnimationFrame);
		} while (start.offsetHeight !== height);
		return (all as HTMLElement[]).map((el) => ({
			y: start.offsetTop + el.offsetTop + el.offsetHeight / 2,
			height: el.offsetHeight,
			depth: Number(el.style.getPropertyValue("--d")),
			down: Number.parseFloat(
				getComputedStyle(el).translate.split(" ")[1] ?? "0",
			),
		}));
	});
	const view = await page.evaluate(() => innerHeight);
	for (const place of places) {
		const off = Math.abs(worked(place, 1500, view) - place.down);
		expect(off).toBeLessThan(1);
	}
});

test("in Live the sheets near the pointer give way, then nothing moves (FR-16, NFR-06)", async ({
	page,
}) => {
	for (const path of ["/", "/work/prize-draw/"]) {
		await page.goto(path);
		// The second page remembers that Live is on.
		if (path === "/") await goLive(page);
		await expect(page.locator(".s-ice canvas")).toHaveCount(1);
		await page.mouse.move(700, 10);
		const count = await countMoves(page);
		await page.evaluate(() => scrollTo(0, 1200));
		await frames(page);
		const quiet = await rest(page, count);
		const before = await moved(page);

		await page.mouse.move(1100, 350);
		const parted = await rest(page, count);
		expect(await moved(page)).not.toEqual(before);
		expect(parted).not.toEqual(quiet);

		// Only the sheets on screen are drawn.
		const away = await sheets(page).evaluateAll((all) =>
			all.map((el) => {
				const box = el.getBoundingClientRect();
				return box.bottom < -300 || box.top > innerHeight + 300;
			}),
		);
		// A project page is too short for that.
		if (path === "/") expect(away).toContain(true);
		away.forEach((off, i) => {
			if (off) expect(parted[i]).toBe(quiet[i] as number);
		});
	}
});

test("with reduced motion the sheets hold still (NFR-03)", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await goLive(page);
	await expect(sheets(page).first()).toHaveCSS("animation-name", "none");
	const still = await moved(page);
	expect(still.join("")).toBe("");
	await page.mouse.wheel(0, 1200);
	await page.mouse.move(1000, 300, { steps: 5 });
	await frames(page);
	expect(await moved(page)).toEqual(still);

	// Asking for less motion later counts too: they go back at once.
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.mouse.move(1100, 350, { steps: 5 });
	await expect.poll(async () => (await moved(page)).join("")).not.toBe("");
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect.poll(async () => (await moved(page)).join("")).toBe("");
});

for (const width of [390, 768, 1440]) {
	test(`the sheets never make the page scroll sideways at ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		for (const path of ["/", "/work/map-assistant/"]) {
			await page.goto(path);
			if (width < 768 && path === "/") {
				await page.getByRole("button", { name: "Live and theme" }).click();
			}
			for (const live of path === "/" ? [false, true] : [true]) {
				if (live && path === "/") await goLive(page);
				if (live) await expect(page.locator(".s-ice canvas")).toHaveCount(1);
				await page.mouse.wheel(0, 1000);
				await page.mouse.move(width - 20, 400, { steps: 5 });
				await frames(page);
				const wide = await page.evaluate(() => [
					document.documentElement.scrollWidth,
					document.documentElement.clientWidth,
				]);
				expect(wide[0]).toBeLessThanOrEqual(Number(wide[1]));
			}
		}
	});
}

test("the names on the server map stand on a halo, not on a box", async ({
	page,
}) => {
	await page.goto("/");
	const labels = page.locator("#servers svg + strong, #servers strong + span");
	const looks = await labels.evaluateAll((all) =>
		all.map((el) => {
			const { backgroundColor, textShadow } = getComputedStyle(el);
			return { backgroundColor, halo: textShadow !== "none" };
		}),
	);
	expect(looks.length).toBeGreaterThan(4);
	for (const look of looks) {
		expect(look).toEqual({ backgroundColor: "rgba(0, 0, 0, 0)", halo: true });
	}
});
