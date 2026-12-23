import { expect, type Locator, type Page, test } from "@playwright/test";

const PATH = "/work/map-assistant/";
const slot = (page: Page) => page.locator('[data-demo="map"]');
const map = (page: Page) => slot(page).getByRole("img");
const cross = (page: Page) =>
	slot(page).getByRole("slider", { name: "Cross on the map" });
const button = (page: Page, name: string) =>
	slot(page).getByRole("button", { name, exact: true });
const say = (page: Page) => slot(page).getByRole("status");
/** The plan in words, as a screen reader hears it. */
const plan = (page: Page) => expect(map(page));
const READY = "Route 1: Start, Yard, Bridge, Tower.";
const named = (rest: string) => new RegExp(`with six rooms\\.${rest}$`);

/** The names of its classes are made unique when the site is built. */
const part = (page: Page, name: string) =>
	map(page).locator(`[class*="_${name}_"]`);

async function open(page: Page, path = PATH) {
	await page.addInitScript(() => localStorage.setItem("mode", "live"));
	await page.goto(path);
	await expect(page.locator("html")).toHaveAttribute("data-theme", /^live/);
	await expect(page.locator(".s-turning, [data-turning]")).toHaveCount(0);
	if (path === "/") {
		await page.getByRole("radio", { name: "Map Assistant" }).check();
	}
	await expect(cross(page)).toBeAttached();
	await map(page).scrollIntoViewIfNeeded();
}

/** A place on the map, in its own units, as a place on the screen. */
async function at(target: Locator, x: number, y: number) {
	const box = await target.boundingBox();
	if (!box) throw new Error("The map is not on the page");
	return [
		box.x + (x / 640) * box.width,
		box.y + (y / 390) * box.height,
	] as const;
}

async function drag(page: Page, ...points: [number, number][]) {
	// The tools and the map don't both fit on a small screen.
	await map(page).scrollIntoViewIfNeeded();
	for (const [i, [x, y]] of points.entries()) {
		await page.mouse.move(...(await at(map(page), x, y)), { steps: 4 });
		if (i === 0) await page.mouse.down();
	}
	await page.mouse.up();
}

async function press(page: Page, x: number, y: number) {
	await map(page).scrollIntoViewIfNeeded();
	await page.mouse.click(...(await at(map(page), x, y)));
}

async function arrows(page: Page, key: string, times: number) {
	for (let i = 0; i < times; i++) await page.keyboard.press(key);
}

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test("routes and markers are drawn, undone and cleared (FR-14)", async ({
	page,
}) => {
	await open(page);
	await plan(page).toHaveAccessibleName(named(` ${READY}`));

	await drag(page, [100, 100], [345, 105]);
	await plan(page).toHaveAccessibleName(
		named(` ${READY} Route 2: Lab, Bridge.`),
	);
	await expect(part(page, "route")).toHaveCount(2);

	for (const [tool, x, y] of [
		["Smoke", 300, 300],
		["Danger", 500, 300],
		["Goal", 540, 105],
	] as const) {
		await button(page, tool).click();
		await expect(button(page, tool)).toHaveAttribute("aria-pressed", "true");
		await press(page, x, y);
	}
	const whole = ` ${READY} Route 2: Lab, Bridge. Smoke in Yard. Danger in Dock. Goal in Tower.`;
	await plan(page).toHaveAccessibleName(named(whole));

	await button(page, "Undo").click();
	await plan(page).toHaveAccessibleName(/Danger in Dock\.$/);
	await button(page, "Clear").click();
	await plan(page).toHaveAccessibleName(named(""));
	await expect(button(page, "Clear")).toBeDisabled();
	await expect(button(page, "Run the plan")).toBeDisabled();

	await expect(button(page, "Undo")).toBeDisabled();
});

test("running the plan moves one player along each route (FR-14)", async ({
	page,
}) => {
	await open(page);
	await drag(page, [100, 100], [200, 100]);
	await button(page, "Run the plan").click();
	await expect(say(page)).toHaveText("Running the plan");
	await expect(part(page, "player")).toHaveCount(2);
	await expect(say(page)).toHaveText("Everyone is in place.");
	const first = part(page, "player").first();
	await expect(first).toHaveAttribute("cx", /^540/);
	await expect(first).toHaveAttribute("cy", /^105/);
});

test("changing the plan stops a run", async ({ page }) => {
	await open(page);
	await button(page, "Run the plan").click();
	await expect(part(page, "player")).toHaveCount(1);
	await drag(page, [100, 100], [200, 100]);
	await expect(part(page, "player")).toHaveCount(0);
	await page.waitForTimeout(500);
	await expect(part(page, "player")).toHaveCount(0);
	await expect(say(page)).toContainText("Route 2 is drawn");
});

test("a route and a marker are placed with a keyboard alone (NFR-02)", async ({
	page,
}) => {
	await open(page);
	await button(page, "Draw a route").focus();
	await arrows(page, "Tab", 7);
	await expect(cross(page)).toBeFocused();
	await expect(part(page, "cross")).toBeVisible();

	// From the middle of Start, up into Lab.
	const scrolled = await page.evaluate(() => scrollY);
	await page.keyboard.press("Enter");
	await expect(say(page)).toContainText("press Enter to finish");
	await arrows(page, "ArrowUp", 10);
	await expect(cross(page)).toHaveAttribute(
		"aria-valuetext",
		"in Lab, 95 across, 110 down",
	);
	await expect(say(page)).toContainText("Drawing.");
	await page.keyboard.press("Enter");
	await expect(say(page)).toContainText("Route 2 is drawn");
	await plan(page).toHaveAccessibleName(
		named(` ${READY} Route 2: Start, Lab.`),
	);

	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Shift+Tab");
	await expect(button(page, "Goal")).toBeFocused();
	await page.keyboard.press("Space");
	await arrows(page, "Tab", 4);
	await expect(cross(page)).toBeFocused();
	await arrows(page, "ArrowRight", 2);
	await page.keyboard.press("Space");
	await expect(say(page)).toHaveText("Goal in Lab.");
	await plan(page).toHaveAccessibleName(/Goal in Lab\.$/);
	expect(await page.evaluate(() => scrollY)).toBe(scrolled);

	// Escape drops an unfinished route, and Tab still leaves the map.
	await button(page, "Draw a route").press("Enter");
	await cross(page).focus();
	await page.keyboard.press("Enter");
	await arrows(page, "ArrowDown", 2);
	await page.keyboard.press("Escape");
	await expect(part(page, "route")).toHaveCount(2);
	await page.keyboard.press("Tab");
	await expect(cross(page)).not.toBeFocused();

	await button(page, "Run the plan").focus();
	await page.keyboard.press("Enter");
	await expect(say(page)).toHaveText("Everyone is in place.");
});

test("the keyboard keeps its place when a button turns itself off (NFR-02)", async ({
	page,
}) => {
	await open(page);
	await button(page, "Clear").press("Enter");
	await expect(cross(page)).toBeFocused();

	// Two steps to undo: the button keeps the focus after the first.
	await page.keyboard.press("Enter");
	await arrows(page, "ArrowRight", 2);
	await page.keyboard.press("Enter");
	await button(page, "Goal").press("Enter");
	await cross(page).press("Enter");
	await button(page, "Undo").press("Enter");
	await expect(button(page, "Undo")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(button(page, "Undo")).toBeDisabled();
	await expect(cross(page)).toBeFocused();
});

test("the pointer takes over from the keyboard without losing a route", async ({
	page,
}) => {
	await open(page);
	// Clear leaves the focus on the cross.
	await button(page, "Clear").click();
	await expect(cross(page)).toBeFocused();
	await drag(page, [100, 100], [200, 100]);
	await plan(page).toHaveAccessibleName(named(" Route 1: Lab."));

	// A route started with the keyboard ends where it is, and the drag is a second one.
	await cross(page).focus();
	await page.keyboard.press("Enter");
	await arrows(page, "ArrowDown", 2);
	await drag(page, [500, 60], [500, 160]);
	await plan(page).toHaveAccessibleName(
		named(" Route 1: Lab. Route 2: Lab. Route 3: Tower."),
	);
});

test("with reduced motion the plan gives its result at once (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page);
	await page.evaluate(() => {
		const frame = window.requestAnimationFrame.bind(window);
		Object.assign(window, { frames: 0 });
		window.requestAnimationFrame = (f) => {
			(window as unknown as { frames: number }).frames++;
			return frame(f);
		};
	});
	await button(page, "Run the plan").click();
	await expect(say(page)).toHaveText("Everyone is in place.");
	await expect(part(page, "player")).toHaveAttribute("cx", /^540/);
	// Preact may ask for one to run an effect. A run would take over a hundred.
	expect(
		await page.evaluate(() => (window as unknown as { frames: number }).frames),
	).toBeLessThan(5);
});

test("the still is the same drawing, with three markers", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("radio", { name: "Map Assistant" }).check();
	const still = slot(page).getByRole("img");
	await expect(still).toHaveAccessibleName(
		named(` ${READY} Smoke in Bridge. Goal in Tower. Danger in Dock.`),
	);
	await expect(slot(page).getByRole("button")).toHaveCount(0);
	await expect(still).toHaveCSS("touch-action", "auto");
	const rooms = await still.locator("text").allTextContents();

	await page.evaluate(() => localStorage.setItem("mode", "live"));
	await open(page, "/");
	expect(await map(page).locator("text").allTextContents()).toEqual(rooms);
});

test.describe("on a phone", () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

	test("a finger draws a route, and everything fits (FR-14)", async ({
		page,
		context,
	}) => {
		await open(page, "/");
		const client = await context.newCDPSession(page);
		const scrolled = await page.evaluate(() => scrollY);
		const touch = async (type: string, x?: number, y?: number) => {
			const spot =
				x === undefined || y === undefined ? [] : [await at(map(page), x, y)];
			await client.send("Input.dispatchTouchEvent", {
				type: type as "touchStart",
				touchPoints: spot.map(([left, top]) => ({ x: left, y: top })),
			});
		};
		await touch("touchStart", 540, 60);
		for (const y of [100, 150, 200, 260, 320]) await touch("touchMove", 540, y);
		await touch("touchEnd");
		await plan(page).toHaveAccessibleName(
			named(` ${READY} Route 2: Tower, Dock.`),
		);
		expect(await page.evaluate(() => scrollY)).toBe(scrolled);

		for (const control of await slot(page).getByRole("button").all()) {
			const box = await control.boundingBox();
			expect(box?.height).toBeGreaterThanOrEqual(44);
			expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
		}
		expect(
			await page.evaluate(
				() =>
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth,
			),
		).toBeLessThanOrEqual(0);
	});
});
