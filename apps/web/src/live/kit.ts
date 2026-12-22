// Shared by the demos.
import type { Stop } from "./parts";

/** The value of a design token, such as `--mark`, where this element sits. */
export function token(el: Element, name: `--${string}`): string {
	return getComputedStyle(el).getPropertyValue(name).trim();
}

/** Runs `f` after each change of theme. Drawings need it, because a canvas doesn't follow CSS. */
export function onThemeChange(f: () => void): Stop {
	const watcher = new MutationObserver(f);
	watcher.observe(document.documentElement, {
		attributeFilter: ["data-theme"],
	});
	return () => watcher.disconnect();
}

/** Whether the device asks for less motion. Then show the result at once. */
export function reducedMotion(): boolean {
	return matchMedia("(prefers-reduced-motion: reduce)").matches;
}
