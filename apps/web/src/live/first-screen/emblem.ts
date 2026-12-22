// The emblem on the first screen: its pieces drift apart, lean away from the pointer and burst when pressed.
import { reducedMotion } from "../kit";
import type { Stop } from "../parts";
import { follow } from "./follow";
import {
	breakEmblem,
	burst,
	EMBLEM,
	moveEmblem,
	type Point,
	turned,
} from "./rules";

/** The corners of a piece, from the line around it. The core has none here: it is cut by a clip path. */
function corners(piece: Element): Point[] | undefined {
	if (piece.querySelector("[clip-path]")) return;
	const line = piece.querySelector(".f-e")?.getAttribute("d") ?? "";
	return [...line.matchAll(/([\d.]+) ([\d.]+)/g)].map(([, x, y]) => ({
		x: Number(x),
		y: Number(y),
	}));
}

export function startEmblem(): Stop {
	const button = document.querySelector<HTMLElement>(".s-shards");
	const svg = button?.querySelector("svg");
	if (!button || !svg) return () => {};
	const pieces = [...svg.querySelectorAll(":scope > g")];
	const shards = breakEmblem(pieces.map(corners));

	const { wake, stop } = follow(svg, ({ pointer, dt, still }) => {
		const box = svg.getBoundingClientRect();
		const units = EMBLEM.size / box.width;
		const at = pointer && {
			x: (pointer.x - box.left) * units + EMBLEM.corner,
			y: (pointer.y - box.top) * units + EMBLEM.corner,
		};
		const moving = moveEmblem(shards, at, dt, still);
		shards.forEach((shard, i) => {
			const { middle, x, y } = shard;
			const move = `translate(${x.at.toFixed(1)} ${y.at.toFixed(1)})`;
			const turn = `rotate(${turned(shard).toFixed(2)} ${middle.x.toFixed(1)} ${middle.y.toFixed(1)})`;
			pieces[i]?.setAttribute("transform", `${move} ${turn}`);
		});
		return moving;
	});
	const press = () => {
		if (reducedMotion()) return;
		burst(shards, 34);
		wake();
	};
	button.addEventListener("click", press);
	burst(shards, 26);
	return () => {
		button.removeEventListener("click", press);
		stop();
		for (const piece of pieces) piece.removeAttribute("transform");
	};
}
