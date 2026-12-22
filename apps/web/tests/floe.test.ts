import { describe, expect, test } from "bun:test";
import {
	addNote,
	arrive,
	choose,
	type Desk,
	isWaiting,
	memberView,
	openDesk,
	reply,
	staffView,
	stillDesk,
	toggleOpen,
	write,
} from "../src/live/demos/floe/rules";

const current = (desk: Desk) => {
	const thread = desk.threads[desk.current];
	if (!thread) throw new Error("No conversation is chosen");
	return thread;
};
const member = (desk: Desk) => memberView(current(desk));
const staff = (desk: Desk) => staffView(current(desk));
const texts = (messages: { text: string }[]) => messages.map((m) => m.text);

describe("both sides", () => {
	test("a member's message appears in the staff view", () => {
		const desk = write(openDesk(), "Are you there?");
		expect(member(desk).at(-1)).toMatchObject({
			text: "Are you there?",
			mine: true,
		});
		expect(staff(desk).at(-1)).toMatchObject({
			text: "Are you there?",
			mine: false,
		});
	});

	test("a staff reply appears in the member view, with the name", () => {
		const desk = reply(openDesk(), "On it.", false);
		expect(member(desk).at(-1)).toMatchObject({
			text: "On it.",
			label: "Snowy",
			mine: false,
		});
		expect(staff(desk).at(-1)).toMatchObject({ label: "Snowy", mine: true });
	});

	test("an anonymous reply hides the name from the member only", () => {
		const desk = reply(openDesk(), "On it.", true);
		expect(member(desk).at(-1)?.label).toBe("Staff");
		expect(JSON.stringify(member(desk))).not.toContain("Snowy");
		expect(staff(desk).at(-1)?.label).toBe("Snowy, sent anonymously");
	});

	test("a staff note never reaches the member view", () => {
		let desk = addNote(openDesk(), "Third one today.");
		expect(staff(desk).at(-1)).toMatchObject({
			text: "Third one today.",
			label: "Staff only, not sent",
		});
		desk = write(reply(desk, "On it.", false), "Thanks");
		desk = toggleOpen(toggleOpen(arrive(desk, "Amna")));
		expect(texts(staff(desk))).toContain("Third one today.");
		expect(JSON.stringify(member(desk))).not.toContain("Third one today.");
		expect(member(desk)).toHaveLength(staff(desk).length - 1);
	});

	test("a note gets no answer", () => {
		expect(current(addNote(openDesk(), "Hm.")).typing).toBe(false);
	});

	test("blank messages are not sent", () => {
		const desk = openDesk();
		expect(write(desk, "  ")).toBe(desk);
		expect(reply(desk, "", false)).toBe(desk);
		expect(addNote(desk, "\t")).toBe(desk);
	});
});

describe("a reply on its way", () => {
	test("arrives in its own conversation after switching to another", () => {
		let desk = choose(reply(openDesk(), "Can you check?", false), 1);
		const before = staff(desk);
		desk = arrive(desk, "Amna");
		expect(staff(desk)).toEqual(before);
		expect(desk.news).toBe("Amna answered.");
		desk = choose(desk, 0);
		expect(texts(member(desk)).at(-1)).toBe("It's back. Thank you!");
		expect(desk.news).toBe("");
	});

	test("two conversations can each have one", () => {
		let desk = choose(reply(openDesk(), "One", false), 1);
		desk = reply(desk, "Two", false);
		expect(desk.threads.map((t) => t.typing)).toEqual([true, true, false]);
		desk = arrive(arrive(desk, "Bilal"), "Amna");
		expect(texts(staff(desk)).at(-1)).toBe("Here is the screenshot.");
		expect(texts(staff(choose(desk, 0))).at(-1)).toBe("It's back. Thank you!");
	});

	test("answers come in order, one at a time, until there are none", () => {
		let desk = reply(reply(openDesk(), "One", false), "Two", false);
		desk = arrive(arrive(desk, "Amna"), "Amna");
		expect(texts(member(desk)).slice(-2)).toEqual([
			"Two",
			"It's back. Thank you!",
		]);
		desk = arrive(reply(desk, "Three", false), "Amna");
		expect(texts(member(desk)).at(-1)).toBe("All good now.");
		expect(current(reply(desk, "Four", false)).typing).toBe(false);
	});

	test("closing stops it, and it comes after the next reply instead", () => {
		let desk = toggleOpen(reply(openDesk(), "One", false));
		expect(current(desk).typing).toBe(false);
		expect(arrive(desk, "Amna")).toBe(desk);
		desk = arrive(reply(toggleOpen(desk), "Two", false), "Amna");
		expect(texts(member(desk)).at(-1)).toBe("It's back. Thank you!");
	});
});

describe("a thread", () => {
	test("takes nothing while closed, and can be opened again", () => {
		const closed = toggleOpen(openDesk());
		expect(texts(member(closed)).at(-1)).toBe(
			"Thread closed. The conversation is saved for staff.",
		);
		expect(write(closed, "Hello")).toBe(closed);
		expect(reply(closed, "Hello", false)).toBe(closed);
		expect(addNote(closed, "Hello")).toBe(closed);
		const open = toggleOpen(closed);
		expect(texts(member(open)).at(-1)).toBe("Thread opened again");
		expect(texts(member(write(open, "Hello"))).at(-1)).toBe("Hello");
	});

	test("waits until staff reply. A note is not a reply", () => {
		let desk = openDesk();
		expect(isWaiting(current(desk))).toBe(true);
		desk = addNote(desk, "Looking into it.");
		expect(isWaiting(current(desk))).toBe(true);
		expect(isWaiting(current(toggleOpen(desk)))).toBe(false);
		desk = reply(desk, "On it.", false);
		expect(isWaiting(current(desk))).toBe(false);
		expect(isWaiting(current(arrive(desk, "Amna")))).toBe(true);
	});

	test("every message has its own id", () => {
		const desk = write(addNote(write(openDesk(), "a"), "b"), "c");
		const ids = current(desk).messages.map((m) => m.id);
		expect(new Set(ids).size).toBe(ids.length);
	});
});

test("a desk is never changed in place, so each start is a fresh one", () => {
	const desk = openDesk();
	const before = JSON.stringify(desk);
	toggleOpen(arrive(reply(write(desk, "a"), "b", false), "Amna"));
	expect(JSON.stringify(desk)).toBe(before);
});

test("the still shows a note to the staff side only", () => {
	expect(texts(staff(stillDesk()))).toEqual([
		"My event role disappeared after I changed my name.",
		"I've put your role back. Can you check?",
		"Third role problem today. Worth looking into.",
		"It's back. Thank you!",
	]);
	expect(member(stillDesk())).toHaveLength(3);
	expect(JSON.stringify(member(stillDesk()))).not.toContain("Third role");
});
