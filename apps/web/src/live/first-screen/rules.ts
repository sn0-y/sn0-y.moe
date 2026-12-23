// How the ice breaks, how its pieces move, and how glass bends light. Nothing here touches the page.
export type Point = { x: number; y: number };

const middle = (values: number[]) =>
	values.reduce((sum, value) => sum + value, 0) / values.length;

/** Something pulled towards a place: where it is, and how far it moves in a frame. */
export type Spring = { at: number; speed: number };
export const spring = (): Spring => ({ at: 0, speed: 0 });

/**
 * Moves a spring for `dt` frames of a 60 Hz screen, so faster screens show the same movement. Says whether it
 * still moves. Once it is slow and within `close` of its place, it is put there.
 * `keep` is how much of its speed is left after a frame.
 */
export function pull(
	s: Spring,
	to: number,
	strength: number,
	dt: number,
	close = 0.1,
	keep = 0.86,
): boolean {
	s.speed = (s.speed + (to - s.at) * strength * dt) * keep ** dt;
	s.at += s.speed * dt;
	if (Math.abs(s.speed) > close / 4 || Math.abs(to - s.at) > close) return true;
	settle(s, to);
	return false;
}
/** Puts a spring where it was going, at rest. */
function settle(s: Spring, to: number) {
	s.at = to;
	s.speed = 0;
}

// The ice behind the first screen.

/** One floe: its middle and its outline on the page, and what sets it apart from the others. */
export type Floe = {
	middle: Point;
	outline: Point[];
	cracks: Point[][];
	/** How easily it moves. Nearer floes give way more. */
	give: number;
	x: Spring;
	y: Spring;
	turn: Spring;
};

/** The same numbers every time, so the ice looks the same on every visit. */
function numbers(seed: number) {
	let n = seed;
	return () => {
		n = (n * 16807) % 2147483647;
		return n / 2147483647;
	};
}

/** Keeps the part of a shape that lies behind a line through `on`, facing the way of `facing`. */
function cut(shape: Point[], on: Point, facing: Point): Point[] {
	const ahead = (p: Point) => (p.x - on.x) * facing.x + (p.y - on.y) * facing.y;
	return shape.flatMap((a, i) => {
		const b = shape[(i + 1) % shape.length] as Point;
		const from = ahead(a);
		const to = ahead(b);
		const kept = from <= 0 ? [a] : [];
		if (from * to < 0) {
			const t = from / (from - to);
			kept.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
		}
		return kept;
	});
}

/** Below this width the floes are smaller, and the pointer reaches less far. */
const NARROW = 700;

/** Breaks a sheet of ice of this size into floes that don't touch. */
export function breakIce(width: number, height: number): Floe[] {
	const random = numbers(7);
	const size = width < NARROW ? 104 : 158;
	const row = size * 0.88;
	const middles: Point[] = [];
	for (let j = -1; j * row < height + size; j++) {
		for (let i = -1; i * size < width + size; i++) {
			middles.push({
				x: i * size + (j % 2 ? size / 2 : 0) + (random() - 0.5) * size * 0.62,
				y: j * row + (random() - 0.5) * size * 0.55,
			});
		}
	}
	return middles.flatMap((m) => {
		const reach = size * 1.4;
		let outline: Point[] = [
			{ x: m.x - reach, y: m.y - reach },
			{ x: m.x + reach, y: m.y - reach },
			{ x: m.x + reach, y: m.y + reach },
			{ x: m.x - reach, y: m.y + reach },
		];
		const gap = 4 + random() * 5;
		for (const other of middles) {
			const x = other.x - m.x;
			const y = other.y - m.y;
			const away = Math.hypot(x, y);
			if (!away || away > size * 2.6) continue;
			const facing = { x: x / away, y: y / away };
			// Halfway between the two, and back a little for the water.
			const on = {
				x: m.x + x / 2 - facing.x * gap,
				y: m.y + y / 2 - facing.y * gap,
			};
			outline = cut(outline, on, facing);
		}
		if (outline.length < 3) return [];
		const { left, top, right, bottom } = bounds(outline);
		const cracks = Array.from({ length: 3 }, () => {
			let x = left + random() * (right - left);
			let y = top + random() * (bottom - top);
			const crack = [{ x, y }];
			for (let i = 0; i < 3; i++) {
				x += (random() - 0.5) * 70;
				y += (random() - 0.5) * 60;
				crack.push({ x, y });
			}
			return crack;
		});
		const give = 0.5 + random() * 0.9;
		const still = { x: spring(), y: spring(), turn: spring() };
		return [{ middle: m, outline, cracks, give, ...still }];
	});
}

export function bounds(shape: Point[]) {
	const xs = shape.map((p) => p.x);
	const ys = shape.map((p) => p.y);
	return {
		left: Math.min(...xs),
		top: Math.min(...ys),
		right: Math.max(...xs),
		bottom: Math.max(...ys),
	};
}

/** The pointer over the ice, and where it is in the window, from -1 to 1. */
export type Over = { at: Point; lean: Point };

/** Moves the floes for `dt` frames, or straight to rest. Says whether any of them still moves. */
export function partIce(
	floes: Floe[],
	width: number,
	over: Over | undefined,
	dt: number,
	still: boolean,
): boolean {
	const reach = width < NARROW ? 170 : 270;
	let moving = false;
	for (const floe of floes) {
		const { middle, give, x, y, turn } = floe;
		let to = { x: 0, y: 0, turn: 0 };
		if (over && !still) {
			const dx = middle.x - over.at.x;
			const dy = middle.y - over.at.y;
			const away = Math.hypot(dx, dy) || 1;
			const near = Math.max(0, 1 - away / reach);
			const push = near * near * 46 * give;
			to = {
				x: (dx / away) * push + over.lean.x * 16 * give,
				y: (dy / away) * push + over.lean.y * 12 * give,
				turn: near * 0.16 * (dx > 0 ? 1 : -1) * give,
			};
		}
		if (still) {
			for (const s of [x, y, turn]) settle(s, 0);
			continue;
		}
		// Not `||`: each of them has to move.
		const moves = [
			pull(x, to.x, 0.045, dt),
			pull(y, to.y, 0.045, dt),
			pull(turn, to.turn, 0.04, dt, 0.001),
		];
		if (moves.includes(true)) moving = true;
	}
	return moving;
}

// The emblem, in the units of its drawing: 920 across, with its middle at 626, 626.

export const EMBLEM = { corner: 166, size: 920, middle: 626 };

/** One piece of the emblem: where it belongs, which way is out, and how far out it rests. */
export type Shard = {
	middle: Point;
	away: number;
	out: Point;
	rest: number;
	spin: number;
	x: Spring;
	y: Spring;
};

/** Makes the pieces from the corners of their outlines. The one without an outline is the core, which stays. */
export function breakEmblem(outlines: (Point[] | undefined)[]): Shard[] {
	return outlines.map((outline, i) => {
		const still = { x: spring(), y: spring() };
		if (!outline) {
			const core = { x: EMBLEM.middle, y: EMBLEM.middle };
			const out = { x: 0, y: 0 };
			return { middle: core, away: 0, out, rest: 0, spin: 0, ...still };
		}
		const centre = {
			x: middle(outline.map((p) => p.x)),
			y: middle(outline.map((p) => p.y)),
		};
		const x = centre.x - EMBLEM.middle;
		const y = centre.y - EMBLEM.middle;
		const away = Math.hypot(x, y);
		return {
			middle: centre,
			away,
			out: { x: x / away, y: y / away },
			rest: 22 + away * 0.05,
			spin: (i % 2 ? 1 : -1) * (3 + ((i * 7) % 5)),
			...still,
		};
	});
}

/** Throws the pieces outwards. They come back on their own. */
export function burst(shards: Shard[], power: number) {
	for (const { away, out, x, y } of shards) {
		const speed = power * (0.6 + away / 600);
		x.speed += out.x * speed;
		y.speed += out.y * speed;
	}
}

/** Moves the pieces for `dt` frames, or straight to rest. Says whether any of them still moves. */
export function moveEmblem(
	shards: Shard[],
	at: Point | undefined,
	dt: number,
	still: boolean,
): boolean {
	let moving = false;
	for (const { middle, out, rest, x, y } of shards) {
		const to = { x: out.x * rest, y: out.y * rest };
		if (still) {
			settle(x, to.x);
			settle(y, to.y);
			continue;
		}
		if (at) {
			const dx = middle.x + x.at - at.x;
			const dy = middle.y + y.at - at.y;
			const away = Math.hypot(dx, dy) || 1;
			const push = Math.max(0, 1 - away / 230) * 133;
			to.x += (dx / away) * push;
			to.y += (dy / away) * push;
		}
		const moves = [pull(x, to.x, 0.045, dt), pull(y, to.y, 0.045, dt)];
		if (moves.includes(true)) moving = true;
	}
	return moving;
}

/** How far a piece has turned, in degrees: more, the further out it is. */
export const turned = ({ out, spin, x, y }: Shard) =>
	((x.at * out.x + y.at * out.y) / 40) * spin;

// Clear glass.

/**
 * A picture of how glass with a rounded edge bends what is behind it, as RGBA. Red is sideways and green is
 * up or down, with 128 for not at all. Only the edge bends.
 */
export function bend(width: number, height: number, corner: number) {
	const map = new Uint8ClampedArray(width * height * 4);
	const r = Math.min(corner, width / 2, height / 2);
	const edge = Math.min(26, height * 0.42);
	for (let j = 0; j < height; j++) {
		for (let i = 0; i < width; i++) {
			const x = i + 0.5 - width / 2;
			const y = j + 0.5 - height / 2;
			// How far this is past the place where the corners start to curve.
			const cx = Math.abs(x) - width / 2 + r;
			const cy = Math.abs(y) - height / 2 + r;
			let inside: number;
			let nx = 0;
			let ny = 0;
			if (cx > 0 && cy > 0) {
				const l = Math.hypot(cx, cy);
				inside = r - l;
				nx = (cx / l) * Math.sign(x);
				ny = (cy / l) * Math.sign(y);
			} else if (cx > cy) {
				inside = r - cx;
				nx = Math.sign(x);
			} else {
				inside = r - cy;
				ny = Math.sign(y);
			}
			const amount = Math.max(0, 1 - inside / edge) ** 2 * 127;
			map.set(
				[128 - nx * amount, 128 - ny * amount, 128, 255],
				(j * width + i) * 4,
			);
		}
	}
	return map;
}
