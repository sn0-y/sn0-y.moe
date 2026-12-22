// Prize draw: enter names, and a race plays out a result that was settled before it began.
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { onThemeChange, reducedMotion } from "../../kit";
import { mount } from "../../mount";
import "./demo.css";
import { drawRace } from "./draw";
import {
	advance,
	END,
	enter,
	lanesAt,
	MAX_DAYS,
	PEOPLE,
	type Person,
	planRace,
	type Race,
	START,
	say,
	sayTickets,
} from "./rules";

export function Demo() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [people, setPeople] = useState(PEOPLE);
	const [race, setRace] = useState<Race>();
	const [running, setRunning] = useState(false);
	const [message, setMessage] = useState(sayTickets(PEOPLE));
	const [action, setAction] = useState("Start race");
	/** The time of the race. Not state, because it changes on every frame. */
	const time = useRef(START);

	const draw = () => {
		if (!canvas.current) return;
		const t = Math.max(0, time.current);
		const lanes = race
			? lanesAt(race, t)
			: enter(people).map(({ id, name }) => ({ id, name, position: 0 }));
		drawRace(canvas.current, lanes, t);
	};
	const latestDraw = useRef(draw);
	latestDraw.current = draw;

	// Before the page is painted, so the picture never lags behind the text.
	useLayoutEffect(() => latestDraw.current());

	useEffect(() => {
		const redraw = () => latestDraw.current();
		const resized = new ResizeObserver(redraw);
		if (canvas.current) resized.observe(canvas.current);
		const stopTheme = onThemeChange(redraw);
		// A canvas doesn't draw its text again when the font arrives.
		document.fonts.ready.then(redraw);
		return () => {
			resized.disconnect();
			stopTheme();
		};
	}, []);

	useEffect(() => {
		if (!race || !running) return;
		let last = performance.now();
		let frame = requestAnimationFrame(function next(now) {
			// After a pause, such as another browser tab, the race goes on from where it was.
			const seconds = Math.min(0.05, Math.max(0, (now - last) / 1000));
			last = now;
			time.current = advance(race, time.current, seconds);
			setMessage(say(race, time.current));
			latestDraw.current();
			if (time.current < END) {
				frame = requestAnimationFrame(next);
			} else {
				setRunning(false);
				setAction("Race again");
			}
		});
		return () => cancelAnimationFrame(frame);
	}, [race, running]);

	const start = () => {
		if (running) return;
		const entrants = enter(people);
		if (entrants.length < 2) {
			setMessage("At least two people need a name and a day.");
			return;
		}
		const planned = planRace(entrants);
		setRace(planned);
		if (reducedMotion()) {
			time.current = END;
			setMessage(`${planned.order[0]?.name} wins.`);
			setAction("Draw again");
		} else {
			time.current = START;
			setMessage(say(planned, START));
			setRunning(true);
		}
	};

	const change = (id: number, part: Partial<Person>) => {
		const changed = people.map((person, i) =>
			i === id ? { ...person, ...part } : person,
		);
		setPeople(changed);
		// A race that is running, with those who entered it, is played to the end.
		if (running) return;
		setRace(undefined);
		setMessage(sayTickets(changed));
	};

	const result = race?.order.map(({ name }) => name).join(", ");

	return (
		<div class="race">
			<div class="race__sides">
				<fieldset class="race__people">
					<legend class="small">Names and days checked in</legend>
					<ul>
						{people.map(({ name, days }, id) => (
							<li key={id}>
								{/* Off, because some browsers send what is typed away to check its spelling. */}
								<input
									class="s-input"
									type="text"
									aria-label={`Name ${id + 1}`}
									placeholder="Name"
									autocomplete="off"
									spellcheck={false}
									dir="auto"
									maxLength={24}
									value={name}
									onInput={(event) =>
										change(id, { name: event.currentTarget.value })
									}
								/>
								<input
									type="range"
									aria-label={`Days for ${name.trim() || `name ${id + 1}`}`}
									min={0}
									max={MAX_DAYS}
									value={days}
									onInput={(event) =>
										change(id, { days: event.currentTarget.valueAsNumber })
									}
								/>
								<span aria-hidden="true">{days}</span>
							</li>
						))}
					</ul>
				</fieldset>
				<div>
					<canvas
						ref={canvas}
						role="img"
						aria-label={
							race && !running
								? `Carts on ice, finished in this order: ${result}`
								: "Carts racing on ice"
						}
					/>
					<div class="race__bar">
						{/* Not disabled while it runs: that would take the focus away from a keyboard. */}
						<button
							class="s-button s-button--run label"
							type="button"
							aria-disabled={running}
							onClick={start}
						>
							{action}
						</button>
						<p role="status">{message}</p>
					</div>
				</div>
			</div>
		</div>
	);
}

export default mount(Demo);
