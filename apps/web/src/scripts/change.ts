// The change between Frozen and Live in both directions: the emblem turns once while the other mode spreads
// behind a soft gradient edge, from the control that was used. Light and dark change the same way, but shorter, with
// a narrower edge and without the emblem.
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const INPUT = [
	"pointerdown",
	"mousedown",
	"click",
	"auxclick",
	"keydown",
	"wheel",
	"touchmove",
] as const;
const LIFT = ["pointerup", "pointercancel", "keyup"] as const;
/** Keys that belong to the browser or the system, not to the page. */
const DEVICE_KEYS = /^(F\d|Audio|Browser|Launch|Media)/;
/** How long Live may load before Cancel shows, in ms. */
const PATIENCE = 1000;

export class Cancelled extends Error {
	constructor() {
		super("Live was cancelled.");
	}
}

export interface ChangeOptions<T> {
	from: Element | null;
	/** Between light and dark, not between Frozen and Live. */
	theme?: boolean;
	load?: Promise<T>;
	apply: (loaded: T) => void;
	onLoaded?: () => void;
	/** Gets what gives up on `load`. */
	onLoading?: (cancel: () => void) => void;
}

type EmblemTurn = {
	settle: () => void;
	stop: (now: boolean) => void;
};

let turnId = 0;
/** Tells the browser's layers where the edge starts and how far it goes. */
let edge: CSSStyleSheet | undefined;

const LISTENING = { capture: true, passive: false } as const;
const HELD = ["click", "keydown", "keyup", "pointerdown"] as const;

function block(event: Event): void {
	if (event.cancelable) event.preventDefault();
	event.stopImmediatePropagation();
}

/** Drops what is left of a press or a key that began during the change, until the next one. */
function dropHeld(): void {
	const drop = (event: Event) => {
		const repeats = event instanceof KeyboardEvent && event.repeat;
		if (event.type === "click" || repeats) block(event);
		else for (const name of HELD) removeEventListener(name, drop, LISTENING);
	};
	for (const name of HELD) addEventListener(name, drop, LISTENING);
}

/** Holds the page still and drops what the visitor does, until the returned function is called. */
function hold(isLoading: () => boolean): () => void {
	let held = false;
	const lift = () => {
		held = false;
	};
	const drop = (event: Event) => {
		if (event.type === "pointerdown" || event.type === "keydown") held = true;
		const { target } = event;
		if (target instanceof Element && target.closest(".s-cancel")) return;
		if (event instanceof KeyboardEvent) {
			const { key } = event;
			if (event.ctrlKey || event.metaKey || event.altKey) return;
			if (DEVICE_KEYS.test(key)) return;
			// Escape cancels the load. Tab reaches only Cancel, because the rest of the page is inert.
			if (isLoading() && (key === "Escape" || key === "Tab")) return;
		}
		// Zooming.
		if (event instanceof WheelEvent && event.ctrlKey) return;
		if (event.type === "touchmove" && (event as TouchEvent).touches.length > 1)
			return;
		block(event);
	};
	for (const name of INPUT) addEventListener(name, drop, LISTENING);
	for (const name of LIFT) addEventListener(name, lift, LISTENING);
	// site.ts keeps the room of the scrollbar, so nothing moves sideways.
	root.style.overflow = "hidden";
	// Stops a smooth scroll that is already on its way.
	scrollTo({ top: scrollY, behavior: "instant" });
	return () => {
		for (const name of INPUT) removeEventListener(name, drop, LISTENING);
		for (const name of LIFT) removeEventListener(name, lift, LISTENING);
		if (held) dropHeld();
		root.style.removeProperty("overflow");
	};
}

/** Ends the turning after a whole turn, with enough of one left to go with the change. */
function lastTurn(svg: SVGSVGElement | null): Promise<void> | undefined {
	const turn = svg
		?.getAnimations()
		.find((a) => "animationName" in a && a.animationName === "s-turn");
	if (!turn) return;
	const timing = turn.effect?.getTiming();
	const duration = typeof timing?.duration === "number" ? timing.duration : 0;
	const now = typeof turn.currentTime === "number" ? turn.currentTime : 0;
	if (duration > 0) {
		turn.effect?.updateTiming({
			iterations: Math.ceil((now + duration * 0.7) / duration),
		});
	}
	return turn.finished.then(
		() => {},
		() => {},
	);
}

/** The emblem that turns: the one on the first screen while it is in view, otherwise one over the page. */
function turnEmblem(): EmblemTurn | undefined {
	if (calm.matches) return;
	const own = document.querySelector<HTMLElement>(".hero .s-shards");
	const box = own?.getBoundingClientRect();
	if (
		own &&
		box &&
		box.width > 0 &&
		box.top > -box.height / 2 &&
		box.bottom < innerHeight + box.height / 2
	) {
		const id = ++turnId;
		own.dataset.turning = "";
		let turned: Promise<void> | undefined;
		let settled = false;
		const end = () => {
			if (id === turnId) delete own.dataset.turning;
		};
		return {
			settle() {
				turned = lastTurn(own.querySelector("svg"))?.then(() => {
					settled = true;
				});
			},
			stop(now) {
				if (now || calm.matches || !turned || settled) end();
				else void turned.then(end);
			},
		};
	}
	const svg =
		document.querySelector<HTMLTemplateElement>("#mode-emblem")?.content
			.firstElementChild;
	if (!svg) return;
	const screen = document.createElement("div");
	screen.className = "s-turning";
	screen.append(svg.cloneNode(true));
	document.body.append(screen);
	let fade: ReturnType<typeof setTimeout> | undefined;
	// Fade first, remove after: removing a view-transition participant drops the whole change.
	return {
		settle() {
			fade = setTimeout(() => {
				screen.dataset.done = "";
			}, 820);
		},
		stop() {
			clearTimeout(fade);
			screen.remove();
		},
	};
}

/** Lets the browser move the page with its content again. */
const follow = () => root.style.removeProperty("overflow-anchor");

/** Plays to the end once `load` has arrived. With reduced motion it is immediate and holds nothing. */
export async function change<T>(options: ChangeOptions<T>): Promise<void> {
	let loading = Boolean(options.load);
	// A demo can be taller or shorter than its still, and Firefox would scroll to make up for it.
	if (!options.theme) {
		removeEventListener("scroll", follow);
		root.style.setProperty("overflow-anchor", "none");
	}
	const release = calm.matches ? () => {} : hold(() => loading);
	try {
		await play({
			...options,
			onLoaded() {
				loading = false;
				options.onLoaded?.();
			},
		});
	} finally {
		release();
		// Live didn't load, so nothing on the page was replaced.
		if (loading) follow();
		// Not yet: some demos are drawn just after the change.
		else if (!options.theme) addEventListener("scroll", follow, { once: true });
	}
}

async function play<T>({
	from,
	theme = false,
	load,
	apply,
	onLoaded,
	onLoading,
}: ChangeOptions<T>): Promise<void> {
	const behind = load
		? [...document.querySelectorAll<HTMLElement>("body > *")].filter(
				(el) => !el.inert,
			)
		: [];
	const focused = document.activeElement as HTMLElement | null;
	const emblem = theme ? undefined : turnEmblem();
	let onEscape: ((event: KeyboardEvent) => void) | undefined;

	let loaded: T | undefined;
	try {
		if (load) {
			const status = document.createElement("p");
			status.className = "vh";
			status.setAttribute("role", "status");
			status.tabIndex = -1;
			status.textContent = "Loading the live version";
			document.body.append(status);
			for (const el of behind) el.inert = true;
			status.focus({ preventScroll: true });
			const button = document.createElement("button");
			button.type = "button";
			button.className = "s-button s-button--quiet s-cancel";
			button.textContent = "Cancel";
			const slow = setTimeout(() => document.body.append(button), PATIENCE);
			const cancelled = new Promise<never>((_, reject) => {
				const cancel = () => reject(new Cancelled());
				onLoading?.(cancel);
				button.addEventListener("click", cancel);
				onEscape = (event) => {
					if (event.key === "Escape") cancel();
				};
				document.addEventListener("keydown", onEscape);
			});
			try {
				loaded = await Promise.race([load, cancelled]);
			} finally {
				if (onEscape) document.removeEventListener("keydown", onEscape);
				clearTimeout(slow);
				button.remove();
				status.remove();
				for (const el of behind) el.inert = false;
				focused?.focus({ preventScroll: true });
			}
			onLoaded?.();
		}
	} catch (error) {
		emblem?.stop(true);
		throw error;
	}

	const animate =
		!calm.matches && typeof document.startViewTransition === "function";
	if (!animate) {
		emblem?.stop(true);
		apply(loaded as T);
		return;
	}

	// Let the emblem visibly begin turning before the gradient edge spreads.
	if (!theme) await new Promise<void>((done) => setTimeout(done, 120));

	const box = from?.getBoundingClientRect();
	const x = box?.width ? box.left + box.width / 2 : innerWidth / 2;
	const y = box?.height ? box.top + box.height / 2 : innerHeight / 2;
	// All of the ring's light has to pass the farthest corner. It begins at this part of its radius.
	const inner = theme ? 0.6 : 0.46;
	const reach =
		Math.hypot(
			Math.max(Math.abs(x), Math.abs(innerWidth - x)),
			Math.max(Math.abs(y), Math.abs(innerHeight - y)),
		) / inner;
	if (!edge) {
		edge = new CSSStyleSheet();
		document.adoptedStyleSheets.push(edge);
	}
	// Not on the root: the whole page would inherit them, and be styled again at the start and at the end.
	edge.replaceSync(
		`::view-transition{--from-x:${x}px;--from-y:${y}px;--reach:${reach}px;--grow:${reach / 256}}`,
	);
	const seam = document.createElement("div");
	seam.className = "s-seam";
	root.classList.add("s-changing");
	root.classList.toggle("s-changing--theme", theme);

	let applied = false;
	let error: unknown;
	const moving = document.startViewTransition(() => {
		try {
			applied = true;
			apply(loaded as T);
		} catch (e) {
			error = e;
			moving.skipTransition();
		}
		document.body.append(seam);
	});
	emblem?.settle();
	try {
		await moving.finished;
	} catch {
		// The browser dropped the transition, for example in a hidden tab.
	} finally {
		seam.remove();
		root.classList.remove("s-changing", "s-changing--theme");
		emblem?.stop(Boolean(error));
	}
	if (!applied && !error) apply(loaded as T);
	if (error) throw error;
}
