// Leak tracing: pick who leaks a marked picture, try to hide it, and see whose copy it was (FR-09).
import type { ComponentChildren } from "preact";
import { useId, useLayoutEffect, useRef, useState } from "preact/hooks";
import { type DemoProps, mount } from "../../mount";
import css from "./Demo.module.css";
import { type Change, drawCopy, drawScene, leak, penOf } from "./draw";
import { HEIGHT, type Reading, read, TESTERS, verdict, WIDTH } from "./rules";

const CHANGES: [Change, string][] = [
	["shrink", "Shrink"],
	["compress", "Compress"],
	["recolour", "Recolour"],
	["crop", "Crop"],
];

const CHEN = 2;
/** What the demo reads from Chen's copy, shrunk and compressed. The still shows this one. */
const STILL: Reading = { matches: [0, 0, 0.46, 0.01], found: CHEN };

interface Picture {
	src: string;
	width: number;
	height: number;
	alt: string;
}

export function Demo({ live, still }: DemoProps & { still?: Picture }) {
	if (live) return <Working />;
	return (
		<div class={css.leak}>
			{still && (
				<img class={css.picture} loading="lazy" {...still} alt={still.alt} />
			)}
			<div class={css.side}>
				<Result reading={STILL} />
			</div>
		</div>
	);
}

function Working() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [original] = useState(drawScene);
	const [tester, setTester] = useState(CHEN);
	const [changes, setChanges] = useState<ReadonlySet<Change>>(new Set());
	const [peek, setPeek] = useState(false);
	const [reading, setReading] = useState<Reading>();
	const [failure, setFailure] = useState<{ error: unknown }>();
	const id = useId();

	useLayoutEffect(() => {
		let current = true;
		(async () => {
			if (!canvas.current) return;
			const pen = penOf(canvas.current);
			const copy = await leak(original, tester, changes);
			// Compressing takes a moment. If something else was pressed since, that one counts.
			if (!current) return;
			drawCopy(pen, copy, tester, peek);
			setReading(read(original, copy));
		})().catch((error) => {
			if (current) setFailure({ error });
		});
		return () => {
			current = false;
		};
	}, [original, tester, changes, peek]);

	// Thrown while rendering, where Live notices it and puts the still back.
	if (failure) throw failure.error;

	const toggle = (change: Change) => {
		const next = new Set(changes);
		if (!next.delete(change)) next.add(change);
		setChanges(next);
	};

	return (
		<div class={css.leak}>
			<div>
				<canvas
					ref={canvas}
					class={css.picture}
					width={WIDTH}
					height={HEIGHT}
					role="img"
					aria-label="Night scene with an ice tower, marked for one tester"
				/>
			</div>
			<div class={css.side}>
				<Choices id={`${id}-who`} question="Who leaks it?">
					{TESTERS.map((name, i) => (
						<Chip
							key={name}
							pressed={i === tester}
							onPress={() => setTester(i)}
						>
							{name}
						</Chip>
					))}
				</Choices>
				<Choices id={`${id}-hide`} question="Now try to hide it">
					{CHANGES.map(([change, name]) => (
						<Chip
							key={change}
							pressed={changes.has(change)}
							onPress={() => toggle(change)}
						>
							{name}
						</Chip>
					))}
					<Chip pressed={peek} onPress={() => setPeek(!peek)}>
						Show the mark
					</Chip>
				</Choices>
				<Result reading={reading} live />
			</div>
		</div>
	);
}

function Choices(props: {
	id: string;
	question: string;
	children: ComponentChildren;
}) {
	return (
		<div>
			<p class={css.question} id={props.id}>
				{props.question}
			</p>
			{/* biome-ignore lint/a11y/useSemanticElements: the design system's set of chips, which is not a form */}
			<div class="s-chips" role="group" aria-labelledby={props.id}>
				{props.children}
			</div>
		</div>
	);
}

function Chip(props: {
	pressed: boolean;
	onPress: () => void;
	children: ComponentChildren;
}) {
	return (
		<button
			class="s-chip"
			type="button"
			aria-pressed={props.pressed}
			onClick={props.onPress}
		>
			{props.children}
		</button>
	);
}

/** Whose copy it was, and how well each tester's pattern fits. */
function Result({ reading, live }: { reading?: Reading; live?: boolean }) {
	const matches = reading?.matches ?? TESTERS.map(() => 0);
	const best = Math.max(...matches);
	// Only if any pattern fits at all.
	const closest = best > 0 ? matches.indexOf(best) : undefined;
	return (
		<div>
			<p class="heading" role={live ? "status" : undefined}>
				{/* A space keeps the line's height until the first reading. */}
				{reading ? verdict(reading.found) : "\u00a0"}
			</p>
			<ul class={css.matches}>
				{TESTERS.map((name, i) => {
					const match = matches[i] ?? 0;
					return (
						<li key={name} class={i === closest ? css.closest : undefined}>
							<span>{name}</span>
							<span class={css.bar} aria-hidden="true">
								<span style={{ transform: `scaleX(${match.toFixed(3)})` }} />
							</span>
							<span class={css.match}>{Math.round(match * 100)}%</span>
						</li>
					);
				})}
			</ul>
		</div>
	);
}

export default mount(Demo);
