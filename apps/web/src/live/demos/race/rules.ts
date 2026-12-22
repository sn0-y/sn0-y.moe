// A draw with one ticket for each day checked in. The finishing order is drawn first. The race only plays it out.

export type Person = { name: string; days: number };

/** Someone in the race. `id` is their row in the list, which also decides their lane and colour. */
export type Entrant = Person & { id: number };

type Cart = Entrant & {
	/** How it runs. This changes the way to its place, never the place. */
	style: string;
	/** When it crosses the line, in seconds. */
	end: number;
	/** How much of the way it has covered after each part of its time. */
	path: number[];
};

export type Race = { order: Cart[]; lanes: Cart[] };

/** A cart as it is drawn. `position` goes from 0 at the start to 1 at the line. */
export type Lane = {
	id: number;
	name: string;
	position: number;
	style?: string;
	/** Once it has finished. */
	place?: number;
};

/** A whole number from 0 up to, but not including, `below`. */
export type Random = (below: number) => number;

export const MAX_DAYS = 7;
export const PEOPLE: Person[] = [
	{ name: "Amna", days: 5 },
	{ name: "Bilal", days: 2 },
	{ name: "Chen", days: 7 },
	{ name: "Dana", days: 1 },
	{ name: "Emir", days: 4 },
	{ name: "Farah", days: 6 },
];

/** A race runs from START to END, in seconds. Nothing moves before 0. */
export const START = -1.6;
export const END = 8.6;
/** When the winner crosses the line, and the time between two places. */
const FIRST = 6.3;
const GAP = 0.27;
/** From here to the line the leader is shown in slow motion. */
const PHOTO = 0.93;
const SLOW = 0.28;

const PARTS = 60;
/** How even each style runs, and its speed after a fraction `f` of its time. */
const STYLES: { name: string; jitter: number; speed: (f: number) => number }[] =
	[
		{ name: "Front runner", jitter: 0.7, speed: (f) => 1.35 - 0.6 * f },
		{ name: "Closer", jitter: 0.7, speed: (f) => (f < 0.6 ? 0.8 : 1.45) },
		{ name: "Stalker", jitter: 0.7, speed: (f) => (f < 0.65 ? 0.95 : 1.3) },
		{ name: "Steady", jitter: 0.4, speed: () => 1 },
		{ name: "Wildcard", jitter: 1.3, speed: () => 1 },
	];

const UINT32 = 2 ** 32;

export const randomBelow: Random = (below) => {
	// The numbers left over at the top would make the first few results more likely, so draw again.
	const limit = UINT32 - (UINT32 % below);
	const box = new Uint32Array(1);
	let value: number;
	do {
		[value = 0] = crypto.getRandomValues(box);
	} while (value >= limit);
	return value % below;
};

/** Those with a name and at least one day. */
export function enter(people: Person[]): Entrant[] {
	return people
		.map(({ name, days }, id) => ({ id, name: name.trim(), days }))
		.filter(({ name, days }) => name && days > 0);
}

/**
 * Draws tickets until everyone has a place. Once someone is drawn, their other tickets leave the hat.
 * Takes the number of tickets each has, and returns their indexes, first place first.
 */
export function drawOrder(tickets: number[], random: Random): number[] {
	const hat = tickets.flatMap((count, i) => Array<number>(count).fill(i));
	const order: number[] = [];
	while (hat.length > 0) {
		const owner = hat[random(hat.length)] as number;
		order.push(owner);
		hat.splice(hat.indexOf(owner), tickets[owner] as number);
	}
	return order;
}

function planCart(entrant: Entrant, place: number, random: Random): Cart {
	const fraction = () => random(UINT32) / UINT32;
	const style = STYLES[random(STYLES.length)] as (typeof STYLES)[number];
	// Less than GAP is added, so nobody can overtake at the line.
	const end = FIRST + place * GAP + fraction() * 0.12;
	let covered = 0;
	let drift = 0;
	const path = Array.from({ length: PARTS }, (_, part) => {
		drift = drift * 0.75 + (fraction() - 0.5) * style.jitter;
		covered += Math.max(0.25, style.speed(part / PARTS) + drift * 0.6);
		return covered;
	});
	return {
		...entrant,
		style: style.name,
		end,
		path: path.map((sum) => sum / covered),
	};
}

/** Settles the finishing order, and only then how each cart gets there. */
export function planRace(
	entrants: Entrant[],
	random: Random = randomBelow,
): Race {
	const order = drawOrder(
		entrants.map(({ days }) => days),
		random,
	).map((i, place) => planCart(entrants[i] as Entrant, place, random));
	return { order, lanes: order.toSorted((a, b) => a.id - b.id) };
}

function positionAt({ end, path }: Cart, t: number): number {
	const parts = Math.min(1, Math.max(0, t / end)) * PARTS;
	const done = Math.floor(parts);
	const from = path[done - 1] ?? 0;
	return from + ((path[done] ?? 1) - from) * (parts - done);
}

const leadAt = (race: Race, t: number) =>
	Math.max(...race.lanes.map((cart) => positionAt(cart, t)));

export function lanesAt(race: Race, t: number): Lane[] {
	return race.lanes.map((cart) => {
		const position = positionAt(cart, t);
		return {
			id: cart.id,
			name: cart.name,
			position,
			style: cart.style,
			place: position < 1 ? undefined : race.order.indexOf(cart) + 1,
		};
	});
}

/** The time of the race after `seconds` have passed for the visitor. */
export function advance(race: Race, t: number, seconds: number): number {
	const lead = leadAt(race, t);
	return t + seconds * (lead > PHOTO && lead < 1 ? SLOW : 1);
}

/** What to say about the race at that time. */
export function say(race: Race, t: number): string {
	if (t < 0) return `The result is already fixed. ${Math.ceil(-t)}`;
	const [first, second] = race.order;
	if (t >= END) return `${first?.name} wins. Second: ${second?.name}.`;
	const lead = leadAt(race, t);
	if (lead >= 1) return `${first?.name} wins`;
	if (lead > PHOTO) return "Photo finish";
	return `${race.lanes.find((cart) => positionAt(cart, t) === lead)?.name} leads`;
}

export function sayTickets(people: Person[]): string {
	const count = enter(people).reduce((sum, { days }) => sum + days, 0);
	return `One ticket per day: ${count} ${count === 1 ? "ticket" : "tickets"} in the hat.`;
}
