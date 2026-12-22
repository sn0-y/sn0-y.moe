// One conversation seen from both sides, with staff notes the member never sees.
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { reducedMotion } from "../../kit";
import { type DemoProps, mount } from "../../mount";
import css from "./Demo.module.css";
import {
	addNote,
	arrive,
	type Bubble,
	choose,
	type Desk,
	isWaiting,
	memberView,
	openDesk,
	reply,
	SNIPPETS,
	staffView,
	stillDesk,
	toggleOpen,
	write,
} from "./rules";

const TYPING_MS = 1400;

/** Brings the answer after a moment. One for each member who is typing, so it doesn't matter who is shown. */
function Typing({ onDone }: { onDone: () => void }) {
	const done = useRef(onDone);
	done.current = onDone;
	useEffect(() => {
		const timer = setTimeout(
			() => done.current(),
			reducedMotion() ? 0 : TYPING_MS,
		);
		return () => clearTimeout(timer);
	}, []);
	return null;
}

type LogProps = {
	label: string;
	messages: Bubble[];
	/** Who is typing, if anyone. */
	typing?: string;
	live: boolean;
};

function Log({ label, messages, typing, live }: LogProps) {
	const log = useRef<HTMLDivElement>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: each new line scrolls into view
	useLayoutEffect(() => {
		if (log.current) log.current.scrollTop = log.current.scrollHeight;
	}, [messages.length, typing]);

	return (
		<div
			class={`${css.log} ${live ? css.scrolls : ""}`}
			ref={log}
			role="log"
			aria-label={label}
			tabIndex={live ? 0 : undefined}
		>
			{messages.map(({ id, from, text, label, mine }) =>
				from === "system" ? (
					<p key={id} class={css.system}>
						{text}
					</p>
				) : (
					<div
						key={id}
						class={`${css.bubble} ${mine ? css.mine : ""} ${from === "note" ? css.note : ""}`}
					>
						{label && <small>{label}</small>}
						<span>{text}</span>
					</div>
				),
			)}
			{typing && (
				<div class={`${css.bubble} ${css.typing}`}>
					<span>
						<span class="vh">{typing} is typing</span>
						<i />
						<i />
						<i />
					</span>
				</div>
			)}
		</div>
	);
}

export function Demo({ live }: DemoProps) {
	const [desk, setDesk] = useState(live ? openDesk : stillDesk);
	const [asNote, setAsNote] = useState(false);
	const [anonymous, setAnonymous] = useState(false);
	/** What is typed but not sent, for each side of each conversation. */
	const [drafts, setDrafts] = useState<Record<string, string>>({});
	const memberInput = useRef<HTMLInputElement>(null);
	const staffInput = useRef<HTMLInputElement>(null);

	const thread = desk.threads[desk.current];
	if (!thread) return null;
	const { who, open, typing } = thread;

	const memberDraft = `member ${who}`;
	const staffDraft = `staff ${who}`;
	const setDraft = (key: string, text: string) =>
		setDrafts((all) => ({ ...all, [key]: text }));
	const focus = (field: typeof memberInput) =>
		field.current?.focus({ preventScroll: true });

	/** Sends a draft, and leaves its field ready for the next message. */
	const send =
		(
			key: string,
			field: typeof memberInput,
			next: (desk: Desk, text: string) => Desk,
		) =>
		(event: Event) => {
			event.preventDefault();
			const text = drafts[key] ?? "";
			setDesk((d) => next(d, text));
			setDraft(key, "");
			focus(field);
		};

	return (
		<div class={css.desk}>
			<div class={css.side}>
				<p class="small muted">Member, in Discord</p>
				<Log
					key={who}
					label="Member view"
					messages={memberView(thread)}
					live={live}
				/>
				{live && (
					<form
						class={css.send}
						onSubmit={send(memberDraft, memberInput, write)}
					>
						<input
							class="s-input"
							ref={memberInput}
							value={drafts[memberDraft] ?? ""}
							onInput={(event) =>
								setDraft(memberDraft, event.currentTarget.value)
							}
							type="text"
							aria-label="Write as the member"
							placeholder="Write as the member"
							autocomplete="off"
							maxLength={200}
							disabled={!open}
						/>
						<button
							class="s-button s-button--quiet label"
							type="submit"
							disabled={!open}
						>
							Send
						</button>
					</form>
				)}
			</div>
			<div class={css.side}>
				{live ? (
					<fieldset class={css.threads} aria-label="Conversations">
						{desk.threads.map((t, i) => (
							<button
								key={t.who}
								type="button"
								aria-pressed={i === desk.current}
								onClick={() => setDesk((d) => choose(d, i))}
							>
								{t.who}
								{isWaiting(t) && (
									<i>
										<span class="vh">, waiting</span>
									</i>
								)}
								{!t.open && <em>closed</em>}
							</button>
						))}
					</fieldset>
				) : (
					<p class="small muted">Staff, in a Discord ticket</p>
				)}
				<Log
					key={who}
					label="Staff view"
					messages={staffView(thread)}
					typing={typing ? who : undefined}
					live={live}
				/>
				{live && (
					<>
						<div class="s-chips">
							{SNIPPETS.map(({ name, text }) => (
								<button
									key={name}
									class="s-chip"
									type="button"
									disabled={!open}
									onClick={() => {
										setDraft(staffDraft, text);
										focus(staffInput);
									}}
								>
									{name}
								</button>
							))}
						</div>
						<form
							class={css.send}
							onSubmit={send(staffDraft, staffInput, (d, text) =>
								asNote ? addNote(d, text) : reply(d, text, anonymous),
							)}
						>
							<input
								class="s-input"
								ref={staffInput}
								value={drafts[staffDraft] ?? ""}
								onInput={(event) =>
									setDraft(staffDraft, event.currentTarget.value)
								}
								type="text"
								aria-label="Write as staff"
								placeholder={
									!open
										? "This thread is closed"
										: asNote
											? "Only staff will see this"
											: `Reply to ${who}`
								}
								autocomplete="off"
								maxLength={200}
								disabled={!open}
							/>
							<button
								class="s-button s-button--run label"
								type="submit"
								disabled={!open}
							>
								{asNote ? "Save note" : "Reply"}
							</button>
						</form>
						<div class="s-chips">
							<button
								class="s-chip"
								type="button"
								aria-pressed={asNote}
								onClick={() => setAsNote(!asNote)}
							>
								Staff note
							</button>
							<button
								class="s-chip"
								type="button"
								aria-pressed={anonymous}
								onClick={() => setAnonymous(!anonymous)}
							>
								Anonymous
							</button>
							<button
								class="s-chip"
								type="button"
								onClick={() => setDesk(toggleOpen)}
							>
								{open ? "Close thread" : "Open again"}
							</button>
						</div>
						<p class="vh" role="status">
							{desk.news}
						</p>
						{desk.threads
							.filter((t) => t.typing)
							.map((t) => (
								<Typing
									key={t.who}
									onDone={() => setDesk((d) => arrive(d, t.who))}
								/>
							))}
					</>
				)}
			</div>
		</div>
	);
}

export default mount(Demo);
