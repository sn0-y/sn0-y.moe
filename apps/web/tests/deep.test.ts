import { expect, test } from "bun:test";
import { homeSheets, projectSheets } from "../src/components/deep-sheets";
import { type Float, float, giveWay, passed } from "../src/live/deep";

const sheet = (depth = 0.5) =>
	float({ middle: { x: 1000, y: 2000 }, reach: 700, depth });
const mouse = (x: number, y: number) => ({ at: { x, y }, lean: 0 });

/** Runs until it rests, and says how many frames of a 60 Hz screen that took. */
function rest(f: Float, over?: ReturnType<typeof mouse>, dt = 1) {
	let frames = 1;
	while (giveWay(f, over, 0, dt)) {
		if (++frames * dt > 300) throw new Error("It never comes to rest");
	}
	return frames * dt;
}

test("there are eight sheets on the home page and five on a project page", () => {
	expect(homeSheets).toHaveLength(8);
	expect(projectSheets).toHaveLength(5);
});

test("a sheet moves away from the pointer, rests within 5 seconds and comes back", () => {
	const f = sheet();
	expect(rest(f, mouse(900, 1900))).toBeLessThan(300);
	expect(f.x.at).toBeGreaterThan(20);
	expect(f.y.at).toBeGreaterThan(15);
	expect(f.turn.at).toBeGreaterThan(0);
	rest(f);
	expect([f.x.at, f.y.at, f.turn.at]).toEqual([0, 0, 0]);
});

test("a pointer out of reach leaves a sheet where it is", () => {
	const f = sheet();
	expect(giveWay(f, mouse(100, 100), 0, 1)).toBe(false);
	expect([f.x.at, f.y.at, f.turn.at]).toEqual([0, 0, 0]);
});

test("every sheet leans a little with the pointer, also out of reach", () => {
	const f = sheet();
	rest(f, { at: { x: 100, y: 100 }, lean: -1 });
	expect(f.x.at).toBeCloseTo(36 * 0.9);
	expect([f.y.at, f.turn.at]).toEqual([0, 0]);
});

test("a sheet gives way where scrolling has put it", () => {
	const f = sheet();
	// The pointer is above its place in the page, but below where it is now.
	for (let i = 0; i < 200; i++) giveWay(f, mouse(1000, 1950), 0, 1, -100);
	expect(f.y.at).toBeLessThan(0);
	const place = { y: 2000, height: 600, depth: 1 };
	expect(passed(place, 1600, 800)).toBe(0);
	expect(passed(place, 0, 800)).toBe(-170);
	expect(passed(place, 9000, 800)).toBe(170);
});

test("a deeper sheet gives way less", () => {
	const [near, far] = [sheet(0.5), sheet(1)];
	for (const f of [near, far]) rest(f, mouse(900, 1900));
	expect(far.x.at).toBeLessThan(near.x.at);
});

test("scrolling rocks a sheet", () => {
	const f = sheet();
	expect(giveWay(f, undefined, 5, 1)).toBe(true);
	expect(f.turn.at).not.toBe(0);
	rest(f);
	expect(f.turn.at).toBe(0);
});

test("a faster screen shows the same movement", () => {
	const [slow, fast] = [sheet(), sheet()];
	const over = mouse(900, 1900);
	for (let i = 0; i < 20; i++) giveWay(slow, over, 0, 1);
	for (let i = 0; i < 40; i++) giveWay(fast, over, 0, 0.5);
	expect(Math.abs(fast.x.at / slow.x.at - 1)).toBeLessThan(0.1);
});
