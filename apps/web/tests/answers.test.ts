import { expect, test } from "bun:test";
import { answers } from "../src/lib/answers";

test("each heading becomes a question, with everything up to the next one", () => {
	expect(
		answers(
			'<h2 id="a">Who?</h2>\n<p>Me.</p>\n<p>And you.</p>\n<h2>Why?</h2><p>So.</p>',
		),
	).toEqual([
		{ question: "Who?", html: "<p>Me.</p>\n<p>And you.</p>" },
		{ question: "Why?", html: "<p>So.</p>" },
	]);
});

test("text that would get lost stops the build", () => {
	expect(() => answers("<p>Hello</p><h2>Who?</h2><p>Me.</p>")).toThrow(
		"Text before the first question",
	);
});
