import { gzipSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";
import { isFrozenScript } from "./frozen";

const mode = (page: Page) => page.getByRole("switch", { name: /^Live/ });
const picker = (page: Page) =>
	page.getByRole("group", { name: "Choose a project" });
const shown = (page: Page) => page.locator(".s-picker__panel:visible");
const marker = (page: Page) => page.locator(".s-index .s-marker");
const settled = async (page: Page) => {
	await expect(page.locator("html:not(.s-changing)")).toHaveCount(1);
	await expect(page.locator(".s-turning, [data-turning], .s-seam")).toHaveCount(
		0,
	);
};

async function goLive(page: Page) {
	await mode(page).click();
	await expect(mode(page)).toBeChecked();
	await settled(page);
}

/** Checks that `.s-marker` underlines only the checked `<span class="choice">`. */
async function expectMarkerOnChecked(page: Page, label: string) {
	await expect
		.poll(async () => {
			return page.evaluate(() => {
				const names = document.querySelector(".s-index .s-picker__names");
				const line = names?.querySelector(".s-marker");
				const checkedLabel = names?.querySelector("label:has(:checked)");
				const choice = checkedLabel?.querySelector("span.choice");
				const folio = checkedLabel?.querySelector("i.folio");
				if (!names || !line || !checkedLabel || !choice || !folio) {
					return null;
				}
				const l = line.getBoundingClientRect();
				const c = choice.getBoundingClientRect();
				const f = folio.getBoundingClientRect();
				const r = checkedLabel.getBoundingClientRect();
				return {
					leftOk: Math.abs(l.left - c.left) <= 1.5,
					rightOk: Math.abs(l.right - c.right) <= 1.5,
					clearOfFolio: l.left > f.right - 0.5,
					belowChoice: l.top >= c.bottom - 1,
					aboveRule: l.bottom <= r.bottom + 1,
					nativeUnderlineColor: getComputedStyle(choice).textDecorationColor,
					folioUnderline: getComputedStyle(folio).textDecorationLine,
				};
			});
		}, label)
		.toEqual({
			leftOk: true,
			rightOk: true,
			clearOfFolio: true,
			belowChoice: true,
			aboveRule: true,
			nativeUnderlineColor: "rgba(0, 0, 0, 0)",
			folioUnderline: "none",
		});
}

test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

test("sliding marker follows the selected name across input methods, fonts, and breakpoints (FR-16)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/", { waitUntil: "networkidle" });
	await page.evaluate(() => document.fonts.ready);

	await expect(marker(page)).toHaveCount(1);
	await expectMarkerOnChecked(page, "initial 390px");

	// Clicking a project triggers a CSS transition on transform on `.s-marker` only in Frozen.
	await picker(page).getByRole("radio", { name: "Prize draw" }).check();
	const frozenAnims = await page.evaluate(() =>
		document.getAnimations().map((a) => {
			const target =
				a.effect instanceof KeyframeEffect ? a.effect.target : null;
			return target instanceof Element ? target.className : "";
		}),
	);
	expect(
		frozenAnims.some((cls) => String(cls).includes("s-marker")),
		`expected s-marker transition, got ${frozenAnims.join(", ")}`,
	).toBe(true);
	expect(
		frozenAnims.some((cls) => String(cls).includes("s-picker__panel")),
	).toBe(false);
	await expectMarkerOnChecked(page, "click Prize draw 390px");

	// Keyboard arrow keys slide the marker.
	await picker(page).getByRole("radio", { name: "Prize draw" }).focus();
	await page.keyboard.press("ArrowDown");
	await expect(
		picker(page).getByRole("radio", { name: "Map Assistant" }),
	).toBeChecked();
	await expectMarkerOnChecked(page, "ArrowDown Map Assistant 390px");
	await page.keyboard.press("ArrowLeft");
	await expect(
		picker(page).getByRole("radio", { name: "Prize draw" }),
	).toBeChecked();
	await expectMarkerOnChecked(page, "ArrowLeft Prize draw 390px");

	// Responsive changes between 2 columns (390px), 3 columns (768px), 1 column (1440px), and back.
	for (const width of [768, 1440, 390]) {
		await page.setViewportSize({ width, height: 844 });
		await expectMarkerOnChecked(page, `resize ${width}px`);
	}

	// Experience role link selects its project and updates the sliding marker.
	const role = page.locator("#experience details", {
		hasText: "Lead moderator",
	});
	await role.locator("summary").click();
	await role.getByRole("link", { name: "Map Assistant" }).click();
	await expect(
		picker(page).getByRole("radio", { name: "Map Assistant" }),
	).toBeChecked();
	await expectMarkerOnChecked(page, "role link Map Assistant 390px");
});

test("in Live, project panels crossfade cleanly and keep demo state (FR-16)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/");
	await goLive(page);

	const leakSlot = page.locator('[data-demo="leak"]');
	await leakSlot.scrollIntoViewIfNeeded();
	const amna = leakSlot.getByRole("button", { name: "Amna" });
	await expect(amna).toBeVisible();
	await amna.click();
	await expect(amna).toHaveAttribute("aria-pressed", "true");

	await picker(page).getByRole("radio", { name: "Honeypot" }).check();
	const leaving = page.locator(".s-picker__panel[data-leaving]");
	await expect(leaving).toHaveCount(1);
	await expect(leaving).toHaveAttribute("aria-hidden", "true");
	expect(await leaving.evaluate((el) => (el as HTMLElement).inert)).toBe(true);

	const blendAnims = await page.evaluate(() =>
		document
			.getAnimations()
			.filter((a) => {
				const target =
					a.effect instanceof KeyframeEffect ? a.effect.target : null;
				return target instanceof Element && target.matches(".s-picker__panel");
			})
			.map((a) => a.effect?.getTiming().duration),
	);
	expect(blendAnims.length).toBeGreaterThanOrEqual(2);

	await expect(leaving).toHaveCount(0);
	await expect(shown(page)).toHaveCount(1);
	await expect(shown(page).getByRole("heading")).toHaveText("Honeypot");
	await expect(
		page.locator("[data-leaving], .s-picker__panel[inert]"),
	).toHaveCount(0);

	// Rapidly switching back mid-blend resumes opacity smoothly instead of jumping to 0 or 1.
	await picker(page).getByRole("radio", { name: "Leak tracing" }).check();
	await expect(leaving).toHaveCount(0);
	await picker(page).getByRole("radio", { name: "Honeypot" }).check();
	await page.waitForTimeout(100);
	await picker(page).getByRole("radio", { name: "Leak tracing" }).check();
	const reversedStarts = await page.evaluate(() => {
		const panelStart = (slug: string) => {
			const panel = document.querySelector(`[data-panel="${slug}"]`);
			const anim = panel?.getAnimations()[0];
			const kf =
				anim?.effect instanceof KeyframeEffect
					? anim.effect.getKeyframes()[0]
					: undefined;
			return kf ? Number(kf.opacity) : null;
		};
		return {
			leak: panelStart("leak-tracing"),
			honeypot: panelStart("honeypot"),
		};
	});
	expect(reversedStarts.leak ?? 0).toBeGreaterThan(0);
	expect(reversedStarts.leak ?? 1).toBeLessThan(1);
	expect(reversedStarts.honeypot ?? 0).toBeGreaterThan(0);
	expect(reversedStarts.honeypot ?? 1).toBeLessThan(1);
	await expect(leaving).toHaveCount(0);

	// Immediate back-to-back switch does not flash the incoming panel from 0 up to 1.
	const quickOut = await page.evaluate(() => {
		const check = (id: string) => {
			const radio = document.getElementById(id) as HTMLInputElement;
			radio.checked = true;
			radio.dispatchEvent(new Event("change", { bubbles: true }));
		};
		check("p-prize-draw");
		check("p-floe-modmail");
		const panel = document.querySelector('[data-panel="prize-draw"]');
		const anim = panel?.getAnimations()[0];
		const kf =
			anim?.effect instanceof KeyframeEffect
				? anim.effect.getKeyframes()[0]
				: undefined;
		return kf ? Number(kf.opacity) : null;
	});
	expect(quickOut ?? 1).toBeLessThanOrEqual(0.25);
	await picker(page).getByRole("radio", { name: "Leak tracing" }).check();
	await mode(page).click();
	await expect(mode(page)).not.toBeChecked();
	await settled(page);
	await expect(
		page.locator(
			"[data-leaving], .s-picker__panel[inert], .s-picker__panel[aria-hidden]",
		),
	).toHaveCount(0);

	// Turning Live back on and verifying demo state retention across project switch.
	await goLive(page);
	await leakSlot.scrollIntoViewIfNeeded();
	await expect(amna).toBeVisible();
	await amna.click();
	await expect(amna).toHaveAttribute("aria-pressed", "true");
	await picker(page).getByRole("radio", { name: "Map Assistant" }).check();
	await expect(leaving).toHaveCount(0);
	await picker(page).getByRole("radio", { name: "Leak tracing" }).check();
	await expect(amna).toHaveAttribute("aria-pressed", "true");
});

test("folds open immediately in Frozen and smoothly in Live (FR-16)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/");
	const fold = page.locator("#experience details.s-fold").first();
	const summary = fold.locator("summary");

	const sampleHeights = () =>
		fold.evaluate(async (el) => {
			const samples: number[] = [];
			el.querySelector("summary")?.click();
			const start = performance.now();
			while (performance.now() - start < 450) {
				samples.push(Math.round(el.getBoundingClientRect().height));
				await new Promise(requestAnimationFrame);
			}
			samples.push(Math.round(el.getBoundingClientRect().height));
			return samples;
		});

	// Frozen: jumps immediately to the open height with no intermediate sizes.
	const frozenClosed = Math.round((await fold.boundingBox())?.height ?? 0);
	const frozenOpenSamples = await sampleHeights();
	const frozenOpen = frozenOpenSamples.at(-1) ?? 0;
	expect(frozenOpen).toBeGreaterThan(frozenClosed + 80);
	expect(new Set(frozenOpenSamples).size).toBe(1);
	await summary.click();
	expect(Math.round((await fold.boundingBox())?.height ?? 0)).toBe(
		frozenClosed,
	);

	// Live: ::details-content smoothly animates height when opening and closing.
	await goLive(page);
	await fold.scrollIntoViewIfNeeded();
	const closedHeight = Math.round((await fold.boundingBox())?.height ?? 0);
	const openSamples = await sampleHeights();
	const openHeight = openSamples.at(-1) ?? 0;
	expect(openHeight).toBeGreaterThan(closedHeight + 80);
	expect(
		openSamples.some((h) => h > closedHeight + 2 && h < openHeight - 2),
		`expected intermediate open heights, got ${openSamples.join(", ")}`,
	).toBe(true);

	const closeSamples = await sampleHeights();
	const reclosedHeight = closeSamples.at(-1) ?? 0;
	expect(Math.abs(reclosedHeight - closedHeight)).toBeLessThanOrEqual(1);
	expect(
		closeSamples.some((h) => h > closedHeight + 2 && h < openHeight - 2),
		`expected intermediate close heights, got ${closeSamples.join(", ")}`,
	).toBe(true);
});

for (const width of [390, 768, 1440]) {
	test(`section headings soften on view without hiding text or changing line breaks at ${width}px (FR-16)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto("/", { waitUntil: "networkidle" });
		await page.evaluate(() => document.fonts.ready);
		if (width < 768) {
			await page.getByRole("button", { name: "Live and theme" }).click();
		}
		await goLive(page);

		const snapshot = (sectionId: string) =>
			page.evaluate((id) => {
				const section = document.getElementById(id);
				if (!section) return null;
				const linesOf = (el: Element | null) => {
					if (!el) return null;
					const range = document.createRange();
					const byTop = new Map<number, string>();
					const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
					let node = walker.nextNode();
					while (node) {
						const text = node.textContent ?? "";
						for (let i = 0; i < text.length; i++) {
							if (!text[i] || /\s/.test(text[i])) continue;
							range.setStart(node, i);
							range.setEnd(node, i + 1);
							const rect = range.getClientRects()[0];
							if (!rect) continue;
							const key = Math.round(rect.top / 4);
							byTop.set(key, (byTop.get(key) ?? "") + text[i]);
						}
						node = walker.nextNode();
					}
					return [...byTop.values()];
				};
				const h2 = section.querySelector("h2.s-rule");
				const lead = section.querySelector(".deck, .display");
				const body = section.querySelector(".part__intro .intro, .contact");
				const styleOf = (el: Element | null) =>
					el ? getComputedStyle(el) : null;
				const bodyRect = body?.getBoundingClientRect();
				return {
					soft: section.getAttribute("data-soft"),
					h2Visibility: styleOf(h2)?.visibility,
					h2Opacity: styleOf(h2)?.opacity,
					h2Shrp: styleOf(h2)?.fontVariationSettings,
					leadVisibility: styleOf(lead)?.visibility,
					leadOpacity: styleOf(lead)?.opacity,
					leadShrp: styleOf(lead)?.fontVariationSettings,
					h2Lines: linesOf(h2),
					leadLines: linesOf(lead),
					leadHeight: lead
						? Math.round(lead.getBoundingClientRect().height)
						: null,
					bodyOffsetFromLead:
						bodyRect && lead
							? Math.round(bodyRect.top - lead.getBoundingClientRect().bottom)
							: null,
				};
			}, sectionId);

		// Below-the-fold sections start visible and sharp ("SHRP" 100) before scrolling.
		for (const id of ["servers", "experience", "contact"]) {
			const before = await snapshot(id);
			expect(before?.soft, `#${id} waiting`).toBe("waiting");
			expect(before?.h2Visibility, `#${id} h2 visible`).toBe("visible");
			expect(before?.h2Opacity, `#${id} h2 opacity`).toBe("1");
			expect(before?.h2Shrp, `#${id} h2 shrp`).toContain('"SHRP" 100');
			if (id !== "experience") {
				expect(before?.leadVisibility, `#${id} lead visible`).toBe("visible");
				expect(before?.leadOpacity, `#${id} lead opacity`).toBe("1");
				expect(before?.leadShrp, `#${id} lead shrp`).toContain('"SHRP" 100');
			}
		}

		// Scroll each section into view and confirm transition + stable line breaks & layout.
		for (const id of ["work", "servers", "experience", "contact"]) {
			const before = await snapshot(id);
			await page.locator(`#${id} h2.s-rule`).scrollIntoViewIfNeeded();
			await expect.poll(() => snapshot(id).then((s) => s?.soft)).toBe("done");
			if (id === "servers") {
				const started = await page.evaluate(() =>
					(
						document
							.getElementById("servers")
							?.querySelector("h2.s-rule")
							?.getAnimations() ?? []
					).some(
						(a) =>
							"transitionProperty" in a &&
							a.transitionProperty === "font-variation-settings",
					),
				);
				expect(started, "#servers h2 font-variation-settings transition").toBe(
					true,
				);
			}

			await expect
				.poll(() =>
					page.evaluate(
						(sectionId) =>
							document
								.getElementById(sectionId)
								?.querySelector("h2.s-rule")
								?.getAnimations()
								.filter((a) => a.playState === "running").length ?? 0,
						id,
					),
				)
				.toBe(0);

			const after = await snapshot(id);
			expect(after?.h2Shrp, `#${id} softened h2`).toContain('"SHRP" 0');
			expect(after?.h2Lines, `#${id} h2 lines`).toEqual(before?.h2Lines);
			if (id !== "experience") {
				expect(after?.leadShrp, `#${id} softened lead`).toContain('"SHRP" 0');
				expect(after?.leadLines, `#${id} lead lines`).toEqual(
					before?.leadLines,
				);
				expect(after?.leadHeight, `#${id} lead height`).toBe(
					before?.leadHeight,
				);
				expect(
					after?.bodyOffsetFromLead,
					`#${id} surrounding text offset`,
				).toBe(before?.bodyOffsetFromLead);
			}
		}
	});
}

test("servers demo auto-plays once on first view, rests, and does not replay (FR-16, NFR-02)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/");
	await goLive(page);

	// Wait briefly while still at top: servers demo must not have started off-screen.
	const servers = page.locator('[data-demo="servers"]');
	const said = servers.getByRole("status");
	await page.waitForTimeout(400);

	await servers.scrollIntoViewIfNeeded();
	await expect(said).toHaveText(
		/The address leads straight to the worker that runs it\./,
	);
	await expect(
		servers.locator('line[data-followed][data-link="visitors-worker2"]'),
	).toHaveCount(1);
	await expect(said).toHaveText(
		"The address leads straight to the worker that runs it. The control server is never in the way. That worker's own Traefik handles HTTPS and answers.",
		{ timeout: 5500 },
	);
	await expect(servers.locator("i")).toHaveCount(0);

	// Scrolling away and back must not replay it.
	await page.evaluate(() => scrollTo(0, 0));
	await page.waitForTimeout(200);
	await servers.scrollIntoViewIfNeeded();
	await page.waitForTimeout(300);
	await expect(said).toHaveText(
		"The address leads straight to the worker that runs it. The control server is never in the way. That worker's own Traefik handles HTTPS and answers.",
	);

	// Turning Live off and back on on the same page must not replay it either.
	await mode(page).click();
	await expect(mode(page)).not.toBeChecked();
	await settled(page);
	await goLive(page);
	await servers.scrollIntoViewIfNeeded();
	await page.waitForTimeout(400);
	await expect(said).toHaveText(
		"Pick something to follow, or press a server to switch it off.",
	);
	await expect(servers.locator("line[data-followed]")).toHaveCount(0);
});

test("servers demo auto-play does not interrupt a visitor who already interacted (FR-16)", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.addInitScript(() => localStorage.setItem("mode", "live"));
	await page.goto("/");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "live");

	const servers = page.locator('[data-demo="servers"]');
	const control = servers.getByRole("switch", { name: "Control server" });
	const said = servers.getByRole("status");

	// Scroll to just above the map threshold (< 20% of the 500px map visible), so Control server is clickable.
	await page.locator("#work").scrollIntoViewIfNeeded();
	await expect(control).toBeAttached();
	await page.evaluate(() => {
		const map = document.querySelector('#servers [class*="_map_"]');
		if (!map) throw new Error("No server map");
		const rect = map.getBoundingClientRect();
		scrollTo(0, scrollY + rect.top - innerHeight + 70);
	});
	await control.click({ force: true });
	const expected =
		"The control server is off. Every bot and site keeps running. I just cannot deploy until it is back.";
	await expect(said).toHaveText(expected);

	await servers.scrollIntoViewIfNeeded();
	await page.waitForTimeout(1000);
	await expect(said).toHaveText(expected);
	await expect(control).not.toBeChecked();
});

test("reduced motion keeps every home change immediate and skips server auto-play (NFR-03)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/");

	await picker(page).getByRole("radio", { name: "Prize draw" }).check();
	await expectMarkerOnChecked(page, "reduced motion Frozen");
	const fold = page.locator("#experience details.s-fold").first();
	await fold.locator("summary").click();
	await fold.locator("summary").click();
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

	await goLive(page);
	await picker(page).getByRole("radio", { name: "Map Assistant" }).check();
	await expect(page.locator(".s-picker__panel[data-leaving]")).toHaveCount(0);
	await fold.locator("summary").click();
	await page.locator("#servers").scrollIntoViewIfNeeded();
	await page.locator("#contact").scrollIntoViewIfNeeded();
	await page.waitForTimeout(400);
	await expect(
		page.locator('[data-demo="servers"]').getByRole("status"),
	).toHaveText("Pick something to follow, or press a server to switch it off.");
	expect(
		await page
			.locator("#contact h2.s-rule")
			.evaluate((el) => getComputedStyle(el).fontVariationSettings),
	).toContain('"SHRP" 0');
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

	// Switching to reduced motion mid-Live softens waiting headings, and switching back resumes observation.
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.evaluate(() => localStorage.clear());
	await page.goto("/");
	await goLive(page);
	expect(await page.locator("#contact").getAttribute("data-soft")).toBe(
		"waiting",
	);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect
		.poll(() => page.locator("#contact").getAttribute("data-soft"))
		.toBeNull();
	expect(
		await page
			.locator("#contact h2.s-rule")
			.evaluate((el) => getComputedStyle(el).fontVariationSettings),
	).toContain('"SHRP" 0');
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await expect
		.poll(() => page.locator("#contact").getAttribute("data-soft"))
		.toBe("waiting");
	await page.locator("#contact h2.s-rule").scrollIntoViewIfNeeded();
	await expect
		.poll(() => page.locator("#contact").getAttribute("data-soft"))
		.toBe("done");

	// Starting Live under reduced motion and then enabling motion sets up softening for off-screen headings.
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.evaluate(() => localStorage.clear());
	await page.goto("/");
	await goLive(page);
	expect(await page.locator("#contact").getAttribute("data-soft")).toBeNull();
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await expect
		.poll(() => page.locator("#contact").getAttribute("data-soft"))
		.toBe("waiting");
	await page.locator("#contact h2.s-rule").scrollIntoViewIfNeeded();
	await expect
		.poll(() => page.locator("#contact").getAttribute("data-soft"))
		.toBe("done");
});

test("Frozen script budget stays at or below 10 KB compressed with marker.ts (NFR-01)", async ({
	page,
}) => {
	const scripts: string[] = [];
	page.on("request", (request) => {
		if (request.resourceType() === "script") scripts.push(request.url());
	});
	await page.goto("/", { waitUntil: "networkidle" });
	expect(scripts.filter((url) => !isFrozenScript(url))).toEqual([]);
	const bodies = await Promise.all(
		scripts.map(async (url) => (await page.request.get(url)).text()),
	);
	const gzipped = bodies.reduce((sum, body) => sum + gzipSync(body).length, 0);
	expect(gzipped).toBeLessThanOrEqual(10_240);
});

test.describe("without JavaScript (FR-02)", () => {
	test.use({ javaScriptEnabled: false });

	test("uses native underline without sliding marker and keeps folds usable", async ({
		page,
	}) => {
		await page.goto("/");
		await expect(marker(page)).toHaveCount(0);
		await expect(
			page.locator(".s-index .s-picker__names :checked + span.choice"),
		).toHaveCSS("text-decoration-line", "underline");
		await expect(
			page.locator(".s-index .s-picker__names label:has(:checked) i.folio"),
		).toHaveCSS("text-decoration-line", "none");
		const fold = page.locator("#experience details.s-fold").first();
		await fold.locator("summary").click();
		await expect(fold).toHaveAttribute("open");
	});
});
