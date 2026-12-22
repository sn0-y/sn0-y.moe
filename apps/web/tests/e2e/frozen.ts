/**
 * What a Frozen page may load: scripts/site.ts, which Astro names after the layout, and Vite's helper that
 * fetches Live when it is asked for. Anything else is demo or framework code (FR-02).
 */
export const isFrozenScript = (url: string) =>
	/\/_astro\/(Layout\.astro|preload-helper)[^/]*\.js$/.test(url);
