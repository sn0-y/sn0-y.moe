import { expect, test } from "bun:test";
import {
	type Action,
	canUndo,
	change,
	EXAMPLE,
	inWords,
	place,
	START,
	type State,
	smooth,
	where,
} from "../src/live/demos/map/rules";

const run = (actions: Action[], from: State = START) =>
	actions.reduce(change, from);

/** From an empty map. */
const EMPTY = change(START, { type: "clear" });

const drag = (...points: [number, number][]): Action[] => [
	{ type: "press", at: points[0] ?? [0, 0] },
	...points.slice(1).map((at): Action => ({ type: "move", at })),
	{ type: "lift" },
];

test("starts with one route and no markers", () => {
	expect(START.plan.routes).toHaveLength(1);
	expect(START.plan.marks).toEqual([]);
	expect(START.tool).toBe("route");
});

test("a drag draws a route, and small movements are left out", () => {
	const { plan, line } = run(
		drag([100, 300], [105, 300], [120, 300], [200, 310]),
		EMPTY,
	);
	expect(plan.routes).toEqual([
		[
			[100, 300],
			[120, 300],
			[200, 310],
		],
	]);
	expect(line).toBeNull();
});

test("a press without a drag draws nothing and says so", () => {
	const after = run(drag([100, 300]), EMPTY);
	expect(after.plan).toEqual(EMPTY.plan);
	expect(after.past).toEqual(EMPTY.past);
	expect(after.say).toContain("Too short");
});

test("moving without a press draws nothing", () => {
	const after = change(EMPTY, { type: "move", at: [100, 100] });
	expect(after.line).toBeNull();
	expect(after.plan).toEqual(EMPTY.plan);
});

test("each marker tool places its marker where it is pressed", () => {
	for (const tool of ["smoke", "danger", "goal"] as const) {
		const { plan, line } = run(
			[
				{ type: "pick", tool },
				{ type: "press", at: [345, 105] },
				{ type: "lift" },
			],
			EMPTY,
		);
		expect(plan).toEqual({
			routes: [],
			marks: [{ kind: tool, at: [345, 105] }],
		});
		expect(line).toBeNull();
	}
});

test("nothing lands outside the map", () => {
	const after = run(drag([-20, 10], [700, 500]), EMPTY);
	expect(after.plan.routes).toEqual([
		[
			[0, 10],
			[640, 390],
		],
	]);
});

test("undo takes back the last step, whatever it was", () => {
	const drawn = run(
		[
			...drag([100, 300], [200, 300]),
			{ type: "pick", tool: "goal" },
			{ type: "press", at: [540, 105] },
		],
		EMPTY,
	);
	const once = change(drawn, { type: "undo" });
	expect(once.plan.marks).toEqual([]);
	expect(once.plan.routes).toHaveLength(1);
	const twice = change(once, { type: "undo" });
	expect(twice.plan).toEqual(EMPTY.plan);
});

test("the ready-made route can be undone, and then nothing is left to undo", () => {
	const after = change(START, { type: "undo" });
	expect(after.plan).toEqual({ routes: [], marks: [] });
	expect(after.past).toEqual([]);
	expect(change(after, { type: "undo" })).toBe(after);
});

test("clear empties the map for good, as in the prototype", () => {
	expect(EMPTY.plan).toEqual({ routes: [], marks: [] });
	expect(canUndo(EMPTY)).toBe(false);
	expect(change(EMPTY, { type: "undo" })).toBe(EMPTY);
	expect(change(EMPTY, { type: "clear" })).toBe(EMPTY);
});

test("the keyboard draws a route: press, step, press again", () => {
	const drawn = run(
		[
			{ type: "enter" },
			{ type: "step", x: 1, y: 0 },
			{ type: "step", x: 0, y: -1 },
			{ type: "enter" },
		],
		EMPTY,
	);
	const [x, y] = EMPTY.cursor;
	expect(drawn.plan.routes).toEqual([
		[
			[x, y],
			[x + 20, y],
			[x + 20, y - 20],
		],
	]);
	expect(drawn.line).toBeNull();
});

test("the keyboard places a marker at the cross", () => {
	const after = run(
		[
			{ type: "pick", tool: "smoke" },
			{ type: "step", x: 1, y: 0 },
			{ type: "enter" },
		],
		EMPTY,
	);
	const [x, y] = EMPTY.cursor;
	expect(after.plan.marks).toEqual([{ kind: "smoke", at: [x + 20, y] }]);
});

test("the cross stops at the edges, and says which room it is in", () => {
	const right = run(Array(40).fill({ type: "step", x: 1, y: 0 }));
	expect(right.cursor[0]).toBe(640);
	expect(START.cursor).toEqual([95, 310]);
	expect(where(START.cursor)).toBe("in Start");
	expect(where(right.cursor)).toBe("between rooms");
	expect(change(START, { type: "aim", at: [900, 100] }).cursor).toEqual([
		640, 100,
	]);
});

test("escape drops an unfinished route", () => {
	const after = run(
		[{ type: "enter" }, { type: "step", x: 1, y: 0 }, { type: "drop" }],
		EMPTY,
	);
	expect(after.line).toBeNull();
	expect(after.plan).toEqual(EMPTY.plan);
	expect(change(after, { type: "drop" })).toBe(after);
});

test("picking another tool finishes the route being drawn", () => {
	const after = run(
		[
			{ type: "enter" },
			{ type: "step", x: 1, y: 0 },
			{ type: "pick", tool: "goal" },
		],
		EMPTY,
	);
	expect(after.line).toBeNull();
	expect(after.plan.routes).toHaveLength(1);
	expect(after.tool).toBe("goal");
});

test("a run follows the routes, and ends when the plan changes", () => {
	const running = change(START, { type: "run" });
	expect(running.run?.routes).toEqual(START.plan.routes);
	expect(running.say).toBe("Running the plan");
	expect(change(running, { type: "arrive" }).say).toBe("Everyone is in place.");
	// Run again starts over.
	expect(change(running, { type: "run" }).run).not.toBe(running.run);
	// Only looking around, or picking a tool, leaves the players alone.
	const looked = run(
		[
			{ type: "pick", tool: "goal" },
			{ type: "step", x: 1, y: 0 },
		],
		running,
	);
	expect(looked.run).toBe(running.run);
	for (const action of [
		{ type: "press", at: [10, 10] },
		{ type: "enter" },
		{ type: "undo" },
		{ type: "clear" },
	] as Action[]) {
		const stopped = change(running, action);
		expect(stopped.run).toBeNull();
		expect(change(stopped, { type: "arrive" })).toBe(stopped);
	}
	const marked = change(change(running, { type: "pick", tool: "goal" }), {
		type: "press",
		at: [540, 105],
	});
	expect(marked.run).toBeNull();
});

test("describes the plan in words, for people who can't see it", () => {
	expect(inWords(EXAMPLE)).toBe(
		"Made-up game map with six rooms. Route 1: Start, Yard, Bridge, Tower. Smoke in Bridge. Goal in Tower. Danger in Dock.",
	);
	expect(inWords({ routes: [], marks: [{ kind: "goal", at: [0, 0] }] })).toBe(
		"Made-up game map with six rooms. Goal between rooms.",
	);
});

test("names the rooms a route crosses between its points", () => {
	const rooms = (...route: [number, number][]) =>
		inWords({ routes: [route], marks: [] }).split("Route 1: ")[1];
	expect(rooms([95, 310], [500, 300])).toBe("Start, Yard, Dock.");
	// Out of a room and back in is still one room.
	expect(rooms([95, 310], [95, 240], [95, 310])).toBe("Start.");
	expect(rooms([0, 0], [20, 0])).toBe("between rooms.");
	// Its corner is in Lab, but the drawn route rounds that corner off and stays outside.
	expect(rooms([300, 180], [235, 165], [260, 10])).toBe("between rooms.");
});

test("says where the cross is, also within one room", () => {
	const next = change(START, { type: "step", x: 1, y: 0 });
	expect(place(START.cursor)).toBe("in Start, 95 across, 310 down");
	expect(place(next.cursor)).toBe("in Start, 115 across, 310 down");
});

test("rounds the corners of a route", () => {
	expect(
		smooth([
			[0, 0],
			[10, 20],
		]),
	).toBe("M0 0L10 20");
	// The same curve as the approved drawing.
	expect(smooth(EXAMPLE.routes[0] ?? [])).toBe(
		"M95 310Q210 310 252.5 297.5Q295 285 312.5 242.5Q330 200 337.5 152.5Q345 105 407.5 105Q470 105 505 105L540 105",
	);
});
