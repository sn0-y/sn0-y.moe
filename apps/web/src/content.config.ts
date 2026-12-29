import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** The seven projects. The text is `docs/content.md`; change it there first. The body holds the five answers. */
const work = defineCollection({
	loader: glob({ base: "./src/content/work", pattern: "*.md" }),
	schema: ({ image }) =>
		z.strictObject({
			title: z.string(),
			summary: z.string(),
			status: z.enum(["live", "in-development", "not-in-use"]),
			order: z.number().int(),
			facts: z.array(z.strictObject({ label: z.string(), value: z.string() })),
			stepsTitle: z.string(),
			/** False when the steps are versions to compare, so nothing suggests an order. */
			stepsOrdered: z.boolean().default(true),
			steps: z.array(z.strictObject({ name: z.string(), text: z.string() })),
			links: z
				.array(z.strictObject({ label: z.string(), url: z.url() }))
				.default([]),
			image: image(),
			/** The same picture for the dark themes, when it needs one. */
			imageDark: image().optional(),
			imageAlt: z.string(),
			/** Its folder in `src/live/demos`. */
			demo: z.string().optional(),
		}),
});

export const collections = { work };
