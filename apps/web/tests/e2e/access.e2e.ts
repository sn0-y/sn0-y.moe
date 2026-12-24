import { expect, type Page, test } from "@playwright/test";

const slot = (page: Page) => page.locator('[data-demo="access"]');
const press = (page: Page, name: string) =>
	slot(page).getByRole("button", { name, exact: true }).click();
const selected = (page: Page, name: string) =>
	slot(page).getByRole("switch", { name: `${name} is selected` });
const answer = (page: Page) => slot(page).getByRole("status");
const log = (page: Page) =>
	slot(page).getByRole("list", { name: "Staff log" }).getByRole("listitem");

/** Opens the demo in Live, on its project page or chosen on the home page. */
async function open(page: Page, path = "/work/playtest-access/") {
	await page.addInitScript(() => localStorage.setItem("mode", "live"));
	await page.goto(path);
	await expect(page.locator(".s-turning, [data-turning]")).toHaveCount(0);
	if (path === "/") {
		await page.getByRole("radio", { name: "Playtest access" }).check();
	}
	await slot(page).scrollIntoViewIfNeeded();
	await expect(answer(page)).toBeAttached();
}

async function useUpKeys(page: Page) {
	for (const name of ["Amna", "Chen", "Dana"]) {
		await press(page, name);
		await press(page, "Get my key");
	}
}

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test("the still is the demo's own component, and nothing in it can be pressed (FR-02)", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("radio", { name: "Playtest access" }).check();
	await expect(slot(page)).toContainText("What Amna sees in Discord");
	await expect(slot(page).locator("code")).toHaveText("K7QF-2MXD");
	await expect(slot(page)).toContainText("1 key left");
	await expect(log(page)).toHaveText([
		"Amna claimed a key",
		"Import finished: 3 testers, 0 problems",
	]);
	await expect(slot(page).locator("button, [tabindex]")).toHaveCount(0);
});

test("a selected tester claims one key, and everyone else is refused", async ({
	page,
}) => {
	await open(page, "/");
	await expect(log(page)).toHaveText(["Nothing yet"]);
	await press(page, "Get my key");
	await expect(answer(page)).toContainText("Your key");
	const key = await answer(page).locator("code").innerText();
	expect(key).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
	await expect(slot(page)).toContainText("1 key left");

	await press(page, "Get my key");
	await expect(answer(page)).toContainText("Your key, again");
	await expect(answer(page).locator("code")).toHaveText(key);
	await expect(slot(page)).toContainText("1 key left");

	await press(page, "Bilal");
	await expect(slot(page)).toContainText("You are Bilal, in Discord");
	await expect(answer(page)).toBeEmpty();
	await press(page, "Get my key");
	await expect(answer(page)).toContainText("Not available");
	await expect(answer(page).locator("code")).toHaveCount(0);
	await expect(log(page).first()).toHaveText(
		"Bilal was refused a key: not selected",
	);

	await selected(page, "Bilal").click();
	await expect(selected(page, "Bilal")).toBeChecked();
	await expect(slot(page).getByText("Tester", { exact: true })).toHaveCount(4);
	await press(page, "Get my key");
	await expect(answer(page)).toContainText("Your key");
});

test("a key that is taken back is used up, and the log says so", async ({
	page,
}) => {
	await open(page);
	await press(page, "Get my key");
	await selected(page, "Amna").click();
	await expect(selected(page, "Amna")).not.toBeChecked();
	await expect(answer(page)).toBeEmpty();
	await expect(slot(page)).toContainText("1 key left");
	await expect(log(page)).toHaveText([
		"Amna's key was revoked and is used up",
		"Amna lost the Tester role",
		"Amna claimed a key",
	]);
	await press(page, "Get my key");
	await expect(answer(page)).toContainText("Not available");
});

test("with no keys left the tester and the staff are told, and staff can add more", async ({
	page,
}) => {
	await open(page);
	await useUpKeys(page);
	await expect(answer(page)).toContainText("No keys left");
	await expect(answer(page)).toContainText("Staff have been told");
	await expect(slot(page)).toContainText("0 keys left");
	await expect(log(page).first()).toHaveText("Dana needs help: no free keys");

	await press(page, "Add keys");
	await expect(slot(page).getByText("2 keys left")).toBeFocused();
	await expect(
		slot(page).getByRole("button", { name: "Add keys" }),
	).toHaveCount(0);
	await press(page, "Get my key");
	await expect(answer(page)).toContainText("Your key");
});

test("each answer arrives in the same status element, also when the words repeat (NFR-02)", async ({
	page,
}) => {
	await open(page);
	await answer(page).evaluate((el) => {
		const heard: string[] = [];
		Object.assign(window, { heard, region: el });
		new MutationObserver((changes) => {
			if (changes.some(({ addedNodes }) => addedNodes.length > 0)) {
				heard.push(String(el.querySelector("strong")?.textContent));
			}
		}).observe(el, { childList: true, subtree: true, characterData: true });
	});
	for (const name of ["Am I in?", "Am I in?", "Get my key", "Bilal"]) {
		await press(page, name);
	}
	await press(page, "Am I in?");
	expect(
		await page.evaluate(() => (window as unknown as { heard: string[] }).heard),
	).toEqual(["You are in!", "You are in!", "Your key", "No spot yet"]);
	expect(
		await answer(page).evaluate(
			(el) => el === (window as unknown as { region: Element }).region,
		),
	).toBe(true);
});

test("it can be played by keyboard alone (NFR-02)", async ({ page }) => {
	await open(page);
	const button = (name: string) =>
		slot(page).getByRole("button", { name, exact: true });
	await button("Amna").focus();
	for (const next of [
		selected(page, "Amna"),
		button("Bilal"),
		selected(page, "Bilal"),
	]) {
		await page.keyboard.press("Tab");
		await expect(next).toBeFocused();
		expect(
			await next.evaluate((el) => getComputedStyle(el).outlineStyle),
		).not.toBe("none");
	}
	await page.keyboard.press("Space");
	await expect(selected(page, "Bilal")).toBeChecked();
	await expect(selected(page, "Bilal")).toBeFocused();
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Enter");
	await expect(button("Bilal")).toHaveAttribute("aria-pressed", "true");
	await expect(button("Bilal")).toBeFocused();
	for (let i = 0; i < 8; i++) await page.keyboard.press("Tab");
	await expect(button("Get my key")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(answer(page)).toContainText("Your key");
	await expect(button("Get my key")).toBeFocused();
	await page.keyboard.press("Tab");
	await page.keyboard.press("Space");
	await expect(answer(page)).toContainText("You are in!");
});

test("with reduced motion nothing moves (NFR-03)", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page);
	await selected(page, "Bilal").click();
	await press(page, "Get my key");
	await expect(answer(page)).toContainText("Your key");
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

for (const width of [320, 390, 768, 1440]) {
	test(`it fits a ${width}px screen, with targets of 44px, and stays put`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await open(page, "/");
		const before = await slot(page).boundingBox();
		await useUpKeys(page);
		await expect(answer(page)).toContainText("No keys left");
		// At rest: a control that was just pressed is still springing back (FR-16).
		await slot(page).evaluate((demo) =>
			Promise.allSettled(
				demo
					.getAnimations({ subtree: true })
					.filter((move) => move instanceof CSSTransition)
					.map((move) => move.finished),
			),
		);
		for (const control of await slot(page).getByRole("button").all()) {
			expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
		}
		for (const control of await slot(page).getByRole("switch").all()) {
			expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
		}
		// Only the log grows, by its two extra lines.
		const after = await slot(page).boundingBox();
		expect((after?.height ?? 0) - (before?.height ?? 0)).toBeLessThan(60);
		expect(
			await page.evaluate(
				() =>
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth,
			),
		).toBeLessThanOrEqual(0);
	});
}

test("names, toggles and chips show a press for as long as it is held (FR-16)", async ({
	page,
}) => {
	await open(page);
	const line = (part: Element, before: string | null) =>
		getComputedStyle(part, before).boxShadow;
	for (const [control, before] of [
		[slot(page).getByRole("button", { name: "Bilal", exact: true }), null],
		[selected(page, "Bilal"), "::before"],
		[slot(page).locator(".s-chip:enabled").first(), null],
	] as const) {
		await control.hover();
		expect(await control.evaluate(line, before)).toBe("none");
		await page.mouse.down();
		expect(await control.evaluate(line, before)).toContain("2px inset");
		await page.mouse.up();
		expect(await control.evaluate(line, before)).toBe("none");
	}
});
