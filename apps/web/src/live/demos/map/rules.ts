// The planner's behaviour. The map is made up, never one from the game (FR-05).

export const WIDTH = 640;
export const HEIGHT = 390;
export const ROOMS = [
	{ name: "Start", x: 20, y: 250, width: 150, height: 120 },
	{ name: "Yard", x: 210, y: 200, width: 170, height: 170 },
	{ name: "Lab", x: 60, y: 40, width: 180, height: 130 },
	{ name: "Bridge", x: 280, y: 60, width: 130, height: 90 },
	{ name: "Tower", x: 470, y: 30, width: 140, height: 150 },
	{ name: "Dock", x: 440, y: 230, width: 180, height: 140 },
];
export const HALLS =
	"M150 250V170M170 310H210M320 200V150M240 105H280M410 105H470M380 300H440M540 230V180";

export const TOOLS = [
	{ id: "route", name: "Draw a route" },
	{ id: "smoke", name: "Smoke" },
	{ id: "danger", name: "Danger" },
	{ id: "goal", name: "Goal" },
] as const;

export type Tool = (typeof TOOLS)[number]["id"];
export type MarkKind = Exclude<Tool, "route">;
export type Point = readonly [x: number, y: number];
export type Route = readonly Point[];
export type Plan = {
	routes: readonly Route[];
	marks: readonly { kind: MarkKind; at: Point }[];
};

export type State = {
	tool: Tool;
	plan: Plan;
	/** The plan before each step, for undo. */
	past: readonly Plan[];
	/** The route being drawn. */
	line: Route | null;
	/** The routes the players follow, once the plan has been run. Any change to the plan ends it. */
	run: { routes: readonly Route[] } | null;
	/** The cross that the arrow keys move. */
	cursor: Point;
	/** The status message. */
	say: string;
};

export type Action =
	| { type: "pick"; tool: Tool }
	/** The pointer goes down, moves, and lifts. */
	| { type: "press" | "move"; at: Point }
	| { type: "lift" }
	/** The arrow keys, Enter, and Escape. */
	| { type: "step"; x: number; y: number }
	/** Puts the cross somewhere else. */
	| { type: "aim"; at: Point }
	| { type: "enter" | "drop" }
	| { type: "undo" | "clear" }
	/** The players set off, and get there. */
	| { type: "run" | "arrive" };

const ROUTE: Route = [
	[95, 310],
	[210, 310],
	[295, 285],
	[330, 200],
	[345, 105],
	[470, 105],
	[540, 105],
];

/** The plan in the still. */
export const EXAMPLE: Plan = {
	routes: [ROUTE],
	marks: [
		{ kind: "smoke", at: [345, 105] },
		{ kind: "goal", at: [540, 105] },
		{ kind: "danger", at: [440, 300] },
	],
};

const NOTHING: Plan = { routes: [], marks: [] };

export const START: State = {
	tool: "route",
	plan: { routes: [ROUTE], marks: [] },
	past: [NOTHING],
	line: null,
	run: null,
	cursor: [95, 310],
	say: "Drag on the map to draw, or use the arrow keys and Enter. Every route gets its own player.",
};

/** A pointer has to move this far before the route gets another point. */
const GAP = 12;
const STEP = 20;

const clamp = (value: number, max: number) =>
	Math.min(max, Math.max(0, Math.round(value)));
const onMap = ([x, y]: Point): Point => [clamp(x, WIDTH), clamp(y, HEIGHT)];

const roomAt = ([x, y]: Point) =>
	ROOMS.find(
		(room) =>
			x >= room.x &&
			x <= room.x + room.width &&
			y >= room.y &&
			y <= room.y + room.height,
	)?.name;

/** Where a place is, in words. */
export const where = (at: Point) => {
	const room = roomAt(at);
	return room ? `in ${room}` : "between rooms";
};

/** The same with its position, because the cross can move without leaving a room. */
export const place = (at: Point) =>
	`${where(at)}, ${at[0]} across, ${at[1]} down`;

const nameOf = (tool: Tool) => TOOLS.find(({ id }) => id === tool)?.name ?? "";

const isEmpty = ({ routes, marks }: Plan) => !routes.length && !marks.length;

export const canUndo = (state: State) => state.past.length > 0;
export const canClear = (state: State) => !isEmpty(state.plan);
export const canRun = (state: State) => state.plan.routes.length > 0;

const plan = (state: State, next: Plan, say: string): State => ({
	...state,
	plan: next,
	past: [...state.past, state.plan],
	run: null,
	say,
});

/** Ends the route being drawn. It needs two points to be one. */
function lift(state: State): State {
	const { line } = state;
	if (!line) return state;
	const rest = { ...state, line: null };
	if (line.length < 2) {
		return {
			...rest,
			say: "Too short for a route. Drag, or move with the arrow keys.",
		};
	}
	const routes = [...state.plan.routes, line];
	return plan(
		rest,
		{ ...state.plan, routes },
		`Route ${routes.length} is drawn. It gets its own player.`,
	);
}

function press(state: State, at: Point): State {
	const { tool, plan: now } = state;
	const here = { ...state, cursor: at };
	if (tool === "route")
		return { ...here, line: [at], run: null, say: "Drawing." };
	return plan(
		here,
		{ ...now, marks: [...now.marks, { kind: tool, at }] },
		`${nameOf(tool)} ${where(at)}.`,
	);
}

/** Moves the cross, and draws along if a route has been started. */
function aim(state: State, to: Point): State {
	const { line, cursor } = state;
	const at = onMap(to);
	if (at[0] === cursor[0] && at[1] === cursor[1]) return state;
	return { ...state, cursor: at, line: line && [...line, at] };
}

export function change(state: State, action: Action): State {
	const { line, cursor } = state;
	switch (action.type) {
		case "pick":
			return { ...lift(state), tool: action.tool };
		case "press":
			return press(lift(state), onMap(action.at));
		case "move": {
			const last = line?.at(-1);
			if (!line || !last) return state;
			const at = onMap(action.at);
			if (Math.hypot(at[0] - last[0], at[1] - last[1]) <= GAP) return state;
			return { ...state, line: [...line, at], cursor: at };
		}
		case "lift":
			return lift(state);
		case "step":
			return aim(state, [
				cursor[0] + action.x * STEP,
				cursor[1] + action.y * STEP,
			]);
		case "aim":
			return aim(state, action.at);
		case "enter": {
			if (line) return lift(state);
			const next = press(state, cursor);
			return next.line
				? {
						...next,
						say: "Drawing. Move with the arrow keys, then press Enter to finish.",
					}
				: next;
		}
		case "drop":
			return line
				? { ...state, line: null, say: "That route is dropped." }
				: state;
		case "undo": {
			const last = state.past.at(-1);
			if (!last) return state;
			return {
				...state,
				line: null,
				run: null,
				plan: last,
				past: state.past.slice(0, -1),
				say: isEmpty(last) ? "The map is empty." : "Undone.",
			};
		}
		case "clear":
			return isEmpty(state.plan)
				? state
				: {
						...state,
						line: null,
						run: null,
						plan: NOTHING,
						past: [],
						say: "The map is empty.",
					};
		case "run":
			return {
				...state,
				run: { routes: state.plan.routes },
				say: "Running the plan",
			};
		case "arrive":
			return state.run ? { ...state, say: "Everyone is in place." } : state;
	}
}

const mid = (a: Point, b: Point): Point => [
	(a[0] + b[0]) / 2,
	(a[1] + b[1]) / 2,
];

/**
 * The route as it is drawn, with its corners rounded: curves that bend towards `by`, then a straight end.
 * The drawing and the words both come from here, so they can't disagree.
 */
function curves(route: Route): { from: Point; by: Point; to: Point }[] {
	let from = route[0];
	if (!from || route.length < 2) return [];
	const pieces = [];
	for (const [i, by] of route.entries()) {
		const next = route[i + 1];
		if (i === 0 || !next) continue;
		const to = mid(by, next);
		pieces.push({ from, by, to });
		from = to;
	}
	const last = route.at(-1) ?? from;
	return [...pieces, { from, by: mid(from, last), to: last }];
}

/** Places along the drawn route, close enough together that no room is stepped over. */
const along = (route: Route): Point[] =>
	curves(route).flatMap(({ from, by, to }) => {
		const length =
			Math.hypot(by[0] - from[0], by[1] - from[1]) +
			Math.hypot(to[0] - by[0], to[1] - by[1]);
		const steps = Math.max(1, Math.ceil(length / GAP));
		return Array.from({ length: steps + 1 }, (_, step): Point => {
			const t = step / steps;
			const at = (axis: 0 | 1) =>
				(1 - t) ** 2 * from[axis] +
				2 * t * (1 - t) * by[axis] +
				t ** 2 * to[axis];
			return [at(0), at(1)];
		});
	});

/** What is on the map, in words. */
export function inWords({ routes, marks }: Plan): string {
	const through = (route: Route) =>
		along(route)
			.map(roomAt)
			.filter(Boolean)
			.filter((room, i, all) => room !== all[i - 1])
			.join(", ") || "between rooms";
	return [
		"Made-up game map with six rooms.",
		...routes.map((route, i) => `Route ${i + 1}: ${through(route)}.`),
		...marks.map(({ kind, at }) => `${nameOf(kind)} ${where(at)}.`),
	].join(" ");
}

/** The route as an SVG path. */
export function smooth(route: Route): string {
	const pieces = curves(route);
	const end = pieces.pop();
	const start = pieces[0] ?? end;
	if (!start || !end) return "";
	return [
		`M${start.from.join(" ")}`,
		...pieces.map(({ by, to }) => `Q${by.join(" ")} ${to.join(" ")}`),
		`L${end.to.join(" ")}`,
	].join("");
}
