import { expect, test } from "@playwright/test";
import { isFrozenScript } from "./frozen";

const projects = {
	"leak-tracing": "Leak tracing",
	"playtest-access": "Playtest access",
	honeypot: "Honeypot",
	"floe-modmail": "Floe Modmail",
	"prize-draw": "Prize draw",
	"map-assistant": "Map Assistant",
};

test.describe("without JavaScript (FR-02, FR-03)", () => {
	test.use({ javaScriptEnabled: false });

	for (const [slug, title] of Object.entries(projects)) {
		test(`${title}: every step and question can be opened`, async ({
			page,
		}) => {
			await page.goto(`/work/${slug}/`);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);

			const steps = await page.getByRole("radio").all();
			const texts = page.locator(".text");
			expect(steps.length).toBeGreaterThanOrEqual(3);
			await expect(texts).toHaveCount(steps.length);
			await expect(page.getByRole("radio").first()).toBeChecked();
			for (const [chosen, step] of steps.entries()) {
				await step.check();
				for (let i = 0; i < steps.length; i++) {
					await expect(texts.nth(i)).toBeVisible({ visible: i === chosen });
				}
				// The mark is an underline, so it doesn't rely on colour.
				await expect(page.locator(":checked + span")).toHaveCSS(
					"text-decoration-line",
					"underline",
				);
			}

			const questions = page.locator("details");
			await expect(questions).toHaveCount(5);
			await expect(questions.first()).toHaveAttribute("open");
			for (const question of (await questions.all()).slice(1)) {
				await expect(question).not.toHaveAttribute("open");
				await question.locator("summary").click();
			}
			// Opening one leaves the others as they are.
			for (const question of await questions.all()) {
				await expect(question.locator("p").first()).toBeVisible();
			}
			await expect(page.getByText("to use this one.")).toBeHidden();
		});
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

for (const width of [390, 1440]) {
	test(`without :has() every step is explained at ${width}px`, async ({
		page,
	}) => {
		// Every browser here has :has(), so ask the page about a selector that none has.
		await page.route("**/work/leak-tracing/", async (route) => {
			const response = await route.fetch();
			const html = await response.text();
			const body = html.replaceAll("selector(:has(*))", "selector(:nope(*))");
			expect(body).not.toBe(html);
			await route.fulfill({ response, body });
		});
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/work/leak-tracing/");
		await expect(page.locator("fieldset")).toBeHidden();
		for (const text of await page.locator(".text").all()) {
			await expect(text.getByRole("heading")).toBeVisible();
			await expect(text.locator("p")).toBeVisible();
		}
	});
}

test("only ordered steps are joined by a line", async ({ page }) => {
	await page.goto("/work/playtest-access/");
	await expect(page.locator("fieldset.ordered")).toHaveCount(0);
	await page.goto("/work/prize-draw/");
	await expect(page.locator("fieldset.ordered")).toHaveCount(1);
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

for (const slug of Object.keys(projects)) {
	test(`${slug}: describes itself, loads no demo code and fits every width`, async ({
		page,
	}) => {
		const errors: string[] = [];
		const scripts: string[] = [];
		page.on("pageerror", (error) => errors.push(error.message));
		page.on("request", (request) => {
			if (request.resourceType() === "script") scripts.push(request.url());
		});
		for (const width of [320, 390, 768, 1440]) {
			await page.setViewportSize({ width, height: 844 });
			await page.goto(`/work/${slug}/`);
			const { scroll, client } = await page.evaluate(() => ({
				scroll: document.documentElement.scrollWidth,
				client: document.documentElement.clientWidth,
			}));
			expect(scroll, `${width}px`).toBeLessThanOrEqual(client);
			for (const control of await page
				.locator("main label, main summary, main a")
				.all()) {
				const box = await control.boundingBox();
				expect(box?.height, `${width}px`).toBeGreaterThanOrEqual(44);
			}
		}
		await expect(page).toHaveTitle(
			`${projects[slug as keyof typeof projects]} · sn0-y`,
		);
		await expect(page.locator('meta[name="description"]')).toHaveAttribute(
			"content",
			String(await page.locator("h1 + p").textContent()),
		);
		for (const img of await page.locator("main img").all()) {
			expect((await img.getAttribute("alt"))?.length).toBeGreaterThan(20);
		}
		expect(errors).toEqual([]);
		expect(scripts.filter((url) => !isFrozenScript(url))).toEqual([]);
	});
}
