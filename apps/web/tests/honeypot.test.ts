import { expect, test } from "bun:test";
import {
	blur,
	compare,
	differing,
	hash,
	judge,
	LIMIT,
	type Pixels,
	recolour,
} from "../src/live/demos/honeypot/rules";

type Colour = readonly [number, number, number];

/** Paints a picture from the colour of each point, both from 0 to 1. */
function paint(
	colour: (x: number, y: number) => Colour,
	width = 160,
	height = 100,
): Pixels {
	const data = new Uint8ClampedArray(width * height * 4);
	for (let i = 0; i < width * height; i++) {
		const x = (i % width) / width;
		const y = Math.floor(i / width) / height;
		data.set([...colour(x, y), 255], i * 4);
	}
	return { data, width, height };
}
const flat = (colour: Colour) => paint(() => colour, 20, 10);
const at = ({ data, width }: Pixels, x: number, y: number) => [
	...data.slice((y * width + x) * 4, (y * width + x) * 4 + 4),
];

/** A dark poster with a bright button and a coin. */
const poster = (x: number, y: number): Colour => {
	if (Math.hypot(x - 0.78, (y - 0.44) * 0.6) < 0.14) return [255, 211, 77];
	if (x > 0.07 && x < 0.53 && y > 0.72 && y < 0.89) return [46, 230, 160];
	if (x > 0.07 && x < 0.4 && y > 0.18 && y < 0.5) return [255, 255, 255];
	return [27 + 60 * x, 16 + 26 * y, 54 + 100 * x];
};
/** Something else: a bright sky over a dark ground. */
const landscape = (x: number, y: number): Colour =>
	y > 0.7 - 0.3 * Math.sin(3 * x) ? [18, 35, 63] : [191, 234, 242];

const scam = paint(poster);
const distance = (picture: Pixels) =>
	differing(hash(scam), hash(picture)).length;

test("a hash is 64 squares, half of them dark, and the same every time", () => {
	const known = hash(scam);
	expect(known).toHaveLength(64);
	expect(known.filter(Boolean)).toHaveLength(32);
	expect(hash(paint(poster))).toEqual(known);
});

test("a changed picture keeps nearly the same hash", () => {
	const changed = {
		smaller: paint(poster, 40, 25),
		larger: paint(poster, 320, 200),
		"another shape": paint(poster, 100, 100),
		recoloured: recolour(scam),
		blurred: blur(scam),
		darker: paint((x, y) => {
			const [r, g, b] = poster(x, y);
			return [r * 0.7, g * 0.7, b * 0.7];
		}),
	};
	for (const [change, picture] of Object.entries(changed)) {
		expect(distance(picture), change).toBeLessThanOrEqual(LIMIT);
	}
});

test("a mirrored or a different picture has another hash", () => {
	expect(distance(paint((x, y) => poster(1 - x, y)))).toBeGreaterThan(LIMIT);
	expect(distance(paint(landscape))).toBeGreaterThan(LIMIT);
});

test("differing says which squares are not the same", () => {
	expect(
		differing([true, false, true, false], [true, true, true, true]),
	).toEqual([1, 3]);
	expect(differing([true, false], [true, false])).toEqual([]);
});

test("recolour turns the colours and leaves the picture it was given alone", () => {
	const red = flat([200, 30, 30]);
	const [r = 0, g = 0, b = 0, alpha] = at(recolour(red), 0, 0);
	expect(g).toBeGreaterThan(r);
	expect(g).toBeGreaterThan(b);
	expect(alpha).toBe(255);
	expect(at(red, 0, 0)).toEqual([200, 30, 30, 255]);
	// A grey has no colour to turn. It only loses contrast.
	expect(at(recolour(flat([255, 255, 255])), 0, 0)).toEqual([
		236, 236, 236, 255,
	]);
	expect(at(recolour(flat([0, 0, 0])), 0, 0)).toEqual([19, 19, 19, 255]);
});

test("blur softens an edge, and doesn't fade the border", () => {
	const edge = paint((x) => (x < 0.5 ? [0, 0, 0] : [255, 255, 255]), 40, 20);
	const soft = blur(edge);
	const row = Array.from({ length: 40 }, (_, x) => at(soft, x, 10)[0] ?? 0);
	expect(row).toEqual([...row].sort((a, b) => a - b));
	expect(
		row.filter((value) => value > 0 && value < 255).length,
	).toBeGreaterThan(6);
	expect(at(soft, 0, 0)).toEqual([0, 0, 0, 255]);
	expect(at(soft, 39, 19)).toEqual([255, 255, 255, 255]);
	expect(at(edge, 20, 10)).toEqual([255, 255, 255, 255]);
	expect(blur(flat([12, 34, 56])).data).toEqual(flat([12, 34, 56]).data);
});

test("the trap channel catches any picture, whatever it shows (FR-11)", () => {
	for (const picture of ["scam", "normal"] as const) {
		for (const distance of [0, LIMIT, LIMIT + 1, 64]) {
			expect(judge({ picture, room: "trap", distance }).verdict).toBe(
				"Caught by the trap channel",
			);
		}
	}
});

test("anywhere else only the picture counts, up to the limit", () => {
	const verdict = (picture: "scam" | "normal", distance: number) =>
		judge({ picture, room: "general", distance }).verdict;
	expect(verdict("scam", 0)).toBe("Caught by its picture");
	expect(verdict("scam", LIMIT)).toBe("Caught by its picture");
	expect(verdict("scam", LIMIT + 1)).toBe("Slipped past the picture check");
	expect(verdict("normal", 30)).toBe("Left alone");
	expect(compare(LIMIT)).toBe("Close enough to be the same picture.");
	expect(compare(LIMIT + 1)).toBe("Too different to be the known scam.");
});
