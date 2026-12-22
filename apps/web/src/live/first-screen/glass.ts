// Clear glass that bends what is behind it. Browsers that can't do this keep the plain blur of the stylesheet.
import type { Stop } from "../parts";
import { bend } from "./rules";

/**
 * Only Chromium draws an SVG filter behind an element. The others accept the CSS and show no glass at all,
 * so `CSS.supports` can't tell. Not in TypeScript's own types yet.
 */
function canBend(): boolean {
	const { userAgentData } = navigator as {
		userAgentData?: { brands: { brand: string }[] };
	};
	return Boolean(
		userAgentData?.brands.some(({ brand }) => brand === "Chromium"),
	);
}

function make(name: string, attributes: Record<string, string | number>) {
	const el = document.createElementNS("http://www.w3.org/2000/svg", name);
	for (const [key, value] of Object.entries(attributes)) {
		el.setAttribute(key, String(value));
	}
	return el;
}

/** Fits the filter to the size of its glass. */
function fit(filter: Element, glass: HTMLElement) {
	const { offsetWidth: width, offsetHeight: height } = glass;
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const pen = canvas.getContext("2d");
	if (!width || !height || !pen) return;
	const corner = Number.parseFloat(getComputedStyle(glass).borderTopLeftRadius);
	const map = new ImageData(bend(width, height, corner), width, height);
	pen.putImageData(map, 0, 0);
	const area = { x: 0, y: 0, width, height };
	for (const [key, value] of Object.entries(area)) {
		filter.setAttribute(key, String(value));
	}
	filter.replaceChildren(
		make("feImage", { ...area, href: canvas.toDataURL(), result: "map" }),
		make("feGaussianBlur", {
			in: "SourceGraphic",
			stdDeviation: 1.2,
			result: "soft",
		}),
		make("feDisplacementMap", {
			in: "soft",
			in2: "map",
			scale: Math.min(90, height * 1.1),
			xChannelSelector: "R",
			yChannelSelector: "G",
		}),
	);
	// Not `glass.style`: Chromium then leaves an empty attribute behind when it is removed.
	const style = `backdrop-filter: url(#${filter.id}) saturate(1.5)`;
	glass.setAttribute("style", style);
}

export function startGlass(): Stop {
	if (!canBend()) return () => {};
	// Not `display: none`: then the filters in it wouldn't work.
	const svg = make("svg", { width: 0, height: 0, "aria-hidden": "true" });
	svg.style.position = "absolute";
	const filters = new Map<Element, Element>();
	const size = new ResizeObserver((entries) => {
		for (const { target } of entries) {
			const filter = filters.get(target);
			if (filter) fit(filter, target as HTMLElement);
		}
	});
	document.querySelectorAll<HTMLElement>(".s-glass").forEach((glass, i) => {
		const filter = make("filter", {
			id: `glass-${i}`,
			filterUnits: "userSpaceOnUse",
			"color-interpolation-filters": "sRGB",
		});
		svg.append(filter);
		filters.set(glass, filter);
		size.observe(glass);
	});
	document.body.append(svg);
	return () => {
		size.disconnect();
		svg.remove();
		for (const glass of filters.keys()) glass.removeAttribute("style");
	};
}
