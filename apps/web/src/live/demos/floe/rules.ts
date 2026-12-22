// A support desk in small: every conversation is seen from two sides, and notes stay on the staff side.
// Nothing here changes a desk. Each function returns the next one.

type Message = {
	id: number;
	from: "member" | "staff" | "note" | "system";
	text: string;
	/** Who wrote it, for a staff reply. */
	name?: string;
	/** The member sees "Staff" instead of the name. */
	anonymous?: boolean;
};

export type Thread = {
	who: string;
	messages: Message[];
	/** What the member still has to say. One answer covers every reply sent while they type it. */
	answers: string[];
	open: boolean;
	/** The member is writing an answer. */
	typing: boolean;
};

export type Desk = {
	threads: Thread[];
	/** The place in `threads` of the conversation both sides show. */
	current: number;
	/** What just happened in a conversation that isn't shown. */
	news: string;
};

/** A message the way one side sees it. */
export type Bubble = Pick<Message, "id" | "from" | "text"> & {
	label?: string;
	mine: boolean;
};

export const SNIPPETS = [
	{ name: "Role fixed", text: "I've put your role back. Can you check?" },
	{ name: "Send proof", text: "Could you send me a screenshot?" },
	{ name: "Event time", text: "It starts on Friday at 18:00 UTC." },
];

const ROLE_LOST = "My event role disappeared after I changed my name.";

const add = (thread: Thread, message: Omit<Message, "id">): Thread => ({
	...thread,
	messages: [...thread.messages, { ...message, id: thread.messages.length }],
});

const thread = (who: string, said: string[], answers: string[]): Thread =>
	said.reduce((t, text) => add(t, { from: "member", text }), {
		who,
		messages: [],
		answers,
		open: true,
		typing: false,
	} as Thread);

/** The desk as Live starts it. */
export const openDesk = (): Desk => ({
	threads: [
		thread("Amna", [ROLE_LOST], ["It's back. Thank you!", "All good now."]),
		thread(
			"Bilal",
			["Hi, how do I report someone?", "They keep posting spam in #general."],
			["Here is the screenshot.", "Thanks for the quick help."],
		),
		thread(
			"Chen",
			["When does the next event start?"],
			["Perfect, see you there."],
		),
	],
	current: 0,
	news: "",
});

/** One finished conversation, for the still. */
export const stillDesk = (): Desk => ({
	threads: [
		(
			[
				{
					from: "staff",
					text: "I've put your role back. Can you check?",
					name: "Sara",
				},
				{ from: "note", text: "Third role problem today. Worth looking into." },
				{ from: "member", text: "It's back. Thank you!" },
			] as const
		).reduce<Thread>(add, thread("Amna", [ROLE_LOST], [])),
	],
	current: 0,
	news: "",
});

/** Changes the threads that match, and leaves the rest of the desk as it is. */
const change = (
	desk: Desk,
	matches: (thread: Thread, i: number) => boolean,
	to: (thread: Thread) => Thread,
): Desk =>
	desk.threads.some(matches)
		? {
				...desk,
				threads: desk.threads.map((t, i) => (matches(t, i) ? to(t) : t)),
			}
		: desk;

/** Adds to the chosen conversation, if it is open and there is something to add. */
const say = (
	desk: Desk,
	message: Omit<Message, "id">,
	after = (thread: Thread) => thread,
) =>
	change(
		desk,
		(t, i) => i === desk.current && t.open && message.text.trim() !== "",
		(t) => after(add(t, message)),
	);

export const write = (desk: Desk, text: string) =>
	say(desk, { from: "member", text });

export const addNote = (desk: Desk, text: string) =>
	say(desk, { from: "note", text });

/** The member starts to answer, if they have anything left to say. */
export const reply = (desk: Desk, text: string, anonymous: boolean) =>
	say(desk, { from: "staff", text, name: "Snowy", anonymous }, (t) => ({
		...t,
		typing: t.answers.length > 0,
	}));

/** The answer a member was typing, whichever conversation is shown by now. */
export function arrive(desk: Desk, who: string): Desk {
	const next = change(
		desk,
		(t) => t.who === who && t.typing,
		(t) => {
			const [text = "", ...answers] = t.answers;
			return {
				...add(t, { from: "member", text }),
				answers,
				typing: false,
			};
		},
	);
	const shown = next.threads[next.current]?.who === who;
	return next === desk || shown ? next : { ...next, news: `${who} answered.` };
}

export const choose = (desk: Desk, current: number): Desk => ({
	...desk,
	current,
	news: "",
});

/** Closing stops an answer on its way. It then follows the next staff reply. */
export const toggleOpen = (desk: Desk) =>
	change(
		desk,
		(_, i) => i === desk.current,
		(t) => ({
			...add(t, {
				from: "system",
				text: t.open
					? "Thread closed. The conversation is saved for staff."
					: "Thread opened again",
			}),
			open: !t.open,
			typing: false,
		}),
	);

/** Whether the member spoke last. A staff note doesn't answer them. */
export const isWaiting = ({ open, messages }: Thread) =>
	open &&
	messages.findLast(({ from }) => from === "member" || from === "staff")
		?.from === "member";

/** What the member sees: never a note, and no name on an anonymous reply. */
export const memberView = ({ messages }: Thread): Bubble[] =>
	messages
		.filter(({ from }) => from !== "note")
		.map(({ id, from, text, name, anonymous }) => ({
			id,
			from,
			text,
			label: anonymous ? "Staff" : name,
			mine: from === "member",
		}));

export const staffView = ({ messages }: Thread): Bubble[] =>
	messages.map(({ id, from, text, name, anonymous }) => ({
		id,
		from,
		text,
		label:
			from === "note"
				? "Staff only, not sent"
				: anonymous
					? `${name}, sent anonymously`
					: name,
		mine: from === "staff" || from === "note",
	}));
