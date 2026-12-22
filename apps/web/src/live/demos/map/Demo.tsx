// Map planner: draw routes, place markers, run the plan.
import {
	useId,
	useLayoutEffect,
	useReducer,
	useRef,
	useState,
} from "preact/hooks";
import { reducedMotion } from "../../kit";
import { type DemoProps, mount } from "../../mount";
import css from "./Demo.module.css";
import {
	canClear,
	canRun,
	canUndo,
	change,
	EXAMPLE,
	HALLS,
	HEIGHT,
	inWords,
	type MarkKind,
	type Plan,
	type Point,
	place,
	ROOMS,
	type Route,
	START,
	smooth,
	TOOLS,
	WIDTH,
} from "./rules";

const BOX = `0 0 ${WIDTH} ${HEIGHT}`;
/** How far a player gets in a millisecond, in map units. */
const SPEED = 0.22;
const ARROWS: Record<string, Point> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
};

function Rooms() {
	return (
		<>
			<path class={css.hall} d={HALLS} />
			{ROOMS.map(({ name, x, y, width, height }) => (
				<g key={name}>
					<rect
						class={css.room}
						x={x}
						y={y}
						width={width}
						height={height}
						rx="10"
					/>
					<text x={x + 14} y={y + 26}>
						{name}
					</text>
				</g>
			))}
		</>
	);
}

function Mark({ kind }: { kind: MarkKind }) {
	switch (kind) {
		case "smoke":
			return (
				<>
					<circle class={css.smoke} r="30" />
					<circle class={css.smokeCentre} r="7" />
				</>
			);
		case "danger":
			return (
				<>
					<path class={css.danger} d="M0-15L15 12H-15Z" />
					<path class={css.dangerMark} d="M0-6V3M0 7V8" />
				</>
			);
		case "goal":
			return <path class={css.goal} d="M-6 14V-16L14-9L-6-2" />;
	}
}

/** Everything drawn on the map. Routes take turns with three colours. */
function Drawn({ plan, line }: { plan: Plan; line?: Route | null }) {
	const routes = line ? [...plan.routes, line] : plan.routes;
	return (
		<>
			{routes.map((route, i) => (
				<g key={i} data-colour={i % 3}>
					<path class={css.route} d={smooth(route)} />
					<circle
						class={css.start}
						cx={route[0]?.[0]}
						cy={route[0]?.[1]}
						r="8"
					/>
				</g>
			))}
			{plan.marks.map(({ kind, at }, i) => (
				<g key={i} transform={`translate(${at.join(" ")})`}>
					<Mark kind={kind} />
				</g>
			))}
		</>
	);
}

const Still = () => (
	<svg class={css.map} viewBox={BOX} role="img" aria-label={inWords(EXAMPLE)}>
		<Rooms />
		<Drawn plan={EXAMPLE} />
	</svg>
);

function Planner() {
	const [state, act] = useReducer(change, START);
	const [players, setPlayers] = useState<Point[]>([]);
	const [aiming, setAiming] = useState(false);
	const map = useRef<SVGSVGElement>(null);
	const aim = useRef<HTMLInputElement>(null);
	const help = useId();
	const { tool, plan, line, run, cursor, say } = state;

	useLayoutEffect(() => {
		if (!run) return;
		let frame = 0;
		const paths = [
			...(map.current?.querySelectorAll<SVGPathElement>(`.${css.route}`) ?? []),
		];
		const lengths = paths.map((path) => path.getTotalLength());
		const end = Math.max(...lengths);
		const moveTo = (distance: number) =>
			setPlayers(
				paths.map((path, i) => {
					const { x, y } = path.getPointAtLength(
						Math.min(lengths[i] ?? 0, distance),
					);
					return [x, y];
				}),
			);
		const began = performance.now();
		const step = (now: number) => {
			// The first frame can carry a time from just before the start.
			const distance = Math.max(0, now - began) * SPEED;
			moveTo(distance);
			if (distance < end) frame = requestAnimationFrame(step);
			else act({ type: "arrive" });
		};
		step(reducedMotion() ? Number.POSITIVE_INFINITY : began);
		return () => cancelAnimationFrame(frame);
	}, [run]);

	const pointAt = (event: PointerEvent): Point => {
		const box = (event.currentTarget as Element).getBoundingClientRect();
		return [
			((event.clientX - box.left) / box.width) * WIDTH,
			((event.clientY - box.top) / box.height) * HEIGHT,
		];
	};

	const onPointerDown = (event: PointerEvent) => {
		if (!event.isPrimary || event.button !== 0) return;
		// Now, not when the browser would: losing the focus ends the route being drawn, which must be the old one.
		aim.current?.blur();
		if (tool === "route") map.current?.setPointerCapture(event.pointerId);
		act({ type: "press", at: pointAt(event) });
	};

	const onPointerMove = (event: PointerEvent) => {
		if (map.current?.hasPointerCapture(event.pointerId)) {
			act({ type: "move", at: pointAt(event) });
		}
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.ctrlKey || event.altKey || event.metaKey) return;
		const arrow = ARROWS[event.key];
		const enter = event.key === "Enter" || event.key === " ";
		if (arrow) act({ type: "step", x: arrow[0], y: arrow[1] });
		else if (enter && !event.repeat) act({ type: "enter" });
		else if (event.key === "Escape") act({ type: "drop" });
		if (!arrow && !enter) return;
		event.preventDefault();
		setAiming(true);
	};

	// A button that turns itself off loses the keyboard's place, so the cross takes it.
	const takeBack = (type: "undo" | "clear") => {
		act({ type });
		if (type === "clear" || state.past.length === 1) {
			aim.current?.focus({ preventScroll: true });
		}
	};

	return (
		<div class={css.planner}>
			<fieldset class={`s-chips ${css.tools}`} aria-label="Tools">
				{TOOLS.map(({ id, name }) => (
					<button
						key={id}
						class="s-chip"
						type="button"
						aria-pressed={tool === id}
						onClick={() => act({ type: "pick", tool: id })}
					>
						{name}
					</button>
				))}
				<button
					class="s-chip"
					type="button"
					disabled={!canUndo(state)}
					onClick={() => takeBack("undo")}
				>
					Undo
				</button>
				<button
					class="s-chip"
					type="button"
					disabled={!canClear(state)}
					onClick={() => takeBack("clear")}
				>
					Clear
				</button>
				<button
					class="s-button s-button--run label"
					type="button"
					disabled={!canRun(state)}
					onClick={() => act({ type: "run" })}
				>
					Run the plan
				</button>
			</fieldset>
			<div class={css.board}>
				{/* The cross goes both ways, but only a slider gets the arrow keys from every screen reader. */}
				<input
					ref={aim}
					class={css.aim}
					type="range"
					min={0}
					max={WIDTH}
					value={cursor[0]}
					aria-label="Cross on the map"
					aria-valuetext={place(cursor)}
					aria-describedby={help}
					onInput={(event) =>
						act({
							type: "aim",
							at: [event.currentTarget.valueAsNumber, cursor[1]],
						})
					}
					onKeyDown={onKeyDown}
					onFocus={() =>
						setAiming(Boolean(aim.current?.matches(":focus-visible")))
					}
					onBlur={() => {
						setAiming(false);
						act({ type: "lift" });
					}}
				/>
				<svg
					ref={map}
					class={`${css.map} ${css.live}`}
					viewBox={BOX}
					role="img"
					aria-label={inWords(plan)}
					onPointerDown={onPointerDown}
					onPointerMove={onPointerMove}
					onLostPointerCapture={() => act({ type: "lift" })}
				>
					<Rooms />
					<Drawn plan={plan} line={line} />
					{run &&
						players.map(([x, y], i) => (
							<circle key={i} class={css.player} cx={x} cy={y} r="11" />
						))}
					{aiming && (
						<path
							class={css.cross}
							transform={`translate(${cursor.join(" ")})`}
							d="M-16 0H-5M5 0H16M0-16V-5M0 5V16"
						/>
					)}
				</svg>
			</div>
			<p class="vh" id={help}>
				The arrow keys move a cross over a map that is {WIDTH} across and{" "}
				{HEIGHT} down. Enter starts a route and finishes it, or places a marker.
				Escape drops an unfinished route.
			</p>
			<p class="small" role="status">
				{say}
			</p>
		</div>
	);
}

export const Demo = ({ live }: DemoProps) => (live ? <Planner /> : <Still />);

export default mount(Demo);
