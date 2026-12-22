import { expect, test } from "bun:test";
import {
	type Access,
	addKeys,
	checkSpot,
	claim,
	example,
	newKey,
	pick,
	start,
	toggle,
} from "../src/live/demos/access/rules";

const [AMNA, BILAL, CHEN, DANA] = [0, 1, 2, 3];
const KEY = "AAAA-1111";
const OTHER = "BBBB-2222";

/** Chooses who you are, then asks for a key as them. */
const claimAs = (state: Access, i: number, key: string) =>
	claim(pick(state, i), key);
const person = (state: Access, i: number) => {
	const found = state.people[i];
	if (!found) throw new Error(`Nobody at ${i}`);
	return found;
};
/** Two keys for three testers, and the first two are gone. */
const empty = () => claimAs(claimAs(start, AMNA, KEY), CHEN, OTHER);

test("a selected tester claims one key, and staff see it", () => {
	const state = claim(start, KEY);
	expect(person(state, AMNA).key).toBe(KEY);
	expect(state.keysLeft).toBe(start.keysLeft - 1);
	expect(state.answer).toMatchObject({ title: "Your key", key: KEY });
	expect(state.log[0]).toBe("Amna claimed a key");
});

test("asking again shows the same key and takes no other", () => {
	const once = claim(start, KEY);
	const twice = claim(once, OTHER);
	expect(person(twice, AMNA).key).toBe(KEY);
	expect(twice.keysLeft).toBe(once.keysLeft);
	expect(twice.answer).toMatchObject({ title: "Your key, again", key: KEY });
	expect(twice.log[0]).toBe("Amna looked at their key again");
});

test("anyone who isn't selected is refused, and staff see it", () => {
	const state = claimAs(start, BILAL, KEY);
	expect(person(state, BILAL).key).toBeUndefined();
	expect(state.keysLeft).toBe(start.keysLeft);
	expect(state.answer?.title).toBe("Not available");
	expect(state.answer?.key).toBeUndefined();
	expect(state.log[0]).toBe("Bilal was refused a key: not selected");
});

test("someone who isn't selected is refused when no keys are left too", () => {
	const state = claimAs(empty(), BILAL, KEY);
	expect(state.answer?.title).toBe("Not available");
});

test("Am I in? answers from the sheet and changes nothing else", () => {
	const yes = checkSpot(start);
	const no = checkSpot(pick(start, BILAL));
	expect(yes.answer?.title).toBe("You are in!");
	expect(no.answer?.title).toBe("No spot yet");
	for (const state of [yes, no]) {
		expect(state.people).toEqual(start.people);
		expect(state.keysLeft).toBe(start.keysLeft);
		expect(state.log).toEqual(start.log);
	}
});

test("selecting gives the role, and then a key can be claimed", () => {
	const state = toggle(start, BILAL);
	expect(person(state, BILAL).selected).toBe(true);
	expect(state.log).toEqual(["Bilal was selected and got the Tester role"]);
	expect(person(claimAs(state, BILAL, KEY), BILAL).key).toBe(KEY);
});

test("deselecting takes back the role, and there is no key to mention", () => {
	const state = toggle(start, AMNA);
	expect(person(state, AMNA).selected).toBe(false);
	expect(state.log).toEqual(["Amna lost the Tester role"]);
});

test("a key that is taken back is used up, and the log says so", () => {
	const claimed = claim(start, KEY);
	const state = toggle(claimed, AMNA);
	expect(person(state, AMNA).key).toBeUndefined();
	expect(state.keysLeft).toBe(claimed.keysLeft);
	expect(state.log.slice(0, 2)).toEqual([
		"Amna's key was revoked and is used up",
		"Amna lost the Tester role",
	]);
	expect(claim(state, OTHER).answer?.title).toBe("Not available");
});

test("a tester selected again gets a new key, not the used one", () => {
	const again = toggle(toggle(claim(start, KEY), AMNA), AMNA);
	const state = claim(again, OTHER);
	expect(state.answer).toMatchObject({ title: "Your key", key: OTHER });
	expect(state.keysLeft).toBe(0);
});

test("with no keys left, the tester and the staff are told", () => {
	const state = claimAs(empty(), DANA, KEY);
	expect(state.keysLeft).toBe(0);
	expect(person(state, DANA).key).toBeUndefined();
	expect(state.answer?.title).toBe("No keys left");
	expect(state.log[0]).toBe("Dana needs help: no free keys");
});

test("with no keys left, a tester who has one can still see it", () => {
	const state = claimAs(empty(), AMNA, OTHER);
	expect(state.answer).toMatchObject({ title: "Your key, again", key: KEY });
});

test("staff add keys, and the tester who waited gets one", () => {
	const state = addKeys(claimAs(empty(), DANA, KEY));
	expect(state.keysLeft).toBe(2);
	expect(state.log[0]).toBe("Staff added 2 keys");
	expect(person(claim(state, KEY), DANA).key).toBe(KEY);
});

test("an answer goes away with the person it was for, and only then", () => {
	const state = claim(start, KEY);
	expect(pick(state, BILAL).answer).toBeUndefined();
	expect(toggle(state, AMNA).answer).toBeUndefined();
	expect(toggle(state, BILAL).answer).toBe(state.answer);
});

test("every answer is a new one, even with the same words", () => {
	const once = checkSpot(start);
	const twice = checkSpot(once);
	expect(twice.answer?.title).toBe(String(once.answer?.title));
	expect(twice.answer?.id).not.toBe(once.answer?.id);
	// Also after the first one has gone.
	expect(checkSpot(pick(once, AMNA)).answer?.id).not.toBe(once.answer?.id);
});

test("nothing changes the state it was given", () => {
	const before = structuredClone(start);
	addKeys(toggle(claim(start, KEY), AMNA));
	expect(start).toEqual(before);
});

test("keys are eight letters and digits that are hard to mix up", () => {
	const keys = Array.from({ length: 200 }, newKey);
	for (const key of keys) {
		expect(key).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
	}
	expect(new Set(keys).size).toBe(keys.length);
});

test("the still shows Amna with her key, one key left, and the staff log", () => {
	expect(person(example, example.me)).toEqual({
		name: "Amna",
		selected: true,
		key: "K7QF-2MXD",
	});
	expect(example.keysLeft).toBe(1);
	expect(example.answer).toMatchObject({ title: "Your key", key: "K7QF-2MXD" });
	expect(example.log).toEqual([
		"Amna claimed a key",
		"Import finished: 3 testers, 0 problems",
	]);
});
