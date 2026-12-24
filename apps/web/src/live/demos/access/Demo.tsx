// A sign-up flow in small, on made-up people. You are the staff on one side and a tester on the other.
import { Fragment } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { type DemoProps, mount } from "../../mount";
import styles from "./Demo.module.css";
import {
	addKeys,
	checkSpot,
	claim,
	example,
	newKey,
	pick,
	start,
	toggle,
	whoAmI,
} from "./rules";

const LOG_LINES = 3;

export function Demo({ live }: DemoProps) {
	const [state, setState] = useState(live ? start : example);
	const { people, me, keysLeft, answer, log } = state;
	const { name } = whoAmI(state);

	const stock = useRef<HTMLSpanElement>(null);
	const restocked = useRef(false);
	const restock = () => {
		restocked.current = true;
		setState(addKeys);
	};
	// "Add keys" goes away when it is pressed, so the focus moves to the number it changed.
	useLayoutEffect(() => {
		if (!restocked.current) return;
		restocked.current = false;
		stock.current?.focus({ preventScroll: true });
	});

	return (
		<div class={styles.access}>
			<div>
				<p class="small muted">Sign-up sheet</p>
				<ul class={styles.sheet} aria-label="Sign-up sheet">
					{people.map((person, i) => (
						<li key={person.name} class={i === me ? styles.me : undefined}>
							{live ? (
								<>
									<button
										class={`s-press ${styles.name}`}
										type="button"
										aria-pressed={i === me}
										onClick={() => setState((now) => pick(now, i))}
									>
										{person.name}
									</button>
									<button
										class="s-toggle"
										type="button"
										role="switch"
										aria-checked={person.selected}
										aria-label={`${person.name} is selected`}
										onClick={() => setState((now) => toggle(now, i))}
									/>
								</>
							) : (
								<span class={styles.name}>{person.name}</span>
							)}
							<span class={`${styles.role} small muted`}>
								{person.selected && "Tester"}
							</span>
						</li>
					))}
				</ul>
			</div>
			<div>
				<p class="small muted">
					{live
						? `You are ${name}, in Discord`
						: `What ${name} sees in Discord`}
				</p>
				<div class={styles.message}>
					<strong>Playtest</strong>
					<p>
						Check your spot, then collect your key. Only you can see the answer.
					</p>
					{live && (
						<div class={`${styles.actions} s-chips`}>
							<button
								class="s-button s-button--run label"
								type="button"
								onClick={() => {
									const key = newKey();
									setState((now) => claim(now, key));
								}}
							>
								Get my key
							</button>
							<button
								class="s-chip"
								type="button"
								onClick={() => setState(checkSpot)}
							>
								Am I in?
							</button>
						</div>
					)}
				</div>
				{/* This element stays. The key makes each answer new inside it, so the same words are read out again. */}
				<div
					class={`${styles.message} ${styles.answer}`}
					role={live ? "status" : undefined}
				>
					{answer && (
						<Fragment key={answer.id}>
							<strong>{answer.title}</strong>
							<p>{answer.text}</p>
							{answer.key && <code>{answer.key}</code>}
						</Fragment>
					)}
				</div>
				<div class={`${styles.log} small muted`}>
					<p>Staff log</p>
					<span ref={stock} tabIndex={live ? -1 : undefined}>
						{keysLeft} {keysLeft === 1 ? "key" : "keys"} left
					</span>
					{live && keysLeft === 0 && (
						<button class="s-chip" type="button" onClick={restock}>
							Add keys
						</button>
					)}
				</div>
				<ul class={styles.lines} aria-label="Staff log">
					{log.length === 0 && <li>Nothing yet</li>}
					{log.slice(0, LOG_LINES).map((line, i) => (
						<li key={log.length - i}>{line}</li>
					))}
				</ul>
			</div>
		</div>
	);
}

export default mount(Demo);
