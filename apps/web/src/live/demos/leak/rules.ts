// Leak tracing, without the page. Every tester has a hidden pattern: each cell of the picture is a touch lighter or
// darker. The reader compares a leaked copy with the original and sees whose pattern is in what is left over.
// A general technique written for this site. It is not the method of any client.

/** Red, green, blue and alpha for each pixel, as a canvas gives them. */
export type Pixels = Uint8ClampedArray<ArrayBuffer>;

type Colour = [red: number, green: number, blue: number];

export const WIDTH = 480;
export const HEIGHT = 288;
/** The side of a cell, in pixels. Big enough to outlive shrinking and compressing. */
export const CELL = 12;
const COLUMNS = WIDTH / CELL;
const ROWS = HEIGHT / CELL;

export const TESTERS = ["Amna", "Bilal", "Chen", "Dana"] as const;

export interface Reading {
	/** How well each tester's pattern fits, from 0 to 1. */
	matches: number[];
	/** Whose copy it was. Nobody, if too little of the mark is left. */
	found?: number;
}

/** How much lighter or darker a marked cell is, out of 255. Too little to see. */
const STRENGTH = 2;
/** Chance alone stays well below this, even in a small crop. */
const SURE = 0.2;
/** What rounding leaves behind, out of 255. Less than this is no mark at all. */
const NOTHING = 0.01;

/** The same numbers from 0 to 1 each time for the same seed (Mulberry32). */
export function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), state | 1);
		mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
	};
}

/** For each tester, whether each cell is lighter (1) or darker (-1). */
const patterns = TESTERS.map((_, tester) => {
	const next = random(900 + tester * 77);
	return Array.from({ length: COLUMNS * ROWS }, () => (next() < 0.5 ? -1 : 1));
});

const cellAt = (pixel: number) =>
	Math.floor(pixel / WIDTH / CELL) * COLUMNS +
	Math.floor((pixel % WIDTH) / CELL);

/** A new picture with each pixel's colour changed. What is see-through stays see-through. */
function repaint(
	pixels: Pixels,
	paint: (r: number, g: number, b: number, pixel: number) => Colour,
): Pixels {
	const painted = new Uint8ClampedArray(pixels);
	for (let at = 0; at < pixels.length; at += 4) {
		if (!pixels[at + 3]) continue;
		const colour = paint(
			pixels[at] ?? 0,
			pixels[at + 1] ?? 0,
			pixels[at + 2] ?? 0,
			at / 4,
		);
		painted[at] = colour[0];
		painted[at + 1] = colour[1];
		painted[at + 2] = colour[2];
	}
	return painted;
}

/** The copy made for one tester. */
export function mark(original: Pixels, tester: number): Pixels {
	return repaint(original, (r, g, b, pixel) => {
		const change = STRENGTH * (patterns[tester]?.[cellAt(pixel)] ?? 0);
		return [r + change, g + change, b + change];
	});
}

/** Makes one tester's pattern strong enough to see, over a paler picture. */
export function reveal(pixels: Pixels, tester: number): Pixels {
	return repaint(pixels, (r, g, b, pixel) => {
		const light = 90 + 46 * (patterns[tester]?.[cellAt(pixel)] ?? 0);
		return [r * 0.55 + light, g * 0.55 + light, b * 0.55 + light];
	});
}

/**
 * Less contrast, a bit lighter and browner, like the CSS filters contrast(.8) brightness(1.12) sepia(.45).
 * Worked out here because Safari ignores filters on a canvas.
 */
export function recolour(pixels: Pixels): Pixels {
	const fade = (value: number) =>
		Math.min(255, (value * 0.8 + 255 * 0.1) * 1.12);
	const sepia = 0.45;
	return repaint(pixels, (red, green, blue) => {
		const r = fade(red);
		const g = fade(green);
		const b = fade(blue);
		const blend = (from: number, to: number) => from + (to - from) * sepia;
		return [
			blend(r, 0.393 * r + 0.769 * g + 0.189 * b),
			blend(g, 0.349 * r + 0.686 * g + 0.168 * b),
			blend(b, 0.272 * r + 0.534 * g + 0.131 * b),
		];
	});
}

/** How light each cell is on average. Cells that are cropped away, even in part, have no value. */
function lightness(pixels: Pixels): (number | undefined)[] {
	const sums = new Float64Array(COLUMNS * ROWS);
	const cropped = new Set<number>();
	for (let at = 0; at < pixels.length; at += 4) {
		const cell = cellAt(at / 4);
		if ((pixels[at + 3] ?? 0) < 128) cropped.add(cell);
		sums[cell] =
			(sums[cell] ?? 0) +
			0.299 * (pixels[at] ?? 0) +
			0.587 * (pixels[at + 1] ?? 0) +
			0.114 * (pixels[at + 2] ?? 0);
	}
	return Array.from(sums, (sum, cell) =>
		cropped.has(cell) ? undefined : sum / CELL ** 2,
	);
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Reads the mark back from a leaked copy. It gets only the two pictures, not what was done to the copy. */
export function read(original: Pixels, leaked: Pixels): Reading {
	const before = lightness(original);
	const cells = lightness(leaked).flatMap((after, cell) => {
		const x = before[cell];
		return after === undefined || x === undefined
			? []
			: [{ cell, x, y: after }];
	});
	const count = cells.length;
	const nobody = { matches: TESTERS.map(() => 0), found: undefined };
	if (!count) return nobody;

	// Recolouring makes the whole picture paler or lighter. Find the straight line that explains that and take it out.
	const meanX = sum(cells.map(({ x }) => x)) / count;
	const meanY = sum(cells.map(({ y }) => y)) / count;
	const spread = sum(cells.map(({ x }) => (x - meanX) ** 2));
	const slope = spread
		? sum(cells.map(({ x, y }) => (x - meanX) * (y - meanY))) / spread
		: 0;
	const left = cells.map(({ cell, x, y }) => ({
		cell,
		rest: y - meanY - slope * (x - meanX),
	}));

	const size = Math.sqrt(sum(left.map(({ rest }) => rest ** 2)) * count);
	if (size / count < NOTHING) return nobody;
	const matches = patterns.map((pattern) =>
		Math.max(
			0,
			sum(left.map(({ cell, rest }) => rest * (pattern[cell] ?? 0))) / size,
		),
	);
	const best = matches.indexOf(Math.max(...matches));
	return { matches, found: (matches[best] ?? 0) > SURE ? best : undefined };
}

export const verdict = (found: number | undefined) =>
	found === undefined
		? "Too little left to be sure"
		: `It was ${TESTERS[found]}'s copy`;
