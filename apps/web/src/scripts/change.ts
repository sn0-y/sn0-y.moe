// The change between Frozen and Live in both directions: the emblem turns once while the other mode spreads
// behind a soft gradient edge, from the control that was used.
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const EARLY = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
const VARS = ["--from-x", "--from-y", "--reach", "--grow"] as const;

export class Cancelled extends Error {
	constructor() {
		super("Live was cancelled.");
	}
}

export interface ChangeControls {
	cancelLoad: () => void;
	finishEarly: () => void;
}

export interface ChangeOptions<T> {
	from: Element | null;
	load?: Promise<T>;
	apply: (loaded: T) => void;
	onLoaded?: () => void;
	onControl?: (controls: ChangeControls) => void;
}

type EmblemTurn = {
	settle: () => void;
	stop: (now: boolean) => void;
};

let turnId = 0;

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

export async function change<T>({
	from,
	load,
	apply,
	onLoaded,
	onControl,
}: ChangeOptions<T>): Promise<void> {
	const behind = load
		? [...document.querySelectorAll<HTMLElement>("body > *")].filter(
				(el) => !el.inert,
			)
		: [];
	const focused = document.activeElement as HTMLElement | null;
	const emblem = turnEmblem();
	let onEscape: ((event: KeyboardEvent) => void) | undefined;
	let cancelLoad = () => {};
	let beat: ReturnType<typeof setTimeout> | undefined;
	let early = false;
	let finishBeat = () => {};
	let moving: ViewTransition | undefined;
	const finishEarly = () => {
		early = true;
		clearTimeout(beat);
		finishBeat();
		moving?.skipTransition();
	};
	onControl?.({
		cancelLoad: () => cancelLoad(),
		finishEarly,
	});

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
			const cancelled = new Promise<never>((_, reject) => {
				cancelLoad = () => reject(new Cancelled());
				onEscape = (event) => {
					if (event.key === "Escape") cancelLoad();
				};
				document.addEventListener("keydown", onEscape);
			});
			try {
				loaded = await Promise.race([load, cancelled]);
			} finally {
				if (onEscape) document.removeEventListener("keydown", onEscape);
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

	const finish = (event: Event) => {
		if ("repeat" in event && event.repeat) return;
		finishEarly();
	};
	for (const name of EARLY) {
		document.addEventListener(name, finish, { capture: true, passive: true });
	}
	const unlisten = () => {
		for (const name of EARLY) {
			document.removeEventListener(name, finish, { capture: true });
		}
	};

	// Let the emblem visibly begin turning before the gradient edge spreads.
	await new Promise<void>((done) => {
		finishBeat = done;
		beat = setTimeout(done, 120);
	});
	if (early) {
		unlisten();
		emblem?.stop(true);
		apply(loaded as T);
		return;
	}

	const box = from?.getBoundingClientRect();
	const x = box?.width ? box.left + box.width / 2 : innerWidth / 2;
	const y = box?.height ? box.top + box.height / 2 : innerHeight / 2;
	const reach =
		Math.hypot(
			Math.max(Math.abs(x), Math.abs(innerWidth - x)),
			Math.max(Math.abs(y), Math.abs(innerHeight - y)),
		) / 0.46;
	root.style.setProperty("--from-x", `${x}px`);
	root.style.setProperty("--from-y", `${y}px`);
	root.style.setProperty("--reach", `${reach}px`);
	root.style.setProperty("--grow", String(reach / 256));
	const seam = document.createElement("div");
	seam.className = "s-seam";
	root.classList.add("s-changing");

	let applied = false;
	let error: unknown;
	moving = document.startViewTransition(() => {
		try {
			applied = true;
			apply(loaded as T);
		} catch (e) {
			error = e;
			moving?.skipTransition();
		}
		document.body.append(seam);
	});
	if (early) moving.skipTransition();
	emblem?.settle();
	try {
		await moving.finished;
	} catch {
		// Transition was skipped or aborted.
	} finally {
		unlisten();
		seam.remove();
		root.classList.remove("s-changing");
		for (const name of VARS) root.style.removeProperty(name);
		emblem?.stop(early || Boolean(error));
	}
	if (!applied && !error) apply(loaded as T);
	if (error) throw error;
}
