// Who gets in and who gets a key. Each function takes the state and returns the next one.

type Person = { name: string; selected: boolean; key?: string };

/** What the bot says to the person you are. Only they see it. */
type Answer = {
	/** Different for every answer, so two with the same words can be told apart. */
	id: number;
	title: string;
	text: string;
	key?: string;
};

export type Access = {
	people: Person[];
	/** Which of the people you are. */
	me: number;
	keysLeft: number;
	answer?: Answer;
	answered: number;
	/** What staff see, newest first. */
	log: string[];
};

const RESTOCK = 2;
// Without I, O, 0 and 1, which are easy to mix up. There are 32, so every byte is as likely to give each.
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Three testers and two keys, so the last one to ask finds none left. */
export const start: Access = {
	people: [
		{ name: "Amna", selected: true },
		{ name: "Bilal", selected: false },
		{ name: "Chen", selected: true },
		{ name: "Dana", selected: true },
		{ name: "Emir", selected: false },
	],
	me: 0,
	keysLeft: 2,
	answered: 0,
	log: [],
};

export function newKey(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(8));
	const letters = Array.from(bytes, (b) => LETTERS[b % LETTERS.length]);
	return `${letters.slice(0, 4).join("")}-${letters.slice(4).join("")}`;
}

/** The person you are. */
export function whoAmI({ people, me }: Access): Person {
	const person = people[me];
	if (!person) throw new Error(`Nobody at ${me}`);
	return person;
}

const change = (people: Person[], i: number, to: Partial<Person>) =>
	people.map((person, at) => (at === i ? { ...person, ...to } : person));

const reply = (state: Access, title: string, text: string, key?: string) => ({
	...state,
	answer: { id: state.answered + 1, title, text, key },
	answered: state.answered + 1,
});

const note = (state: Access, ...lines: string[]) => ({
	...state,
	log: [...lines, ...state.log],
});

/** Be someone else on the sheet. */
export function pick(state: Access, i: number): Access {
	return { ...state, me: i, answer: undefined };
}

/** Staff select someone, or take back their role and key. */
export function toggle(state: Access, i: number): Access {
	const person = state.people[i];
	if (!person) return state;
	const { name, selected, key } = person;
	const next: Access = {
		...state,
		people: change(state.people, i, { selected: !selected, key: undefined }),
		answer: i === state.me ? undefined : state.answer,
	};
	if (!selected) {
		return note(next, `${name} was selected and got the Tester role`);
	}
	const lost = `${name} lost the Tester role`;
	// Its tester has seen the key, so nobody else can have it: it doesn't go back to the stock.
	return key
		? note(next, `${name}'s key was revoked and is used up`, lost)
		: note(next, lost);
}

/** "Am I in?" */
export function checkSpot(state: Access): Access {
	return whoAmI(state).selected
		? reply(
				state,
				"You are in!",
				"You were selected and your tester role is active.",
			)
		: reply(
				state,
				"No spot yet",
				"You are not on the selected list. Watch the announcements channel.",
			);
}

/** "Get my key". The key given is used only if a new one is due. */
export function claim(state: Access, key: string): Access {
	const { name, selected, key: mine } = whoAmI(state);
	if (!selected) {
		return note(
			reply(state, "Not available", "Only selected testers can claim a key."),
			`${name} was refused a key: not selected`,
		);
	}
	if (mine) {
		return note(
			reply(
				state,
				"Your key, again",
				"One key each, so this is the same one.",
				mine,
			),
			`${name} looked at their key again`,
		);
	}
	if (state.keysLeft === 0) {
		return note(
			reply(
				state,
				"No keys left",
				"There are no free keys right now. Staff have been told.",
			),
			`${name} needs help: no free keys`,
		);
	}
	return note(
		{
			...reply(state, "Your key", "For this test only. Do not share it.", key),
			people: change(state.people, state.me, { key }),
			keysLeft: state.keysLeft - 1,
		},
		`${name} claimed a key`,
	);
}

/** Staff put more keys in the stock. */
export function addKeys(state: Access): Access {
	return note(
		{ ...state, keysLeft: state.keysLeft + RESTOCK },
		`Staff added ${RESTOCK} keys`,
	);
}

/** What the still shows: Amna has just claimed her key. */
export const example: Access = claim(
	{ ...start, log: ["Import finished: 3 testers, 0 problems"] },
	"K7QF-2MXD",
);
