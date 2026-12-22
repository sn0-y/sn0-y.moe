import { reducedMotion } from "../kit";
import type { Stop } from "../parts";
import type { Point } from "./rules";

export type Moment = {
	/** The pointer in the window, unless it has left. */
	pointer: Point | undefined;
	/** Frames of a 60 Hz screen since the last one. */
	dt: number;
	/** The device asks for less motion: draw it at rest. */
	still: boolean;
};

const FRAME = 1000 / 60;

/**
 * Runs something that follows the pointer. `draw` moves it, draws it and says whether it still moves. It is
 * called only while something moves and `el` is on screen. `wake` draws it again.
 */
export function follow(
	el: Element,
	draw: (moment: Moment) => boolean,
): { wake: () => void; stop: Stop } {
	const calm = matchMedia("(prefers-reduced-motion: reduce)");
	let pointer: Point | undefined;
	let onScreen = false;
	let frame = 0;
	let last = 0;

	const next = (now: number) => {
		// A slow frame counts as two at most, so nothing jumps.
		const dt = last ? Math.min(2, (now - last) / FRAME) : 1;
		last = now;
		frame = 0;
		if (draw({ pointer, dt, still: reducedMotion() })) {
			frame = requestAnimationFrame(next);
		}
	};
	const wake = () => {
		if (frame || !onScreen) return;
		last = 0;
		frame = requestAnimationFrame(next);
	};
	const sleep = () => {
		cancelAnimationFrame(frame);
		frame = 0;
	};
	const moved = (event: PointerEvent) => {
		pointer = { x: event.clientX, y: event.clientY };
		if (!reducedMotion()) wake();
	};
	const left = () => {
		pointer = undefined;
		if (!reducedMotion()) wake();
	};
	const watcher = new IntersectionObserver((entries) => {
		onScreen = entries.at(-1)?.isIntersecting ?? false;
		if (onScreen) wake();
		else sleep();
	});

	const root = document.documentElement;
	addEventListener("pointermove", moved, { passive: true });
	// Also when a finger is lifted, or starts to scroll.
	root.addEventListener("pointerleave", left);
	calm.addEventListener("change", wake);
	watcher.observe(el);
	return {
		wake,
		stop() {
			watcher.disconnect();
			calm.removeEventListener("change", wake);
			root.removeEventListener("pointerleave", left);
			removeEventListener("pointermove", moved);
			onScreen = false;
			sleep();
		},
	};
}
