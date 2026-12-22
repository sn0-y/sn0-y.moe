export interface Answer {
	question: string;
	html: string;
}

/** Splits a project's rendered text into its questions: each `h2`, and what follows it. */
export function answers(html: string): Answer[] {
	const [before, ...parts] = html.split(/<h2[^>]*>(.*?)<\/h2>/);
	if (before?.trim()) throw new Error("Text before the first question");
	const found: Answer[] = [];
	for (let i = 0; i < parts.length; i += 2) {
		found.push({
			question: String(parts[i]),
			html: String(parts[i + 1]).trim(),
		});
	}
	return found;
}
