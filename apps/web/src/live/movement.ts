// Movement below the first screen on the home page (FR-16).
// Kept separate from project-page scene movement so both can evolve cleanly.
import { reducedMotion } from "./kit";
import { type Stop, startAll } from "./parts";

const BLEND_MS = 260;

/** Crossfades the outgoing project panel into the incoming one in Live. */
function startPanelBlend(picker: HTMLElement): Stop {
	const names = picker.querySelector<HTMLElement>(".s-picker__names");
	const show = picker.querySelector<HTMLElement>(".s-picker__show");
	if (!names || !show) return () => {};

	const calm = matchMedia("(prefers-reduced-motion: reduce)");
	const selectedPanel = (): HTMLElement | undefined => {
		const id = names.querySelector<HTMLInputElement>(
			'input[type="radio"]:checked',
		)?.id;
		if (!id) return undefined;
		const slug = id.startsWith("p-") ? id.slice(2) : id;
		return (
			show.querySelector<HTMLElement>(`[data-panel="${CSS.escape(slug)}"]`) ??
			undefined
		);
	};

	let current = selectedPanel();
	let leaving: HTMLElement | undefined;
	let leavingAnim: Animation | undefined;
	let enteringAnim: Animation | undefined;

	const clearLeaving = (): void => {
		const anim = leavingAnim;
		const panel = leaving;
		leavingAnim = undefined;
		leaving = undefined;
		anim?.cancel();
		if (panel) {
			delete panel.dataset.leaving;
			panel.inert = false;
			panel.removeAttribute("aria-hidden");
		}
	};

	const clearAll = (): void => {
		const anim = enteringAnim;
		enteringAnim = undefined;
		anim?.cancel();
		clearLeaving();
	};

	const readOpacity = (el: HTMLElement, fallback: number): number => {
		const value = Number.parseFloat(getComputedStyle(el).opacity);
		return Number.isFinite(value) ? value : fallback;
	};

	const onChange = (): void => {
		const next = selectedPanel();
		if (!next || next === current) return;
		const prev = current;
		current = next;
		if (reducedMotion() || !prev) {
			clearAll();
			return;
		}
		const prevStart = readOpacity(prev, 1);
		const nextStart = leaving === next ? readOpacity(next, 0) : 0;
		clearAll();
		leaving = prev;
		prev.dataset.leaving = "";
		prev.inert = true;
		prev.setAttribute("aria-hidden", "true");
		const out = prev.animate([{ opacity: prevStart }, { opacity: 0 }], {
			duration: BLEND_MS,
			easing: "ease-out",
			fill: "forwards",
		});
		const enter = next.animate([{ opacity: nextStart }, { opacity: 1 }], {
			duration: BLEND_MS,
			easing: "ease-out",
		});
		leavingAnim = out;
		enteringAnim = enter;
		void out.finished.then(
			() => {
				if (leavingAnim === out) clearLeaving();
			},
			() => {},
		);
		void enter.finished.then(
			() => {
				if (enteringAnim === enter) enteringAnim = undefined;
			},
			() => {},
		);
	};

	const onCalm = (): void => {
		if (calm.matches) clearAll();
	};

	names.addEventListener("change", onChange);
	calm.addEventListener("change", onCalm);
	return () => {
		names.removeEventListener("change", onChange);
		calm.removeEventListener("change", onCalm);
		clearAll();
	};
}

/** Softens each home section heading from cut letters to round ones the first time it enters view. */
function startHeadingSoften(home: HTMLElement): Stop {
	const parts = [...home.querySelectorAll<HTMLElement>(".part")];
	if (parts.length === 0) return () => {};

	const calm = matchMedia("(prefers-reduced-motion: reduce)");
	const softened = new WeakSet<HTMLElement>();
	let observer: IntersectionObserver | undefined;

	const stopWatching = (): void => {
		observer?.disconnect();
		observer = undefined;
		for (const part of parts) delete part.dataset.soft;
	};

	const startWatching = (skipVisible: boolean): void => {
		stopWatching();
		const targets = new Map<Element, HTMLElement>();
		for (const part of parts) {
			if (softened.has(part)) continue;
			const target = part.querySelector("h2.s-rule") ?? part;
			if (skipVisible) {
				const rect = target.getBoundingClientRect();
				if (rect.bottom > 0 && rect.top < innerHeight) {
					softened.add(part);
					continue;
				}
			}
			part.dataset.soft = "waiting";
			targets.set(target, part);
		}
		if (targets.size === 0) return;
		const nextObserver = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					const part = targets.get(entry.target);
					if (!part) continue;
					softened.add(part);
					part.dataset.soft = "done";
					nextObserver.unobserve(entry.target);
					targets.delete(entry.target);
				}
			},
			{ threshold: 0.5 },
		);
		observer = nextObserver;
		for (const target of targets.keys()) nextObserver.observe(target);
	};

	if (!reducedMotion()) startWatching(false);

	const onCalm = (): void => {
		if (calm.matches) stopWatching();
		else startWatching(true);
	};
	calm.addEventListener("change", onCalm);

	return () => {
		calm.removeEventListener("change", onCalm);
		stopWatching();
	};
}

export function startHomeMovement(): Stop {
	const home = document.querySelector<HTMLElement>(".home");
	if (!home) return () => {};
	const picker = home.querySelector<HTMLElement>(".s-picker.s-index");
	const tasks: (() => Stop)[] = [() => startHeadingSoften(home)];
	if (picker) tasks.push(() => startPanelBlend(picker));
	return startAll(tasks);
}
