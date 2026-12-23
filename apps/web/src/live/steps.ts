// "Play the steps" walks through an ordered project scene in Live. Choosing a step, a second press, or hiding the tab stops it.
import type { Stop } from "./parts";
import { startAll } from "./parts";

export interface PlayAction {
	index: number;
	delayMs: number | null;
}

/** Pure step progression for playback. Returns null when fewer than two steps exist or playback ends. */
export function nextPlayAction(
	current: number,
	count: number,
	starting = false,
): PlayAction | null {
	if (count < 2) return null;
	if (starting && current >= count - 1) {
		return { index: 0, delayMs: 1400 };
	}
	const index = current + 1;
	if (index >= count) return null;
	return { index, delayMs: index < count - 1 ? 2200 : null };
}

function startStepPlayer(el: HTMLElement): Stop {
	const button = el.querySelector<HTMLButtonElement>("[data-play]");
	const radios = [
		...el.querySelectorAll<HTMLInputElement>('input[name="step"]'),
	];
	if (!button || radios.length < 2) return () => {};

	const idleLabel = button.textContent ?? "Play the steps";
	let timer: ReturnType<typeof setTimeout> | undefined;
	const stop = () => {
		if (timer !== undefined) {
			clearTimeout(timer);
			timer = undefined;
		}
		if (button.textContent !== idleLabel) {
			button.textContent = idleLabel;
		}
	};
	const show = (index: number) => {
		const radio = radios[index];
		if (!radio) return;
		radio.checked = true;
		radio.dispatchEvent(
			new CustomEvent("change", { bubbles: true, detail: "played" }),
		);
	};
	const currentIndex = () => radios.findIndex((radio) => radio.checked);
	const schedule = (delayMs: number) => {
		timer = setTimeout(() => {
			timer = undefined;
			const action = nextPlayAction(currentIndex(), radios.length);
			if (!action) {
				stop();
				return;
			}
			show(action.index);
			if (action.delayMs !== null) schedule(action.delayMs);
			else stop();
		}, delayMs);
	};
	const onPress = () => {
		if (timer !== undefined) {
			stop();
			return;
		}
		const action = nextPlayAction(currentIndex(), radios.length, true);
		if (!action) return;
		button.textContent = "Stop";
		show(action.index);
		if (action.delayMs !== null) schedule(action.delayMs);
		else stop();
	};
	const onChange = (event: Event) => {
		if (!(event instanceof CustomEvent) || event.detail !== "played") {
			stop();
		}
	};
	const onClick = (event: MouseEvent) => {
		if ((event.target as Element | null)?.closest("label")) {
			stop();
		}
	};
	const onVisibilityChange = () => {
		if (document.hidden) stop();
	};

	button.addEventListener("click", onPress);
	el.addEventListener("change", onChange);
	el.addEventListener("click", onClick);
	document.addEventListener("visibilitychange", onVisibilityChange);
	el.dataset.playReady = "";

	return () => {
		stop();
		delete el.dataset.playReady;
		button.removeEventListener("click", onPress);
		el.removeEventListener("change", onChange);
		el.removeEventListener("click", onClick);
		document.removeEventListener("visibilitychange", onVisibilityChange);
	};
}

export function startSteps(): Stop {
	const groups = [...document.querySelectorAll<HTMLElement>("[data-steps]")];
	return startAll(groups.map((group) => () => startStepPlayer(group)));
}
