// Everything Live needs. scripts/site.ts imports this only when a visitor turns Live on.
import { startDeep } from "./deep";
import { startDemos } from "./demos";
import { extra, restFirstScreen, startPreparedIce } from "./first-screen";
import { reducedMotion } from "./kit";
import { startHomeMovement } from "./movement";
import { type Stop, startAll } from "./parts";
import { startSteps } from "./steps";

let prepared: Stop | undefined;

/** Draws the ice out of sight while the emblem turns, so the mode change stays smooth. */
export async function prepare(): Promise<void> {
	prepared ??= startPreparedIce();
	if (!document.hidden && !reducedMotion()) {
		await new Promise<void>((done) =>
			requestAnimationFrame(() =>
				requestAnimationFrame(() => setTimeout(done)),
			),
		);
	}
}

/** Undoes `prepare` when the visitor cancels or Live fails to load. */
export function forget(): void {
	prepared?.();
	prepared = undefined;
}

/** Demos further down start `later` milliseconds after the ones in view, so they don't get in the way of the change. */
export function start(later = 0): Stop {
	const ice = prepared;
	prepared = undefined;
	try {
		return startAll([
			() => startDemos(later),
			ice ? () => ice : startPreparedIce,
			...restFirstScreen,
			extra(startDeep),
			extra(startSteps),
			extra(startHomeMovement),
		]);
	} catch (error) {
		ice?.();
		throw error;
	}
}
