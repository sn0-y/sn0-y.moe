import { describe, expect, test } from "bun:test";
import {
	CELL,
	HEIGHT,
	mark,
	random,
	read,
	recolour,
	reveal,
	TESTERS,
	verdict,
	WIDTH,
} from "../src/live/demos/leak/rules";

/** A picture with shapes and noise in it, so the reader has something to be confused by. */
function picture() {
	const next = random(1);
	const pixels = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
	for (let y = 0; y < HEIGHT; y++) {
		for (let x = 0; x < WIDTH; x++) {
			const light = (Math.floor(x / 50) + Math.floor(y / 70)) % 2 ? 150 : 60;
			const at = (y * WIDTH + x) * 4;
			pixels[at] = light + next() * 20;
			pixels[at + 1] = light + y / 5;
			pixels[at + 2] = light + 40;
			pixels[at + 3] = 255;
		}
	}
	return pixels;
}

/** Leaves only the part from `left`, `top`, as see-through pixels are not part of a picture. */
function crop(pixels: Uint8ClampedArray, left: number, top: number) {
	return pixels.map((value, i) => {
		const x = (i >> 2) % WIDTH;
		const y = Math.floor((i >> 2) / WIDTH);
		const inside = x >= left && x < left + 216 && y >= top && y < top + 168;
		return inside ? value : 0;
	});
}

const original = picture();

describe("the mark", () => {
	test("changes no colour by more than 2 of 255 levels", () => {
		for (const tester of TESTERS.keys()) {
			const copy = mark(original, tester);
			let most = 0;
			for (let i = 0; i < copy.length; i++) {
				most = Math.max(
					most,
					Math.abs((copy[i] as number) - (original[i] as number)),
				);
			}
			expect(most).toBe(2);
		}
	});

	test("leaves the original alone and gives the same copy each time", () => {
		const before = original.slice();
		expect(mark(original, 2)).toEqual(mark(original, 2));
		expect(original).toEqual(before);
	});

	test("is different for each tester", () => {
		const copies = [...TESTERS.keys()].map((tester) =>
			Bun.hash(mark(original, tester)),
		);
		expect(new Set(copies).size).toBe(TESTERS.length);
	});
});

describe("reading the mark back (FR-09)", () => {
	for (const [tester, name] of TESTERS.entries()) {
		const copy = mark(original, tester);

		test(`says whose copy it was: ${name}`, () => {
			const { matches, found } = read(original, copy);
			expect(found).toBe(tester);
			expect(matches[tester]).toBeGreaterThan(0.9);
			for (const [other, match] of matches.entries()) {
				if (other !== tester) expect(match).toBeLessThan(0.2);
			}
		});

		test(`still finds ${name} after recolouring, cropping or both`, () => {
			expect(read(original, recolour(copy)).found).toBe(tester);
			expect(read(original, crop(copy, 132, 60)).found).toBe(tester);
			expect(read(original, crop(recolour(copy), 132, 60)).found).toBe(tester);
		});
	}

	test("finds where a crop was from the picture alone", () => {
		// Not on the edge of a cell: the cells that are cut through are left out.
		expect(read(original, crop(mark(original, 1), 77, 31)).found).toBe(1);
	});

	test("names nobody when there is no mark", () => {
		const { found, matches } = read(original, original);
		expect(found).toBeUndefined();
		expect(matches).toEqual([0, 0, 0, 0]);
	});

	test("names nobody when nothing is left of the picture", () => {
		const empty = read(original, new Uint8ClampedArray(original.length));
		expect(empty).toEqual({ matches: [0, 0, 0, 0], found: undefined });
	});

	test("names nobody when the picture is a different one", () => {
		const next = random(99);
		const other = original.map((value, i) =>
			i % 4 === 3 ? value : next() * 255,
		);
		expect(read(original, other).found).toBeUndefined();
	});
});

test("recolouring changes the colours as the CSS filters would", () => {
	// contrast(.8) brightness(1.12) sepia(.45), worked out by hand for one colour.
	const [r, g, b, a] = recolour(new Uint8ClampedArray([200, 100, 50, 255]));
	expect([r, g, b, a]).toEqual([198, 140, 98, 255]);
	expect(recolour(new Uint8ClampedArray([0, 0, 0, 0]))[3]).toBe(0);
});

test("showing the mark makes its cells lighter and darker, inside the picture only", () => {
	const grey = new Uint8ClampedArray(original.length).fill(255);
	for (let i = 0; i < grey.length; i++) if (i % 4 < 3) grey[i] = 128;
	const shown = reveal(crop(grey, 0, 0), 0);
	const seen = new Set<number>();
	for (let y = CELL / 2; y < 168; y += CELL) {
		for (let x = CELL / 2; x < 216; x += CELL) {
			seen.add(shown[(y * WIDTH + x) * 4] as number);
		}
	}
	expect(seen.size).toBe(2);
	expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(60);
	expect(shown[(HEIGHT * WIDTH - 1) * 4 + 3]).toBe(0);
});

test("the verdict names the tester, or says it can't", () => {
	expect(verdict(2)).toBe("It was Chen's copy");
	expect(verdict(undefined)).toBe("Too little left to be sure");
});
