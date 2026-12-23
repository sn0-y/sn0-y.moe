// The sheets under the page. Each one gives way to the pointer and rocks when the page scrolls, then rests.
// That they pass at their own speed is CSS (styles/deep.css), so this never touches the scrolling.
import { follow } from "./first-screen/follow";
import { type Point, pull, type Spring, spring } from "./first-screen/rules";
import { reducedMotion } from "./kit";
import type { Stop } from "./parts";

/** A sheet: where its middle is on the page, and how far it has moved from there. */
export type Float = {
	middle: Point;
	/** How close the pointer has to come. */
	reach: number;
	/** How easily it moves. Nearer sheets give way more. */
	give: number;
	x: Spring;
	y: Spring;
	/** In degrees. */
	turn: Spring;
};

export function float({
	middle,
	reach,
	depth,
}: {
	middle: Point;
	reach: number;
	depth: number;
}): Float {
	const still = { x: spring(), y: spring(), turn: spring() };
	return { middle, reach, give: 1.4 - depth, ...still };
}

/** The pointer on the page, and how far it is to one side of the window, from -1 to 1. */
type Over = { at: Point; lean: number };

/** Heavier than the ice of the first screen: slower, and it swings for longer. */
const KEEP = 0.9;

/**
 * How far CSS has moved a sheet down the page: `pass` in styles/deep.css, worked out here because asking the browser
 * in every frame is slow. `top` and `view` are where the window is on the page and its height.
 */
export function passed(
	{ y, height, depth }: { y: number; height: number; depth: number },
	top: number,
	view: number,
): number {
	const way = (top + view / 2 - y) / (view + height);
	return Math.max(-0.5, Math.min(0.5, way)) * 340 * depth;
}

/** Moves a sheet for `dt` frames of a 60 Hz screen. Says whether it still moves. */
export function giveWay(
	{ middle, reach, give, x, y, turn }: Float,
	over: Over | undefined,
	rock: number,
	dt: number,
	/** How far it has passed down the page, from `passed`. */
	down = 0,
): boolean {
	const to = { x: 0, y: 0, turn: rock * give };
	if (over) {
		const dx = middle.x - over.at.x;
		const dy = middle.y + down - over.at.y;
		const away = Math.hypot(dx, dy) || 1;
		const near = Math.max(0, 1 - away / reach);
		// All of them lean a little with the pointer. Only the ones near it move aside.
		to.x = ((dx / away) * near * 95 - over.lean * 36) * give;
		to.y = (dy / away) * near * 75 * give;
		to.turn += near * 5 * Math.sign(dx) * give;
	}
	// Not `||`: each of them has to move.
	const moves = [
		pull(x, to.x, 0.018, dt, 0.1, KEEP),
		pull(y, to.y, 0.018, dt, 0.1, KEEP),
		pull(turn, to.turn, 0.02, dt, 0.01, KEEP),
	];
	return moves.includes(true);
}

export function startDeep(): Stop {
	const el = document.querySelector<HTMLElement>(".deep");
	if (!el) return () => {};
	const passes = CSS.supports("animation-timeline: view()");
	const sheets = [...el.querySelectorAll<HTMLElement>(".deep__sheet")].map(
		(sheet, i) => ({
			sheet,
			style: sheet.getAttribute("style") ?? "",
			// Neighbours rock in opposite directions.
			way: i % 2 ? 1 : -1,
			seen: false,
			height: 0,
			depth: Number(sheet.style.getPropertyValue("--d")),
			float: float({
				middle: { x: 0, y: 0 },
				reach: 1,
				depth: Number(sheet.style.getPropertyValue("--d")),
			}),
		}),
	);
	const reset = () => {
		for (const { sheet, style } of sheets) sheet.setAttribute("style", style);
	};

	let rock = 0;
	let top = scrollY;
	const { wake, stop } = follow(el, ({ pointer, dt, still }) => {
		if (still) {
			rock = 0;
			for (const { float } of sheets) {
				for (const s of [float.x, float.y, float.turn]) {
					s.at = 0;
					s.speed = 0;
				}
			}
			reset();
			return false;
		}
		const over = pointer && {
			at: { x: pointer.x, y: pointer.y + scrollY },
			lean: (pointer.x / innerWidth) * 2 - 1,
		};
		rock *= 0.9 ** dt;
		if (Math.abs(rock) < 0.01) rock = 0;
		let moving = rock !== 0;
		for (const { sheet, way, seen, height, depth, float } of sheets) {
			if (!seen) continue;
			const { x, y, turn } = float;
			const before = [x.at, y.at, turn.at];
			const down = passes
				? passed({ y: float.middle.y, height, depth }, scrollY, innerHeight)
				: 0;
			if (giveWay(float, over, rock * way, dt, down)) moving = true;
			if (before[0] === x.at && before[1] === y.at && before[2] === turn.at) {
				continue;
			}
			sheet.style.transform = `translate(${x.at.toFixed(1)}px, ${y.at.toFixed(1)}px) rotate(${turn.at.toFixed(2)}deg)`;
		}
		return moving;
	});

	const scrolled = () => {
		const by = scrollY - top;
		top = scrollY;
		if (reducedMotion()) return;
		rock = Math.max(-5, Math.min(5, rock + by * 0.012));
		wake();
	};
	// Read here and not while drawing, so drawing never makes the browser lay out the page.
	const size = new ResizeObserver(() => {
		const start = el.getBoundingClientRect().top + scrollY;
		for (const item of sheets) {
			const { sheet, float } = item;
			item.height = sheet.offsetHeight;
			float.middle = {
				x: sheet.offsetLeft + sheet.offsetWidth / 2,
				y: start + sheet.offsetTop + item.height / 2,
			};
			float.reach = sheet.offsetWidth * 0.85;
		}
	});
	const watcher = new IntersectionObserver((entries) => {
		for (const { target, isIntersecting } of entries) {
			const found = sheets.find(({ sheet }) => sheet === target);
			if (found) found.seen = isIntersecting;
		}
		if (!reducedMotion()) wake();
	});
	size.observe(el);
	for (const { sheet } of sheets) watcher.observe(sheet);
	addEventListener("scroll", scrolled, { passive: true });
	return () => {
		removeEventListener("scroll", scrolled);
		watcher.disconnect();
		size.disconnect();
		stop();
		reset();
	};
}
