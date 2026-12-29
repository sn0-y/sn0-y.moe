import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Builds the site for the browser tests, unless dist is still what the last build made of the same files.
// It never removes or restores anything itself: `astro build` empties dist before it writes.

const web = join(import.meta.dirname, "../..");
const dist = join(web, "dist");
const cache = join(web, "node_modules/.cache");
const stamp = join(cache, "e2e-build.json");

/** Turbo's hash of everything the build reads, as turbo.json describes it. Undefined if Turbo can't say. */
async function inputs(): Promise<string | undefined> {
	const plan = Bun.spawn(
		["bunx", "turbo", "run", "build", "--filter=web", "--dry=json"],
		{ cwd: join(web, "../.."), stderr: "ignore" },
	);
	const text = await new Response(plan.stdout).text();
	if (await plan.exited) return;
	const { tasks }: { tasks: { taskId: string; hash: string }[] } =
		JSON.parse(text);
	return tasks.find(({ taskId }) => taskId === "web#build")?.hash;
}

/** One hash for the names and contents of all files in dist. */
async function output(): Promise<string> {
	const hash = createHash("sha256");
	const entries = await readdir(dist, { recursive: true, withFileTypes: true });
	const files = entries
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath, entry.name))
		.sort();
	for (const file of files)
		hash.update(`${file}\0`).update(await readFile(file));
	return hash.digest("hex");
}

const before = await inputs();
const last = await readFile(stamp, "utf8")
	.then(JSON.parse)
	.catch(() => undefined);
if (
	before &&
	last?.inputs === before &&
	last.output === (await output().catch(() => undefined))
) {
	console.log("The site is unchanged since its last build.");
} else {
	const build = Bun.spawn(["bun", "run", "build"], {
		cwd: web,
		stdout: "inherit",
		stderr: "inherit",
	});
	const code = await build.exited;
	if (code) process.exit(code);
	// Files edited while it was building: nobody knows which version is in dist.
	if (before && before === (await inputs())) {
		await mkdir(cache, { recursive: true });
		await writeFile(
			stamp,
			JSON.stringify({ inputs: before, output: await output() }),
		);
	}
}
