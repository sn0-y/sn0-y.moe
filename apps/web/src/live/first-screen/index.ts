// The moving first screen, and the clear glass of the menu on every page.
import type { Stop } from "../parts";
import { startEmblem } from "./emblem";
import { startGlass } from "./glass";
import { startIce } from "./ice";

/** These are only for looking at, so one that can't start is left out and the demos still run. */
export const extra = (start: () => Stop) => (): Stop => {
	try {
		return start();
	} catch (error) {
		console.error("Part of Live's look couldn't start.", error);
		return () => {};
	}
};

export const startPreparedIce = extra(startIce);
export const restFirstScreen = [startEmblem, startGlass].map(extra);
export const firstScreen = [startPreparedIce, ...restFirstScreen];
