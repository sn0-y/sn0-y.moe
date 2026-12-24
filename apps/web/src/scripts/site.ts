// The only script a Frozen page loads, with the others in this folder. It runs the two switches and loads Live when asked.
import { Cancelled, change } from "./change";
import { mend, startLean } from "./emblem";
import { startMarker } from "./marker";
import { startMenu } from "./menu";
import { startPresses } from "./press";

type LiveModule = typeof import("../live");

const root = document.documentElement;
const device = matchMedia("(prefers-color-scheme: dark)");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const themeSwitch = document.querySelector<HTMLButtonElement>(".s-theme");
const modeSwitch = document.querySelector<HTMLButtonElement>(".s-switch");
const controls = document.querySelector<HTMLElement>(".s-controls");
const controlsButton =
	controls?.querySelector<HTMLElement>(".s-controls__open");

const FAILED = "live-failed";
const LIMIT = 20_000;
const ERROR_TEXT = "Live couldn't load. Check your connection and try again.";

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
		// Storage is blocked.
	}
}

const wakeEmblem = startLean();
let chosen = savedTheme();
let live = false;
let wanted = false;
let running = false;
let loading = false;
let stopLive: (() => void) | undefined;
let cancelLoad: (() => void) | undefined;
let cancelResume: (() => void) | undefined;
type FocusAfter = "none" | "demo" | "mode";

let pendingFrom: Element | null = controls;
let pendingControl: Element | null = controls;
let pendingFocusAfter: FocusAfter = "none";

const isDark = () => (chosen ? chosen === "dark" : device.matches);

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
	wakeEmblem();
}

function turnOff(): void {
	if (stopLive) mend(stopLive);
	stopLive = undefined;
	live = false;
	paint();
}

function showError(control: Element | null, error: unknown): void {
	console.error(error);
	setFailed(true);
	const note = control?.querySelector(":scope > [role=status]");
	if (note) note.textContent = ERROR_TEXT;
}

function focusDemoOf(control: Element | null): void {
	const demo = control?.querySelector<HTMLElement>("[data-demo]");
	if (!demo) return;
	demo.tabIndex = -1;
	demo.focus({ preventScroll: true });
	demo.addEventListener("blur", () => demo.removeAttribute("tabindex"), {
		once: true,
	});
}

function focusModeControl(): void {
	const target =
		modeSwitch && modeSwitch.getClientRects().length > 0
			? modeSwitch
			: controlsButton;
	target?.focus({ preventScroll: true });
}

function timeout(ms: number): { promise: Promise<never>; clear: () => void } {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const promise = new Promise<never>((_, reject) => {
		timer = setTimeout(() => reject(new Error("Live took too long.")), ms);
	});
	return { promise, clear: () => clearTimeout(timer) };
}

async function thaw(
	from: Element | null,
	control: Element | null,
	focusAfter: FocusAfter,
): Promise<void> {
	for (const note of document.querySelectorAll(
		"[data-live-control] > [role=status]",
	)) {
		note.textContent = "";
	}
	loading = true;
	let dropped = false;
	let mod: LiveModule | undefined;
	const limit = timeout(LIMIT);
	const load = Promise.race([
		import("../live").then(async (m) => {
			if (dropped) return m;
			mod = m;
			await m.prepare();
			if (dropped) m.forget();
			return m;
		}),
		limit.promise,
	]);
	try {
		await change({
			from,
			load,
			onLoaded: () => {
				loading = false;
			},
			onLoading: (cancel) => {
				cancelLoad = cancel;
			},
			apply(m) {
				live = true;
				paint();
				const animate =
					!calm.matches && typeof document.startViewTransition === "function";
				stopLive = m.start(animate ? 1600 : 0);
				save("mode", "live");
				setFailed(false);
				if (focusAfter === "demo") focusDemoOf(control);
				else if (focusAfter === "mode") focusModeControl();
			},
		});
	} catch (error) {
		dropped = true;
		mod?.forget();
		turnOff();
		wanted = false;
		if (!(error instanceof Cancelled)) showError(control, error);
	} finally {
		limit.clear();
		loading = false;
		cancelLoad = undefined;
	}
}

async function freeze(from: Element | null): Promise<void> {
	await change({
		from,
		apply() {
			turnOff();
			save("mode", "frozen");
		},
	});
}

async function sync(): Promise<void> {
	running = true;
	try {
		while (wanted !== live) {
			const from = pendingFrom;
			const control = pendingControl;
			const focusAfter = pendingFocusAfter;
			if (wanted) await thaw(from, control, focusAfter);
			else await freeze(from);
		}
	} finally {
		running = false;
	}
}

function requestMode(
	next: boolean,
	from: Element | null,
	control: Element | null = controls,
	focusAfter: FocusAfter = "none",
): void {
	// A change plays to the end, so what is asked for during one is dropped.
	if (running) return;
	wanted = next;
	pendingFrom = from;
	pendingControl = control;
	pendingFocusAfter = focusAfter;
	if (!next) cancelResume?.();
	void sync();
	// The emblem has begun to turn, so it stands up straight.
	wakeEmblem();
}

/** Live was saved on an earlier visit: keep Live colours from first paint, with no loading screen. */
async function resumeLive(): Promise<void> {
	if (
		saved("mode") !== "live" ||
		hasFailed() ||
		live ||
		running ||
		cancelResume
	)
		return;
	live = true;
	wanted = true;
	paint();
	let cancelled = false;
	const limit = timeout(LIMIT);
	const cancel = new Promise<never>((_, reject) => {
		cancelResume = () => {
			cancelled = true;
			reject(new Cancelled());
		};
	});
	try {
		const m = await Promise.race([import("../live"), limit.promise, cancel]);
		if (cancelled || !live) return;
		stopLive = m.start(0);
		setFailed(false);
	} catch (error) {
		if (!cancelled) {
			turnOff();
			wanted = false;
			showError(controls, error);
		}
	} finally {
		limit.clear();
		cancelResume = undefined;
	}
}

function openControls(open: boolean): void {
	controlsButton?.setAttribute("aria-expanded", String(open));
	const note = controls?.querySelector(":scope > [role=status]");
	if (note) note.textContent = "";
}

themeSwitch?.addEventListener("click", () => {
	void change({
		from: themeSwitch,
		theme: true,
		apply() {
			chosen = isDark() ? "light" : "dark";
			save("theme", chosen);
			paint();
		},
	});
});
device.addEventListener("change", paint);

modeSwitch?.addEventListener("click", () => requestMode(!wanted, modeSwitch));
document.querySelector(".s-shards")?.addEventListener("click", (event) => {
	if (!wanted) requestMode(true, event.currentTarget as Element);
});
for (const button of document.querySelectorAll<HTMLButtonElement>(
	"[data-break-ice]",
)) {
	button.addEventListener("click", () => {
		if (wanted) return;
		const emblem = document.querySelector(".hero .s-shards");
		requestMode(
			true,
			emblem ?? button,
			button.closest("[data-live-control]"),
			"mode",
		);
	});
}
for (const link of document.querySelectorAll<HTMLElement>("[data-go-live]")) {
	link.addEventListener("click", () =>
		requestMode(true, link, link.closest("[data-live-control]"), "demo"),
	);
}

controlsButton?.addEventListener("click", () =>
	openControls(controlsButton.getAttribute("aria-expanded") !== "true"),
);
for (const event of ["pointerdown", "focusin"]) {
	document.addEventListener(event, ({ target }) => {
		if (!loading && !controls?.contains(target as Node)) openControls(false);
	});
}
document.addEventListener("keydown", (event) => {
	if (event.key !== "Escape" || loading) return;
	const inside = document.activeElement?.closest("#controls");
	openControls(false);
	if (inside) controlsButton?.focus();
});

window.addEventListener("pageshow", (event) => {
	if (!event.persisted) return;
	chosen = savedTheme() ?? chosen;
	paint();
	if (saved("mode") === "frozen") {
		wanted = false;
		cancelResume?.();
		cancelLoad?.();
		turnOff();
	} else {
		void resumeLive();
	}
});

// Keeps the room of a scrollbar that takes space, so the page doesn't move sideways when a change locks it. Set
// as soon as there is one, not in the stylesheet or during the change: those would narrow every page, or move it by
// a pixel.
new ResizeObserver(() => {
	if (innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
}).observe(root);
paint();
if (controls) controls.hidden = false;
(window as { __sn0yReady?: boolean }).__sn0yReady = true;
void resumeLive();
startMenu();
startPresses();

for (const names of document.querySelectorAll<HTMLElement>(
	".s-index .s-picker__names, .steps .s-picker__names",
)) {
	startMarker(names);
}

for (const link of document.querySelectorAll<HTMLAnchorElement>(
	"[data-pick]",
)) {
	const choice = document.querySelector<HTMLInputElement>(
		`#p-${link.dataset.pick}`,
	);
	if (!choice) continue;
	link.href = "#work";
	link.addEventListener("click", () => {
		if (!choice.checked) {
			choice.checked = true;
			choice.dispatchEvent(new Event("change", { bubbles: true }));
		}
	});
}
