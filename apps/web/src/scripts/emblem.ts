// The emblem in Frozen: it drifts when the page opens and leans as one piece when the pointer, a finger or the
// scrolling moves, then rests. The glint is CSS. In Live, live/first-screen moves its pieces instead.
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const own = document.querySelector<HTMLElement>(".hero .s-shards");

const FRAME = 1000 / 60;
/** How long it drifts by itself, in ms. With the time to settle and the glints it stays under 5 seconds (NFR-02). */
const DRIFT = 3600;

/** Degrees to the side, up and round, and pixels down. */
const KEYS = ["x", "y", "r", "d"] as const;
const zero = () => ({ x: 0, y: 0, r: 0, d: 0 });

/**
 * Starts the emblem, and returns a function that looks at it again after the mode changes. One spring does all of
 * it, so whatever the emblem was doing, it eases back to straight while it turns.
 */
export function startLean(): () => void {
	const el = own?.querySelector<HTMLElement>(".s-lean");
	const screen = own?.closest<HTMLElement>(".hero");
	if (!own || !el || !screen) return () => {};
	const at = zero();
	const to = zero();
	const speed = zero();
	let frame = 0;
	let last = 0;
	let began: number | undefined;
	let seen = false;
	let top = scrollY;

	const frozen = () =>
		root.dataset.theme?.startsWith("frozen") && !("turning" in own.dataset);

	function step(now: number): void {
		// A slow frame counts as two at most, so nothing jumps while Live loads or after a hidden tab.
		const dt = last ? Math.min(2, (now - last) / FRAME) : 1;
		last = now;
		frame = 0;
		if (frozen()) {
			if (began === undefined) {
				began = now;
				own?.setAttribute("data-glint", "");
			}
		} else {
			began = Number.NEGATIVE_INFINITY;
			Object.assign(to, zero());
		}
		const drift = Math.min(1, (now - began) / DRIFT);
		const sway = Math.sin(drift * 2 * Math.PI) * (1 - drift);
		let moves = drift < 1;
		to.r *= 0.9 ** dt;
		for (const key of KEYS) {
			const sways = key === "r" ? -6 * sway : key === "d" ? -10 * sway : 0;
			const gap = to[key] + sways - at[key];
			speed[key] = (speed[key] + gap * 0.05 * dt) * 0.84 ** dt;
			at[key] += speed[key] * dt;
			if (Math.abs(speed[key]) > 0.01 || Math.abs(gap) > 0.05) moves = true;
		}
		const straight = !moves && KEYS.every((key) => Math.abs(at[key]) < 0.1);
		// Also drops what is left in the spring, so the next change of mode doesn't draw it.
		if (straight) rest();
		else if (el) {
			el.style.transform = `perspective(900px) translateY(${at.d.toFixed(2)}px) rotateX(${at.y.toFixed(2)}deg) rotateY(${at.x.toFixed(2)}deg) rotate(${at.r.toFixed(2)}deg)`;
		}
		if (moves) frame = requestAnimationFrame(step);
	}
	const wake = () => {
		if (frame || !seen || calm.matches) return;
		last = 0;
		frame = requestAnimationFrame(step);
	};
	const rest = () => {
		cancelAnimationFrame(frame);
		frame = 0;
		for (const state of [at, to, speed]) Object.assign(state, zero());
		el.style.transform = "";
	};
	const lean = (x: number, y: number) => {
		if (!frozen()) return;
		to.x = x * 34;
		to.y = y * 26;
		wake();
	};

	screen.addEventListener(
		"pointermove",
		(event) =>
			lean(event.clientX / innerWidth - 0.5, 0.5 - event.clientY / innerHeight),
		{ passive: true },
	);
	// Also when a finger is lifted, or starts to scroll.
	screen.addEventListener("pointerleave", () => lean(0, 0));
	// Only reads how far the page went. It never holds the scrolling up.
	addEventListener(
		"scroll",
		() => {
			const by = scrollY - top;
			top = scrollY;
			if (!seen || !frozen()) return;
			to.r = Math.max(-16, Math.min(16, to.r + by * 0.06));
			wake();
		},
		{ passive: true },
	);
	calm.addEventListener("change", () => (calm.matches ? rest() : wake()));
	new IntersectionObserver((entries) => {
		seen = entries.at(-1)?.isIntersecting ?? false;
		if (seen) wake();
		else rest();
	}).observe(own);
	return wake;
}

/** Live drops the pieces of the emblem where they belong at once. This closes them up from where they were. */
export function mend(stopLive: () => void): void {
	const pieces = calm.matches
		? []
		: [...(own?.querySelectorAll<SVGGElement>("svg > g") ?? [])];
	const from = pieces.map((piece) => {
		const m = piece.transform.baseVal.consolidate()?.matrix;
		return m && `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f]})`;
	});
	stopLive();
	pieces.forEach((piece, i) => {
		const transform = from[i];
		if (transform) {
			piece.animate(
				{ transform: [transform, "none"] },
				// Added to where the piece is, so it never holds Live's pieces back if Live returns meanwhile.
				{ duration: 600, easing: "ease-out", composite: "add" },
			);
		}
	});
}
