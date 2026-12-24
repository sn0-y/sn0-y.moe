import { expect, type Page, test } from "@playwright/test";

const slot = (page: Page) => page.locator('[data-demo="floe"]');
const member = (page: Page) =>
	slot(page).getByRole("log", { name: "Member view" });
const staff = (page: Page) =>
	slot(page).getByRole("log", { name: "Staff view" });
const button = (page: Page, name: string) =>
	slot(page).getByRole("button", { name, exact: true });
/** A conversation, whether or not it is waiting or closed. */
const thread = (page: Page, who: string) =>
	slot(page).getByRole("button", { name: new RegExp(`^${who}`) });
const asMember = (page: Page) => slot(page).getByLabel("Write as the member");
const asStaff = (page: Page) => slot(page).getByLabel("Write as staff");

async function open(page: Page, path = "/") {
	await page.addInitScript(() => localStorage.setItem("mode", "live"));
	await page.goto(path);
	if (path === "/")
		await page.getByRole("radio", { name: "Floe Modmail" }).check();
	// A demo starts when it comes near the screen.
	await slot(page).scrollIntoViewIfNeeded();
	await expect(asStaff(page)).toBeVisible();
	await expect(page.locator(".s-turning, [data-turning]")).toHaveCount(0);
}

for (const path of ["/", "/work/floe-modmail/"]) {
	test(`each side sees what it should on ${path} (FR-08)`, async ({ page }) => {
		const problems: string[] = [];
		page.on("pageerror", (error) => problems.push(error.message));
		page.on("console", (message) => {
			if (["error", "warning"].includes(message.type()))
				problems.push(message.text());
		});
		await open(page, path);

		await asMember(page).fill("<b>Still</b> broken");
		await button(page, "Send").click();
		await expect(staff(page)).toContainText("<b>Still</b> broken");
		await expect(asMember(page)).toHaveValue("");
		await expect(asMember(page)).toBeFocused();

		await button(page, "Staff note").click();
		await asStaff(page).fill("Third one today");
		await button(page, "Save note").click();
		await expect(staff(page)).toContainText("Third one today");

		await button(page, "Staff note").click();
		await button(page, "Role fixed").click();
		await expect(asStaff(page)).toBeFocused();
		await button(page, "Reply").click();
		await expect(member(page)).toContainText("I've put your role back.");
		await expect(staff(page)).toContainText("Amna is typing");
		await expect(member(page)).not.toContainText("typing");
		for (const side of [member(page), staff(page)]) {
			await expect(side).toContainText("It's back. Thank you!");
			// The newest message is in view.
			expect(
				await side.evaluate(
					(log) => log.scrollHeight - log.clientHeight - log.scrollTop,
				),
			).toBeLessThanOrEqual(1);
		}
		await expect(staff(page)).not.toContainText("typing");

		await button(page, "Anonymous").click();
		await asStaff(page).fill("Anything else?");
		await button(page, "Reply").click();
		await expect(member(page)).toContainText("StaffAnything else?");
		await expect(staff(page)).toContainText("Snowy, sent anonymously");
		expect(await member(page).innerHTML()).not.toContain("Third one today");
		expect(problems).toEqual([]);
	});
}

test("a reply on its way arrives after switching conversations", async ({
	page,
}) => {
	await open(page);
	await asStaff(page).fill("Can you check?");
	await button(page, "Reply").click();
	await expect(thread(page, "Amna")).toHaveAccessibleName("Amna");
	await thread(page, "Bilal").click();
	await expect(thread(page, "Bilal")).toBeFocused();
	await expect(staff(page)).toContainText("They keep posting spam");
	await expect(staff(page)).not.toContainText("typing");

	// Said and shown on the other conversation, and not mixed into this one.
	await expect(slot(page).getByRole("status")).toHaveText("Amna answered.");
	await expect(thread(page, "Amna")).toHaveAccessibleName(/waiting/);
	await expect(staff(page)).not.toContainText("It's back");
	await thread(page, "Amna").click();
	await expect(member(page)).toContainText("It's back. Thank you!");
	await expect(staff(page)).toContainText("It's back. Thank you!");
});

test("a draft stays with its own conversation", async ({ page }) => {
	await open(page);
	await asMember(page).fill("From Amna");
	await asStaff(page).fill("For Amna");
	await thread(page, "Bilal").click();
	for (const field of [asMember(page), asStaff(page)]) {
		await expect(field).toHaveValue("");
	}
	await button(page, "Reply").click();
	await button(page, "Send").click();
	await expect(staff(page)).not.toContainText("Amna");
	await asStaff(page).fill("For Bilal");

	await thread(page, "Amna").click();
	await expect(asMember(page)).toHaveValue("From Amna");
	await expect(asStaff(page)).toHaveValue("For Amna");
	await button(page, "Reply").click();
	await expect(member(page)).toContainText("For Amna");
	await expect(asStaff(page)).toHaveValue("");
	await expect(asMember(page)).toHaveValue("From Amna");
	await thread(page, "Bilal").click();
	await expect(asStaff(page)).toHaveValue("For Bilal");
});

test("a closed thread takes nothing until it is opened again", async ({
	page,
}) => {
	await open(page);
	await button(page, "Close thread").click();
	await expect(button(page, "Open again")).toBeFocused();
	for (const control of [
		asMember(page),
		asStaff(page),
		button(page, "Send"),
		button(page, "Reply"),
		button(page, "Role fixed"),
	]) {
		await expect(control).toBeDisabled();
	}
	await expect(asStaff(page)).toHaveAttribute(
		"placeholder",
		"This thread is closed",
	);
	await expect(thread(page, "Amna")).toContainText("closed");
	await expect(member(page)).toContainText("Thread closed.");
	await button(page, "Open again").click();
	await expect(asMember(page)).toBeEnabled();
});

test("works with a keyboard alone (NFR-02)", async ({ page }) => {
	await open(page, "/work/floe-modmail/");
	await member(page).focus();
	const tab = () => page.keyboard.press("Tab");
	await tab();
	await expect(asMember(page)).toBeFocused();
	await page.keyboard.type("Hello?");
	await page.keyboard.press("Enter");
	await expect(staff(page)).toContainText("Hello?");
	await tab();
	await expect(button(page, "Send")).toBeFocused();
	for (const name of ["Amna", "Bilal", "Chen"]) {
		await tab();
		await expect(thread(page, name)).toBeFocused();
	}
	await page.keyboard.press("Space");
	await expect(thread(page, "Chen")).toHaveAttribute("aria-pressed", "true");
	await tab();
	await expect(staff(page)).toBeFocused();
	for (const name of ["Role fixed", "Send proof", "Event time"]) {
		await tab();
		await expect(button(page, name)).toBeFocused();
	}
	await page.keyboard.press("Enter");
	await expect(asStaff(page)).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(member(page)).toContainText("It starts on Friday");
	await expect(asStaff(page)).toBeFocused();
	await tab();
	for (const name of ["Staff note", "Anonymous", "Close thread"]) {
		await tab();
		await expect(button(page, name)).toBeFocused();
	}
});

test("with reduced motion the answer is there at once (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page);
	await asStaff(page).fill("Can you check?");
	const took = await slot(page).evaluate(async (demo) => {
		const began = performance.now();
		demo.querySelector<HTMLButtonElement>(".s-button--run")?.click();
		while (!demo.textContent?.includes("It's back")) {
			if (performance.now() - began > 1_300) break;
			await new Promise(requestAnimationFrame);
		}
		return performance.now() - began;
	});
	expect(took).toBeLessThan(1_000);
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("turning Live off while an answer is on its way brings the still back", async ({
	page,
}) => {
	const problems: string[] = [];
	page.on("pageerror", (error) => problems.push(error.message));
	await page.goto("/");
	const still = await slot(page).innerHTML();
	await open(page);
	await asStaff(page).fill("Can you check?");
	await button(page, "Reply").click();
	const mode = page.getByRole("switch", { name: /^Live/ });
	await mode.click();
	await expect(staff(page)).toContainText("Third role problem today.");
	await expect(member(page)).not.toContainText("Third role problem today.");
	await expect(asStaff(page)).toHaveCount(0);
	await page.waitForTimeout(1_600);
	expect(await slot(page).innerHTML()).toBe(still);
	expect(problems).toEqual([]);

	await mode.click();
	await expect(asStaff(page)).toBeVisible();
	await expect(member(page)).not.toContainText("Can you check?");
});

test("Floe is labelled in development, Frozen and Live (FR-03)", async ({
	page,
}) => {
	for (const mode of ["frozen", "live"]) {
		for (const path of ["/", "/work/floe-modmail/"]) {
			await page.goto(path);
			await page.evaluate((m) => localStorage.setItem("mode", m), mode);
			await page.reload();
			if (path === "/")
				await page.getByRole("radio", { name: "Floe Modmail" }).check();
			await slot(page).scrollIntoViewIfNeeded();
			await expect(slot(page).getByRole("textbox")).toHaveCount(
				mode === "live" ? 2 : 0,
			);
			await expect(
				page.locator(":is(p, dd):visible", { hasText: "in development" }),
			).toHaveCount(1);
		}
	}
});

for (const width of [320, 390, 768, 1440]) {
	test(`fits a ${width}px screen, with everything closed and long words`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await open(page);
		await asMember(page).fill("w".repeat(200));
		await page.keyboard.press("Enter");
		for (const name of ["Bilal", "Chen", "Amna"]) {
			await button(page, "Close thread").click();
			await thread(page, name).click();
		}
		// At rest: a control that was just pressed is still springing back (FR-16).
		await slot(page).evaluate((demo) =>
			Promise.allSettled(
				demo
					.getAnimations({ subtree: true })
					.filter((move) => move instanceof CSSTransition)
					.map((move) => move.finished),
			),
		);
		const { page: over, small } = await slot(page).evaluate((demo) => ({
			page:
				document.documentElement.scrollWidth -
				document.documentElement.clientWidth,
			small: [...demo.querySelectorAll("button, input")]
				.map((el) => ({
					name: el.textContent || el.getAttribute("aria-label"),
					box: el.getBoundingClientRect(),
				}))
				.filter(
					({ box }) =>
						box.height < (innerWidth < 760 ? 44 : 40) ||
						box.left < 0 ||
						box.right > innerWidth,
				)
				.map(({ name }) => name),
		}));
		expect(over).toBeLessThanOrEqual(0);
		expect(small).toEqual([]);
		for (const log of [member(page), staff(page)]) {
			expect(
				await log.evaluate((el) => el.scrollWidth - el.clientWidth),
			).toBeLessThanOrEqual(0);
		}
	});
}
