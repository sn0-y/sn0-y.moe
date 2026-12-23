import { expect, test } from "bun:test";
import {
	advance,
	begin,
	FIRST_STORY,
	follow,
	LINKS,
	PARTS,
	type ServerId,
	STILL,
	STORIES,
	type StoryId,
	switched,
	type Tale,
} from "../src/live/demos/servers/rules";

const none = new Set<ServerId>();
const off = (...ids: ServerId[]) => new Set(ids);
const ids = Object.keys(STORIES) as StoryId[];
const servers = ["control", "worker1", "worker2"] as const;
const words = (story: StoryId, without = none) =>
	follow(story, without).map((step) => step.words);

/** Every set of servers that can be off. */
const outages = Array.from({ length: 8 }, (_, bits) =>
	off(...servers.filter((_, i) => bits & (1 << i))),
);

test("every step of every story follows a line on the drawing and is explained", () => {
	const lines = LINKS.flatMap(([a, b]) => [`${a}-${b}`, `${b}-${a}`]);
	for (const id of ids) {
		expect(STORIES[id].steps.length).toBeGreaterThan(0);
		for (const { path, words } of follow(id, none)) {
			expect(lines).toContain(`${path?.from}-${path?.to}`);
			expect(words).toMatch(/^[A-Z].+\.$/);
		}
	}
});

test("a story stops at the first server that is off, and says what isn't affected", () => {
	expect(words("push", off("worker1"))).toEqual([
		"GitHub tells the control server there is new code.",
		"Worker 1 is off, so this stops here. What runs on the other worker is not affected.",
	]);
	expect(words("push", off("control"))).toEqual([
		"Control server is off, so this stops here. Nothing new can be deployed until it is back.",
	]);
	expect(follow("push", off("control"))[0]?.path).toBeUndefined();
});

test("a story that doesn't need the server that is off runs to its end", () => {
	expect(follow("visit", off("control", "worker1"))).toEqual(
		follow("visit", none),
	);
	expect(follow("message", off("control"))).toEqual(follow("message", none));
});

test("a story never says the other worker is fine when it is off too", () => {
	for (const id of ids) {
		const said = words(id, off("worker1", "worker2")).join(" ");
		expect(said).not.toContain("not affected");
		expect(said).toMatch(/The other worker is off too\.$|not a loss\.$/);
	}
});

test("only a break-in is refused", () => {
	const refused = ids.filter((id) =>
		follow(id, none).some((step) => step.path?.refused),
	);
	expect(refused).toEqual(["breakIn"]);
});

test("switching a server off says what stops and what keeps running", () => {
	expect(switched("control", off("control"))).toBe(
		"The control server is off. Every bot and site keeps running. I just cannot deploy until it is back.",
	);
	expect(switched("worker2", off("worker2"))).toBe(
		"Worker 2 is off, and only what runs on it goes down. The other worker does not notice.",
	);
	expect(switched("worker2", none)).toBe("Worker 2 is back.");
});

test("what is said to keep running really is on, whatever else is off", () => {
	for (const without of outages) {
		for (const id of without) {
			const said = switched(id, without);
			const down = servers.filter((server) => without.has(server));
			const workersDown = down.filter((server) => server !== "control");
			if (workersDown.length > 0) {
				expect(said).not.toContain("Every bot and site");
			}
			if (workersDown.length === 2) {
				expect(said).not.toContain("does not notice");
				expect(said).toContain("until a worker is back or restored");
				expect(said).toContain("backups");
			}
			if (without.has("control")) {
				expect(said).not.toContain("The control server keeps running");
			}
			if (id === "control" && workersDown.length === 1) {
				const up = without.has("worker1") ? "Worker 2" : "Worker 1";
				expect(said).toContain(`What runs on ${up} keeps running.`);
			}
		}
	}
});

test("a tale moves along each line, rests, then goes on to the next", () => {
	const seen: string[] = [];
	let tale: Tale = begin("push", none);
	for (let i = 0; i < 10; i++) {
		const next = advance(tale);
		seen.push(`${tale.shown} ${tale.moving ? "moving" : "there"}`);
		if (next === tale) break;
		tale = next;
	}
	expect(seen).toEqual(["1 moving", "1 there", "2 moving", "2 there"]);
});

test("a tale that can't start has nothing to move", () => {
	const tale = begin("push", off("control"));
	expect(tale).toMatchObject({ shown: 1, moving: false });
	expect(advance(tale)).toBe(tale);
});

test("without motion the whole tale is told at once", () => {
	const tale = begin("message", none, { still: true });
	expect(tale).toMatchObject({ shown: 3, moving: false });
	expect(advance(tale)).toBe(tale);
});

test("the first-view story exists and finishes within 5 seconds (FR-16, NFR-02)", () => {
	const steps = follow(FIRST_STORY, none);
	expect(STORIES[FIRST_STORY]).toBeDefined();
	expect(steps.length).toBeGreaterThan(0);
	const totalMs = steps.length * 1400 + (steps.length - 1) * 500;
	expect(totalMs).toBeLessThan(5000);
});

test("no address, host name or port number is written anywhere (FR-13)", () => {
	const text = [
		STILL,
		...PARTS.flatMap((part) => [part.name, part.caption]),
		...ids.flatMap((id) => [STORIES[id].name, ...words(id)]),
		...outages.flatMap((without) => [
			...servers.map((id) => switched(id, without)),
			...ids.flatMap((id) => words(id, without)),
		]),
	].join("\n");
	expect(text).not.toMatch(/\d{2,}|:\d|\w\.\w|\/\//);
});
