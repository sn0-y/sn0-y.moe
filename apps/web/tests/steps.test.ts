import { expect, test } from "bun:test";
import { nextPlayAction } from "../src/live/steps";

test("returns null when fewer than two steps exist", () => {
	expect(nextPlayAction(0, 0, true)).toBeNull();
	expect(nextPlayAction(0, 1, true)).toBeNull();
	expect(nextPlayAction(0, 1, false)).toBeNull();
});

test("advances step by step and stops after the last step", () => {
	expect(nextPlayAction(0, 6, true)).toEqual({ index: 1, delayMs: 2200 });
	expect(nextPlayAction(1, 6, false)).toEqual({ index: 2, delayMs: 2200 });
	expect(nextPlayAction(4, 6, false)).toEqual({ index: 5, delayMs: null });
	expect(nextPlayAction(5, 6, false)).toBeNull();
});

test("restarts from the first step when pressed at the end", () => {
	expect(nextPlayAction(5, 6, true)).toEqual({ index: 0, delayMs: 1400 });
});

test("handles a two-step sequence without an extra wait", () => {
	expect(nextPlayAction(0, 2, true)).toEqual({ index: 1, delayMs: null });
	expect(nextPlayAction(1, 2, true)).toEqual({ index: 0, delayMs: 1400 });
});
