import { useEffect, useRef, useState } from "preact/hooks";
import { reducedMotion } from "../../kit";
import { type DemoProps, mount } from "../../mount";
import css from "./Demo.module.css";
import {
	advance,
	begin,
	FIRST_STORY,
	HINT,
	isCut,
	isServer,
	LINKS,
	type Off,
	PARTS,
	type PartId,
	partOf,
	type ServerId,
	STILL,
	STORIES,
	type StoryId,
	switched,
	type Tale,
} from "./rules";

/** In milliseconds. The dots are timed in the stylesheet to arrive when TRIP is over. */
const TRIP = 1400;
const REST = 500;
/** Persists across Live -> Frozen -> Live toggles on the same page so auto-play happens only once. */
let autoPlayed = false;

type View = {
	off: Off;
	/** What is said while no story is told. */
	message: string;
	tale?: Tale;
	/** Counts the stories, so telling the same one again starts its dots again. */
	run: number;
};

function Part({ name, caption }: { name: string; caption: string }) {
	return (
		<>
			<svg viewBox="-50 -50 100 100" aria-hidden="true">
				<path class="f-0" d="M0-46L40-23V23L0 46L-40 23V-23Z" />
				{/* These fade when the server is off. The one behind them doesn't, so no line shows through. */}
				<g>
					<path class="f-d" d="M0-46L40-23V23L0 46L-40 23V-23Z" />
					<path class="f-l" d="M0-46L40-23L0 0L-40-23Z" />
					<path class="f-m" d="M0 0L40-23V23L0 46Z" />
				</g>
			</svg>
			<strong>{name}</strong>
			<span>{caption}</span>
		</>
	);
}

/** Three dots on their way from one part to another, or turned away before they get there. */
function Dots({ from, to, refused }: NonNullable<Tale["steps"][0]["path"]>) {
	const [a, b] = [partOf(from), partOf(to)];
	return (
		<div
			class={css.dots}
			data-refused={refused}
			style={`--x0:${a.x}%;--y0:${a.y}%;--x1:${b.x}%;--y1:${b.y}%`}
			aria-hidden="true"
		>
			<i />
			<i />
			<i />
		</div>
	);
}

export function Demo({ live }: DemoProps) {
	const [{ off, message, tale, run }, setView] = useState<View>({
		off: new Set(),
		message: HINT,
		run: 0,
	});
	const mapRef = useRef<HTMLDivElement>(null);
	const touched = useRef(false);

	useEffect(() => {
		if (!tale || advance(tale) === tale) return;
		const timer = setTimeout(
			() =>
				setView((view) =>
					// Something else may have been pressed just before this.
					view.tale === tale ? { ...view, tale: advance(tale) } : view,
				),
			tale.moving ? TRIP : REST,
		);
		return () => clearTimeout(timer);
	}, [tale]);

	useEffect(() => {
		const map = mapRef.current;
		if (!live || !map) return;
		let inView = false;
		const cleanup = () => {
			observer.disconnect();
			document.removeEventListener("visibilitychange", maybePlay);
		};
		const maybePlay = () => {
			if (
				autoPlayed ||
				touched.current ||
				!inView ||
				document.hidden ||
				reducedMotion()
			) {
				return;
			}
			autoPlayed = true;
			cleanup();
			setView((view) => {
				if (touched.current || view.tale || view.off.size > 0) return view;
				return {
					...view,
					tale: begin(FIRST_STORY, view.off, { still: false }),
					run: view.run + 1,
				};
			});
		};
		const observer = new IntersectionObserver(
			(entries) => {
				inView = entries.at(-1)?.isIntersecting ?? false;
				if (inView) maybePlay();
			},
			{ threshold: 0.2 },
		);
		observer.observe(map);
		document.addEventListener("visibilitychange", maybePlay);
		return cleanup;
	}, [live]);

	const tell = (story: StoryId) => {
		touched.current = true;
		setView((view) => ({
			...view,
			tale: begin(story, view.off, { still: reducedMotion() }),
			run: view.run + 1,
		}));
	};

	const flip = (id: ServerId) => {
		touched.current = true;
		setView((view) => {
			const now = new Set(view.off);
			if (!now.delete(id)) now.add(id);
			return { off: now, message: switched(id, now), run: view.run };
		});
	};

	const told = tale?.steps.slice(0, tale.shown) ?? [];
	const path = told.at(-1)?.path;
	const isFollowed = (a: PartId, b: PartId) =>
		told.some(
			({ path }) =>
				path &&
				((path.from === a && path.to === b) ||
					(path.from === b && path.to === a)),
		);
	const arrival = (id: PartId) =>
		path?.to === id && !tale?.moving
			? path.refused
				? "refused"
				: "arrived"
			: undefined;

	return (
		<>
			<div class={css.map} ref={mapRef}>
				{/* Drawn in percentages, like the parts, so the lines meet them at every width. */}
				<svg
					class={css.lines}
					viewBox="0 0 100 100"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					{LINKS.map(([a, b]) => (
						<line
							key={`${a}-${b}`}
							x1={partOf(a).x}
							y1={partOf(a).y}
							x2={partOf(b).x}
							y2={partOf(b).y}
							data-link={`${a}-${b}`}
							data-followed={isFollowed(a, b) || undefined}
							data-cut={isCut(a, b, off) || undefined}
						/>
					))}
				</svg>
				{tale?.moving && path && (
					<Dots key={`${run}-${tale.shown}`} {...path} />
				)}
				<ul>
					{PARTS.map(({ id, name, caption, x, y }) => (
						<li
							key={id}
							class={isServer(id) ? `${css.part} ${css.server}` : css.part}
							style={`left:${x}%;top:${y}%`}
							data-arrival={arrival(id)}
						>
							{live && isServer(id) ? (
								<button
									type="button"
									role="switch"
									aria-checked={!off.has(id)}
									onClick={() => flip(id)}
								>
									<Part name={name} caption={caption} />
								</button>
							) : (
								<Part name={name} caption={caption} />
							)}
						</li>
					))}
				</ul>
			</div>
			{live ? (
				<>
					{/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for form fields, and these are buttons. */}
					<div
						class={`s-chips ${css.stories}`}
						role="group"
						aria-label="What happens when"
					>
						{(Object.keys(STORIES) as StoryId[]).map((id) => (
							<button
								key={id}
								class="s-chip"
								type="button"
								aria-pressed={tale?.story === id}
								onClick={() => tell(id)}
							>
								{STORIES[id].name}
							</button>
						))}
					</div>
					{/* Not atomic, so a screen reader reads each new sentence and not the ones before it again. */}
					<p class={css.say} role="status" aria-atomic="false">
						{(tale ? told.map((step) => step.words) : [message]).map(
							(words, i) => (
								<span key={`${i}-${words}`}>{i ? ` ${words}` : words}</span>
							),
						)}
					</p>
				</>
			) : (
				<p class={css.say}>{STILL}</p>
			)}
		</>
	);
}

export default mount(Demo);
