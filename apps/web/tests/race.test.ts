import { expect, spyOn, test } from "bun:test";
import {
	advance,
	drawOrder,
	END,
	enter,
	lanesAt,
	PEOPLE,
	planRace,
	type Random,
	randomBelow,
	say,
	sayTickets,
} from "../src/live/demos/race/rules";

/** The same numbers on every run, so a test can't fail by chance (mulberry32). */
function seeded(seed: number): Random {
	let state = seed;
	return (below) => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * below);
	};
}
const races = Array.from({ length: 200 }, (_, seed) =>
	planRace(enter(PEOPLE), seeded(seed)),
);

test("random numbers come from crypto, and the ones that would favour someone are thrown away", () => {
	const values = [2 ** 32 - 1, 2 ** 32 - 2, 7];
	const source = spyOn(crypto, "getRandomValues").mockImplementation(((
		box: Uint32Array,
	) => {
		box[0] = values.shift() ?? 0;
		return box;
	}) as typeof crypto.getRandomValues);
	// 2 ** 32 is one more than a multiple of 5, so only its last number is left over.
	expect(randomBelow(5)).toBe(4);
	expect(source).toHaveBeenCalledTimes(2);
	source.mockRestore();
});

test("random numbers stay below the limit and reach all of it", () => {
	const seen = new Set(Array.from({ length: 500 }, () => randomBelow(6)));
	expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5]);
});

test("someone without a name or a day isn't in the race", () => {
	expect(
		enter([
			{ name: "Amna", days: 0 },
			{ name: "  ", days: 3 },
			{ name: " Chen ", days: 2 },
		]),
	).toEqual([{ id: 2, name: "Chen", days: 2 }]);
});

test("each ticket belongs to one person, and a drawn person's tickets leave the hat", () => {
	const hats: number[] = [];
	const lastTicket: Random = (below) => {
		hats.push(below);
		return below - 1;
	};
	expect(drawOrder([1, 3, 2], lastTicket)).toEqual([2, 1, 0]);
	expect(hats).toEqual([6, 4, 1]);
	expect(drawOrder([1, 3, 2], () => 0)).toEqual([0, 1, 2]);
	// Tickets 0, 1 to 3, and 4 to 5.
	const firsts = [0, 1, 2, 3, 4, 5].map(
		(ticket) => drawOrder([1, 3, 2], (below) => Math.min(ticket, below - 1))[0],
	);
	expect(firsts).toEqual([0, 1, 1, 1, 2, 2]);
});

test("more days means a better chance, in proportion", () => {
	const random = seeded(14);
	const wins = [0, 0, 0];
	for (let i = 0; i < 20_000; i++) {
		const [first = 0] = drawOrder([1, 2, 7], random);
		wins[first] = (wins[first] ?? 0) + 1;
	}
	for (const [i, days] of [1, 2, 7].entries()) {
		expect((wins[i] ?? 0) / 20_000).toBeCloseTo(days / 10, 1);
	}
});

test("the order is settled before the race is shown, and the race ends in it", () => {
	const days = PEOPLE.map((person) => person.days);
	for (const [seed, race] of races.entries()) {
		// The order comes from the first random numbers, before any that decide how a cart runs.
		expect(race.order.map(({ id }) => id)).toEqual(
			drawOrder(days, seeded(seed)),
		);
		const finished: string[] = [];
		for (let t = 0; t <= END; t += 1 / 60) {
			for (const lane of lanesAt(race, t)) {
				if (lane.place && !finished.includes(lane.name)) {
					finished.push(lane.name);
				}
			}
		}
		expect(finished).toEqual(race.order.map(({ name }) => name));
	}
});

test("carts keep their lanes, start at the line and only go forward", () => {
	for (const race of races) {
		let before = lanesAt(race, 0);
		expect(before.map(({ name }) => name)).toEqual(
			PEOPLE.map(({ name }) => name),
		);
		expect(before.every(({ position }) => position === 0)).toBe(true);
		for (let t = 0; t <= END; t += 0.05) {
			const now = lanesAt(race, t);
			// One check for all of them, because this runs for every cart at every step of every race.
			expect(
				now.every(
					({ position }, i) =>
						position >= (before[i]?.position ?? 0) && position <= 1,
				),
			).toBe(true);
			before = now;
		}
		expect(before.map(({ place }) => place).sort()).toEqual([1, 2, 3, 4, 5, 6]);
	}
});

test("the message follows the race, and the finish is slowed down", () => {
	const [race] = races;
	if (!race) throw new Error("No race");
	const winner = race.order[0]?.name;
	expect(say(race, -1.6)).toBe("The result is already fixed. 2");
	expect(say(race, -0.5)).toBe("The result is already fixed. 1");
	expect(advance(race, -1, 0.05)).toBeCloseTo(-0.95);

	const said: string[] = [];
	let slow = 0;
	for (let t = 0; t < END; ) {
		const next = advance(race, t, 0.01);
		const message = say(race, t);
		if (message === "Photo finish") slow++;
		expect(next - t).toBeCloseTo(message === "Photo finish" ? 0.0028 : 0.01);
		if (said.at(-1) !== message) said.push(message);
		t = next;
	}
	expect(slow).toBeGreaterThan(0);
	expect(said.slice(-2)).toEqual(["Photo finish", `${winner} wins`]);
	expect(said.slice(0, -2).every((text) => text.endsWith(" leads"))).toBe(true);
	expect(say(race, END)).toBe(
		`${winner} wins. Second: ${race.order[1]?.name}.`,
	);
});

test("counts the tickets of those in the race", () => {
	expect(sayTickets(PEOPLE)).toBe("One ticket per day: 25 tickets in the hat.");
	expect(
		sayTickets([
			{ name: "Amna", days: 1 },
			{ name: "", days: 7 },
		]),
	).toBe("One ticket per day: 1 ticket in the hat.");
});
