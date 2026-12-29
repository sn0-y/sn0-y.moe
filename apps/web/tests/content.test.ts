import { expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";

// The project text is written in docs/content.md first. These tests fail when the site says anything else.
const folder = new URL("../src/content/work/", import.meta.url);
const copy = readFileSync(
	new URL("../../../docs/content.md", import.meta.url),
	"utf8",
);

const demos = readdirSync(new URL("../src/live/demos/", import.meta.url));

interface Project {
	title: string;
	summary: string;
	status: string;
	order: number;
	facts: { label: string; value: string }[];
	stepsTitle: string;
	stepsOrdered?: boolean;
	steps: { name: string; text: string }[];
	links?: { label: string; url: string }[];
	image: string;
	imageDark?: string;
	imageAlt: string;
	demo?: string;
}

const projects = readdirSync(folder)
	.map((file) => {
		const [, data, body] =
			readFileSync(new URL(file, folder), "utf8").match(
				/^---\n([\s\S]+?)\n---\n([\s\S]+)$/,
			) ?? [];
		if (!data || !body) throw new Error(`${file} has no frontmatter or text`);
		return { file, body, ...(Bun.YAML.parse(data) as Project) };
	})
	.sort((a, b) => a.order - b.order);

/** What stands between two headings, or up to the end. */
function between(text: string, start: string, end: string): string {
	const found = text.split(start)[1];
	if (found === undefined) throw new Error(`content.md has no "${start}"`);
	return found.split(end)[0] ?? "";
}

/** The cells of every table row, without the header and the line under it. */
function rows(text: string): string[][] {
	return text
		.split("\n")
		.filter((line) => line.startsWith("|"))
		.slice(2)
		.map((line) =>
			line
				.slice(1, -1)
				.split(" | ")
				.map((cell) => cell.trim()),
		);
}

test("the seven projects are those of the Work table, in its order", () => {
	const table = rows(between(copy, "\n## Work\n", "\n## "));
	expect(projects).toHaveLength(7);
	expect(
		projects.map(({ order, title, summary }) => [
			String(order),
			title,
			summary,
		]),
	).toEqual(table.map((row) => row.slice(0, 3)));
});

const pages = between(copy, "\n## Project pages\n", "\n## ");

for (const project of projects) {
	const { title } = project;
	const section = between(pages, `\n### ${title}\n`, "\n### ");

	test(`${title}: every word comes from docs/content.md`, () => {
		expect(project.facts.map(({ label, value }) => [label, value])).toEqual(
			rows(section),
		);
		// The page, written the way content.md writes it, is the rest of the section.
		const links = project.links?.map(({ label, url }) => `[${label}](${url})`);
		const page = [
			`**${project.stepsTitle}**`,
			...project.steps.map(
				({ name, text }, i) => `${i + 1}. **${name}.** ${text}`,
			),
			project.body.replace(/^## (.+)$/gm, "**$1**"),
			links ? `Links: ${links.join(", ")}` : "",
		].join(" ");
		const rest = section.replace(/^\|.*$/gm, "");
		const words = (text: string) => text.split(/\s+/).filter(Boolean);
		expect(words(page)).toEqual(words(rest));
	});

	test(`${title}: answers the five questions, in order (FR-03)`, () => {
		expect(
			[...project.body.matchAll(/^## (.+)$/gm)].map(([, name]) => name),
		).toEqual([
			"Who needed it",
			"What was going wrong",
			"What I built",
			"One hard decision",
			"What happened next",
		]);
	});

	test(`${title}: its status says what its facts say (FR-03)`, () => {
		const status = project.facts.find(({ label }) => label === "Status")?.value;
		expect(status).toBeTruthy();
		expect(project.status === "in-development").toBe(
			status === "In development",
		);
		expect(project.status === "not-in-use").toBe(
			/not in use/i.test(String(status)),
		);
	});

	test(`${title}: its demo, if it has one, exists`, () => {
		if (project.demo !== undefined) expect(demos).toContain(project.demo);
	});

	test(`${title}: has its pictures, described`, () => {
		for (const path of [project.image, project.imageDark ?? project.image]) {
			expect(existsSync(new URL(path, folder)), path).toBe(true);
		}
		expect(project.imageAlt.length).toBeGreaterThan(20);
	});
}

test("only Playtest access has steps without an order", () => {
	expect(
		projects.filter((p) => p.stepsOrdered === false).map((p) => p.title),
	).toEqual(["Playtest access"]);
});
