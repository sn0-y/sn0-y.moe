import { expect, test } from "bun:test";
import { arms } from "../src/components/ice-emblem";
import {
	bend,
	breakEmblem,
	breakIce,
	burst,
	EMBLEM,
	moveEmblem,
	type Point,
	partIce,
	turned,
} from "../src/live/first-screen/rules";

const corners = (path: string): Point[] =>
	[...path.matchAll(/([\d.]+) ([\d.]+)/g)].map(([, x, y]) => ({
		x: Number(x),
		y: Number(y),
	}));
const emblem = () =>
	breakEmblem([...arms.map(({ edge }) => corners(edge)), undefined]);

/** Runs until nothing moves, and says how many frames of a 60 Hz screen that took. */
function rest(step: () => boolean, dt = 1) {
	let frames = 1;
	while (step()) {
		if (++frames * dt > 1_000) throw new Error("It never comes to rest");
	}
	return frames * dt;
}

const inside = (p: Point, shape: Point[]) => {
	const sides = shape.map((a, i) => {
		const b = shape[(i + 1) % shape.length] as Point;
		return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0;
	});
	return sides.every((side) => side === sides[0]);
};

for (const [width, height] of [
	[390, 700],
	[1440, 820],
] as const) {
	test(`the ice covers a ${width}px screen with floes that don't touch`, () => {
		const floes = breakIce(width, height);
		let water = 0;
		let spots = 0;
		for (let x = 5; x < width; x += 10) {
			for (let y = 5; y < height; y += 10) {
				const on = floes.filter((f) => inside({ x, y }, f.outline)).length;
				expect(on).toBeLessThanOrEqual(1);
				if (on === 0) water++;
				spots++;
			}
		}
		expect(water / spots).toBeGreaterThan(0.02);
		expect(water / spots).toBeLessThan(0.3);
	});
}

test("the ice breaks the same way every time", () => {
	expect(breakIce(1440, 820)).toEqual(breakIce(1440, 820));
});

test("floes part around the pointer, rest there, and close again (FR-15)", () => {
	const floes = breakIce(1440, 820);
	const at = { x: 1000, y: 400 };
	const over = { at, lean: { x: 0, y: 0 } };
	const away = () =>
		floes.map((f) =>
			Math.hypot(f.middle.x + f.x.at - at.x, f.middle.y + f.y.at - at.y),
		);
	const before = away();
	rest(() => partIce(floes, 1440, over, 1, false));
	away().forEach((now, i) => {
		const was = before[i] as number;
		if (was < 200) expect(now).toBeGreaterThan(was + 0.5);
		if (was > 270) expect(now).toBeCloseTo(was, 5);
	});
	rest(() => partIce(floes, 1440, undefined, 1, false));
	expect(floes).toEqual(breakIce(1440, 820));
});

test("a faster screen shows the same movement", () => {
	const places = [1, 0.5].map((dt) => {
		const shards = emblem();
		burst(shards, 26);
		for (let t = 0; t < 20; t += dt) moveEmblem(shards, undefined, dt, false);
		return shards.map((s) => s.x.at);
	}) as [number[], number[]];
	const furthest = Math.max(...places[0].map(Math.abs));
	places[0].forEach((x, i) => {
		expect(Math.abs(x - (places[1][i] as number))).toBeLessThan(furthest / 4);
	});
});

test("the emblem breaks outwards and comes to rest around its core (FR-15)", () => {
	const shards = emblem();
	burst(shards, 26);
	expect(rest(() => moveEmblem(shards, undefined, 1, false))).toBeLessThan(180);
	for (const { away, out, rest, x, y } of shards.slice(0, -1)) {
		expect(away).toBeGreaterThan(100);
		expect(x.at).toBeCloseTo(out.x * rest, 5);
		expect(y.at).toBeCloseTo(out.y * rest, 5);
	}
	const last = shards.at(-1);
	expect([last?.x.at, last?.y.at]).toEqual([0, 0]);
});

test("the pieces lean away from the pointer", () => {
	const shards = emblem();
	const at = { x: 627, y: 240 };
	rest(() => moveEmblem(shards, undefined, 1, false));
	const top = shards[10] as (typeof shards)[number];
	const y = top.y.at;
	rest(() => moveEmblem(shards, at, 1, false));
	expect(top.middle.x).toBeCloseTo(EMBLEM.middle, -1);
	expect(top.y.at).toBeGreaterThan(y + 5);
});

test("with reduced motion the pieces and floes are at rest at once (NFR-03)", () => {
	const shards = emblem();
	burst(shards, 26);
	expect(moveEmblem(shards, { x: 626, y: 300 }, 1, true)).toBe(false);
	for (const shard of shards) {
		expect(shard.x).toEqual({ at: shard.out.x * shard.rest, speed: 0 });
		expect(Math.abs(turned(shard))).toBeLessThan(10);
	}
	const floes = breakIce(1440, 820);
	const over = { at: { x: 700, y: 400 }, lean: { x: 1, y: 1 } };
	partIce(floes, 1440, over, 1, false);
	expect(partIce(floes, 1440, over, 1, true)).toBe(false);
	expect(floes).toEqual(breakIce(1440, 820));
});

test("glass bends light at its edge and not in the middle", () => {
	const map = bend(300, 52, 999);
	const at = (x: number, y: number) => [
		...map.slice((y * 300 + x) * 4).slice(0, 4),
	];
	expect(at(150, 26)).toEqual([128, 128, 128, 255]);
	expect(at(0, 26)[0]).toBeGreaterThan(240);
	expect(at(299, 26)[0]).toBeLessThan(16);
	expect(at(150, 0)[1]).toBeGreaterThan(240);
	expect(at(150, 51)[1]).toBeLessThan(16);
	expect(at(150, 0)[0]).toBe(128);
});
