// How three servers divide the work, and what happens when one is off.
// Roles only: no addresses, host names, port numbers or which client runs where (FR-13).

export type ServerId = "control" | "worker1" | "worker2";
export type PartId = ServerId | "github" | "visitors" | "discord" | "backups";
export type Off = ReadonlySet<ServerId>;

/** Where a part stands is in percent of the drawing. */
export type Part = {
	id: PartId;
	name: string;
	caption: string;
	x: number;
	y: number;
};

export const PARTS: Part[] = [
	{ id: "github", name: "GitHub", caption: "My code", x: 16, y: 11 },
	{
		id: "control",
		name: "Control server",
		caption: "Dokploy: builds and deploys",
		x: 50,
		y: 11,
	},
	{
		id: "worker1",
		name: "Worker 1",
		caption: "Client bots, PostgreSQL",
		x: 28,
		y: 50,
	},
	{
		id: "worker2",
		name: "Worker 2",
		caption: "Modmail, wikis, Redis",
		x: 72,
		y: 50,
	},
	{ id: "visitors", name: "Visitors", caption: "Open a site", x: 12, y: 90 },
	{
		id: "discord",
		name: "Discord",
		caption: "Members and messages",
		x: 50,
		y: 90,
	},
	{ id: "backups", name: "Backups", caption: "S3 storage", x: 88, y: 90 },
];

export const LINKS: [PartId, PartId][] = [
	["github", "control"],
	["control", "worker1"],
	["control", "worker2"],
	["visitors", "worker1"],
	["visitors", "worker2"],
	["worker1", "discord"],
	["worker2", "discord"],
	["worker1", "backups"],
	["worker2", "backups"],
];

export const STILL =
	"I used to connect the servers through a WireGuard mesh I configured by hand. Now each worker has its own Docker, Traefik and firewall, so it can run independently.";
export const HINT =
	"Pick something to follow, or press a server to switch it off.";

type Path = { from: PartId; to: PartId; refused?: boolean };
/** A step without a path is where the story stops, because a server is off. */
export type Step = { words: string; path?: Path };
export type StoryId = "push" | "visit" | "message" | "breakIn" | "backup";
export const FIRST_STORY: StoryId = "visit";

export const STORIES: Record<
	StoryId,
	{ name: string; steps: Required<Step>[] }
> = {
	push: {
		name: "I push an update",
		steps: [
			{
				path: { from: "github", to: "control" },
				words: "GitHub tells the control server there is new code.",
			},
			{
				path: { from: "control", to: "worker1" },
				words: "It signs in to a worker over SSH and swaps in the new version.",
			},
		],
	},
	visit: {
		name: "Someone opens a site",
		steps: [
			{
				path: { from: "visitors", to: "worker2" },
				words:
					"The address leads straight to the worker that runs it. The control server is never in the way.",
			},
			{
				path: { from: "worker2", to: "visitors" },
				words: "That worker's own Traefik handles HTTPS and answers.",
			},
		],
	},
	message: {
		name: "A member writes to a bot",
		steps: [
			{
				path: { from: "worker1", to: "discord" },
				words:
					"The bot calls out to Discord and keeps that line open, so nothing has to be let in.",
			},
			{
				path: { from: "discord", to: "worker1" },
				words: "Messages come back down the same line.",
			},
			{
				path: { from: "worker1", to: "discord" },
				words: "The bot answers.",
			},
		],
	},
	breakIn: {
		name: "Someone tries to break in",
		steps: [
			{
				path: { from: "visitors", to: "worker1", refused: true },
				words:
					"The firewall only lets in web traffic and my own SSH key. Keep guessing and fail2ban shuts you out.",
			},
		],
	},
	backup: {
		name: "A backup runs",
		steps: [
			{
				path: { from: "worker1", to: "backups" },
				words: "Databases are copied to S3, away from the server.",
			},
			{
				path: { from: "worker2", to: "backups" },
				words: "So a lost server is a restore, not a loss.",
			},
		],
	},
};

export function isServer(id: PartId): id is ServerId {
	return id === "control" || id === "worker1" || id === "worker2";
}

export function partOf(id: PartId): Part {
	const part = PARTS.find((p) => p.id === id);
	if (!part) throw new Error(`${id} is not on the drawing`);
	return part;
}

/** Whether nothing can pass between these two. */
export function isCut(a: PartId, b: PartId, off: Off): boolean {
	return [a, b].some((id) => isServer(id) && off.has(id));
}

const workersUp = (off: Off) =>
	(["worker1", "worker2"] as const).filter((id) => !off.has(id));

function stopsAt(id: ServerId, off: Off): Step {
	const rest =
		id === "control"
			? "Nothing new can be deployed until it is back."
			: workersUp(off).length > 0
				? "What runs on the other worker is not affected."
				: "The other worker is off too.";
	return { words: `${partOf(id).name} is off, so this stops here. ${rest}` };
}

/** The steps of a story, up to the first server that is off. */
export function follow(story: StoryId, off: Off): Step[] {
	const steps: Step[] = [];
	for (const step of STORIES[story].steps) {
		const dead = [step.path.from, step.path.to].find(
			(id): id is ServerId => isServer(id) && off.has(id),
		);
		if (dead) return [...steps, stopsAt(dead, off)];
		steps.push(step);
	}
	return steps;
}

/** What to say after this server was switched. `off` is how things are now. */
export function switched(id: ServerId, off: Off): string {
	const { name } = partOf(id);
	if (!off.has(id)) return `${name} is back.`;
	const [up, another] = workersUp(off);
	if (!up) {
		return off.has("control")
			? "All three servers are off, so everything is down until a worker is back or restored. The backups are safe in S3."
			: "Both workers are off, so everything on them is down until a worker is back or restored. The control server keeps running, and the backups are safe in S3.";
	}
	if (id !== "control") {
		return `${name} is off, and only what runs on it goes down. The other worker does not notice.`;
	}
	const running = another
		? "Every bot and site keeps running."
		: `What runs on ${partOf(up).name} keeps running.`;
	return `The control server is off. ${running} I just cannot deploy until it is back.`;
}

/** A story being told: `shown` steps so far, the last one still on its way while `moving`. */
export type Tale = {
	story: StoryId;
	steps: Step[];
	shown: number;
	moving: boolean;
};

/** Starts a story. With `still`, for reduced motion, all of it is told at once. */
export function begin(story: StoryId, off: Off, { still = false } = {}): Tale {
	const steps = follow(story, off);
	return still
		? { story, steps, shown: steps.length, moving: false }
		: { story, steps, shown: 1, moving: Boolean(steps[0]?.path) };
}

/** Arrives, or goes on to the next step. Returns the same tale once it is over. */
export function advance(tale: Tale): Tale {
	if (tale.moving) return { ...tale, moving: false };
	const next = tale.steps[tale.shown];
	if (!next) return tale;
	return { ...tale, shown: tale.shown + 1, moving: Boolean(next.path) };
}
