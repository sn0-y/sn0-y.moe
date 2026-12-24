import { DEMO_FAILED, type Mount } from "./mount";
import { type Stop, startAll } from "./parts";

// A demo is found by the name of its folder, so adding one changes nothing here.
const modules = import.meta.glob<{ default: Mount }>("./demos/*/Demo.tsx", {
	eager: true,
});
function find(name = ""): Mount {
	const found = modules[`./demos/${name}/Demo.tsx`];
	if (!found) throw new Error(`There is no demo named "${name}".`);
	return found.default;
}

/** Puts the demo in place of the still. The still comes back when the demo is stopped, or if it breaks or doesn't exist. */
function startDemo(el: HTMLElement): Stop {
	const still = [...el.childNodes];
	let stopDemo: Stop | undefined;

	const stop = () => {
		el.removeEventListener(DEMO_FAILED, failed);
		try {
			stopDemo?.();
		} finally {
			el.replaceChildren(...still);
		}
	};
	const fail = (error: unknown) => {
		console.error(`The ${el.dataset.demo} demo stopped working.`, error);
		stop();
	};
	const failed = (event: Event) => fail((event as CustomEvent).detail);

	el.addEventListener(DEMO_FAILED, failed);
	el.replaceChildren();
	try {
		stopDemo = find(el.dataset.demo)(el);
	} catch (error) {
		fail(error);
	}
	return stop;
}

/** Starts each demo when it comes near the screen. It then keeps its state while others are looked at. */
export function startDemos(later = 0): Stop {
	const waiting = new Set<Element>();
	const running = new Map<Element, Stop>();
	const watch = (rootMargin: string) => {
		const observer = new IntersectionObserver(
			(entries) => {
				for (const { target, isIntersecting } of entries) {
					// This can still be called just after Live is turned off. Nothing is waiting then.
					if (!isIntersecting || !waiting.delete(target)) continue;
					observer.unobserve(target);
					const el = target as HTMLElement;
					running.set(el, startDemo(el));
				}
			},
			{ rootMargin },
		);
		for (const el of waiting) observer.observe(el);
		return observer;
	};
	let near: IntersectionObserver | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	return startAll([
		() => {
			// Observe every slot up front so partial-failure rollback stays consistent.
			const initial = watch(later ? "0px" : "600px");
			near = initial;
			return () => {
				clearTimeout(timer);
				near?.disconnect();
			};
		},
		...[...document.querySelectorAll("[data-demo]")].map((el) => () => {
			waiting.add(el);
			near?.observe(el);
			return () => {
				near?.unobserve(el);
				waiting.delete(el);
				running.get(el)?.();
			};
		}),
		() => {
			if (later > 0) {
				timer = setTimeout(() => {
					near?.disconnect();
					near = watch("600px");
				}, later);
			}
			return () => clearTimeout(timer);
		},
	]);
}
