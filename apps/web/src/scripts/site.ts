// The only script a Frozen page loads. It runs the two switches and loads Live when a visitor asks for it.
const root = document.documentElement;
const device = matchMedia("(prefers-color-scheme: dark)");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const themeSwitch = document.querySelector<HTMLButtonElement>(".s-theme");
const modeSwitch = document.querySelector<HTMLButtonElement>(".s-switch");
const controls = document.querySelector<HTMLElement>(".s-controls");
const controlsButton =
	controls?.querySelector<HTMLElement>(".s-controls__open");

function saved(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function save(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		// Storage is blocked: the choice lasts for this page.
	}
}

function savedTheme(): "light" | "dark" | null {
	const value = saved("theme");
	return value === "light" || value === "dark" ? value : null;
}

// Kept here as well as in storage, so the choice lasts for this page when storage is blocked.
let chosen = savedTheme();
let live = false;

function isDark(): boolean {
	return chosen ? chosen === "dark" : device.matches;
}

function paint(): void {
	const mode = live ? "live" : "frozen";
	root.dataset.theme = isDark() ? `${mode}-dark` : mode;
	themeSwitch?.setAttribute("aria-checked", String(isDark()));
	modeSwitch?.setAttribute("aria-checked", String(live));
	for (const el of document.querySelectorAll<HTMLElement>(
		"[data-frozen-only]",
	)) {
		el.hidden = live;
	}
}

themeSwitch?.addEventListener("click", () => {
	chosen = isDark() ? "light" : "dark";
	save("theme", chosen);
	paint();
});

device.addEventListener("change", paint);

/** One turn of the emblem and a little more, so a fast connection doesn't flash it. */
const TURN = 1_300;
/** How long the loading screen may cover the page before Live counts as failed. */
const LIMIT = 20_000;
/** `--duration-thaw`: the loading screen clears. */
const THAW = 450;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Covers the page with the turning emblem, for the keyboard too. Returns a function that clears it. */
function showLoading(): () => void {
	const template = document.querySelector<HTMLTemplateElement>("#loading");
	const screen = template?.content.firstElementChild?.cloneNode(true) as
		| HTMLElement
		| undefined;
	if (!screen) return () => {};
	const behind = document.querySelectorAll<HTMLElement>("body > *");
	const focused = document.activeElement as HTMLElement | null;
	document.body.append(screen);
	screen.tabIndex = -1;
	screen.focus({ preventScroll: true });
	for (const el of behind) el.inert = true;
	return () => {
		for (const el of behind) el.inert = false;
		focused?.focus({ preventScroll: true });
		screen.dataset.done = "";
		setTimeout(() => screen.remove(), calm.matches ? 0 : THAW);
	};
}

// A failed load isn't tried again on every page, because each time the loading screen covers it.
const FAILED = "live-failed";
function hasFailed(): boolean {
	try {
		return sessionStorage.getItem(FAILED) !== null;
	} catch {
		return false;
	}
}
function setFailed(failed: boolean): void {
	try {
		if (failed) sessionStorage.setItem(FAILED, "");
		else sessionStorage.removeItem(FAILED);
	} catch {
		// Storage is blocked. Then no choice is saved either, and nothing loads on its own.
	}
}

/** While Live loads, this gives up on it. */
let cancelLoad: (() => void) | undefined;
let stopLive: (() => void) | undefined;

/** Turns Live on. If that fails, the message goes next to `used`, the control the visitor used. */
async function goLive(used: Element | null = controls): Promise<void> {
	if (cancelLoad || live) return;
	let cancelled = false;
	const cancel = new Promise<never>((_, reject) => {
		cancelLoad = () => {
			cancelled = true;
			reject(new Error("Live was cancelled."));
		};
	});
	for (const note of document.querySelectorAll(
		"[data-live-control] > [role=status]",
	)) {
		note.textContent = "";
	}
	const clearLoading = showLoading();
	try {
		const [{ start }] = await Promise.race([
			Promise.all([import("../live"), wait(calm.matches ? 0 : TURN)]),
			wait(LIMIT).then(() => {
				throw new Error("Live took too long to load.");
			}),
			cancel,
		]);
		// First, because what starts reads the colours of the theme.
		live = true;
		paint();
		stopLive = start();
		save("mode", "live");
		setFailed(false);
	} catch (error) {
		live = false;
		paint();
		if (!cancelled) {
			console.error(error);
			setFailed(true);
			const note = used?.querySelector(":scope > [role=status]");
			if (note) {
				note.textContent =
					"Live couldn't load. Check your connection and try again.";
			}
		}
	}
	// In this order: giving the focus back must not count as the visitor moving on, which clears the message.
	clearLoading();
	cancelLoad = undefined;
}

/** Goes Live because of a saved choice, without the visitor asking for it here. */
function resumeLive(): void {
	if (saved("mode") === "live" && !hasFailed()) goLive();
}

function freeze(): void {
	cancelLoad?.();
	if (!live) return;
	live = false;
	stopLive?.();
	stopLive = undefined;
	paint();
	save("mode", "frozen");
}

modeSwitch?.addEventListener("click", () => {
	if (live) freeze();
	else goLive();
});

document
	.querySelector(".s-shards")
	?.addEventListener("click", () => void goLive());

for (const link of document.querySelectorAll<HTMLElement>("[data-go-live]")) {
	link.addEventListener("click", async () => {
		const control = link.closest("[data-live-control]");
		await goLive(control);
		if (!live) return;
		// The link is gone now, so a keyboard carries on from the demo instead of the top of the page.
		const demo = control?.querySelector<HTMLElement>("[data-demo]");
		if (!demo) return;
		demo.tabIndex = -1;
		demo.focus({ preventScroll: true });
		demo.addEventListener("blur", () => demo.removeAttribute("tabindex"), {
			once: true,
		});
	});
}

/** Shows or hides the switches where they are behind one icon, and clears the message under them. */
function openControls(open: boolean): void {
	controlsButton?.setAttribute("aria-expanded", String(open));
	const note = controls?.querySelector(":scope > [role=status]");
	if (note) note.textContent = "";
}

controlsButton?.addEventListener("click", () => {
	openControls(controlsButton.getAttribute("aria-expanded") !== "true");
});

// They cover the navigation while they are open, so they close when the visitor goes anywhere else.
// Not while Live loads: the focus has to come back to the switch.
for (const event of ["pointerdown", "focusin"]) {
	document.addEventListener(event, ({ target }) => {
		if (!cancelLoad && !controls?.contains(target as Node)) openControls(false);
	});
}
document.addEventListener("keydown", (event) => {
	if (event.key !== "Escape" || cancelLoad) return;
	const inside = document.activeElement?.closest("#controls");
	openControls(false);
	// Where the icon isn't shown, this does nothing and the focus stays on the switch.
	if (inside) controlsButton?.focus();
});

// The back button can restore a page from before a choice was changed on another one.
window.addEventListener("pageshow", (event) => {
	if (!event.persisted) return;
	chosen = savedTheme() ?? chosen;
	paint();
	if (saved("mode") === "frozen") freeze();
	else resumeLive();
});

paint();
if (controls) controls.hidden = false;
resumeLive();

// A project named under a role leads to its page. Here that project is already on the page, so show it in Work.
for (const link of document.querySelectorAll<HTMLAnchorElement>(
	"[data-pick]",
)) {
	const choice = document.querySelector<HTMLInputElement>(
		`#p-${link.dataset.pick}`,
	);
	if (!choice) continue;
	link.href = "#work";
	link.addEventListener("click", () => {
		choice.checked = true;
	});
}
