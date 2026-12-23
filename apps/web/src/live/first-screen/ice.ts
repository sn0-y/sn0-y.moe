// The ice behind the first screen: floes on a canvas, in place of the picture, that part around the pointer.
import { onThemeChange } from "../kit";
import { type Stop, startAll } from "../parts";
import { follow } from "./follow";
import { bounds, breakIce, type Floe, type Point, partIce } from "./rules";

/** From the approved page. `top` runs from the lit corner to the other, and `side` shows below the floe. */
const COLOURS = {
	light: {
		top: ["#e2fdfe", "#b2eff6"],
		edge: "#ffffff",
		side: "#5cc5da",
		crack: 0.5,
		rim: 1,
	},
	dark: {
		top: ["#1c549f", "#123c80"],
		edge: "#5fa3ee",
		side: "#071c46",
		crack: 0.16,
		rim: 0.7,
	},
} as const;

/** How thick the ice is, and the room its picture needs around it. */
const THICK = 7;
const ROOM = 10;

type Picture = { image: HTMLCanvasElement; x: number; y: number };

/** The outline with its corners rounded off. */
function round(outline: Point[]): Path2D {
	const path = new Path2D();
	const towards = (a: Point, b: Point) =>
		[a.x + (b.x - a.x) * 0.2, a.y + (b.y - a.y) * 0.2] as const;
	outline.forEach((corner, i) => {
		const before = outline.at(i - 1) as Point;
		const after = outline[(i + 1) % outline.length] as Point;
		if (i) path.lineTo(...towards(corner, before));
		else path.moveTo(...towards(corner, before));
		path.quadraticCurveTo(corner.x, corner.y, ...towards(corner, after));
	});
	path.closePath();
	return path;
}

/** Draws a floe once. Moving it then only moves this picture. */
function paint({ outline, cracks }: Floe, scale: number): Picture {
	const dark = document.documentElement.dataset.theme?.endsWith("dark");
	const colours = COLOURS[dark ? "dark" : "light"];
	const { left, top, right, bottom } = bounds(outline);
	const width = right - left;
	const height = bottom - top;
	const image = document.createElement("canvas");
	image.width = Math.ceil((width + 2 * ROOM) * scale);
	image.height = Math.ceil((height + THICK + 2 * ROOM) * scale);
	const pen = image.getContext("2d");
	const x = left - ROOM;
	const y = top - ROOM;
	if (!pen) return { image, x, y };
	pen.scale(scale, scale);
	pen.translate(-x, -y);

	const shape = round(outline);
	pen.translate(0, THICK);
	pen.fillStyle = colours.side;
	pen.fill(shape);
	pen.translate(0, -THICK);

	const light = pen.createLinearGradient(left, top, left + width * 0.7, bottom);
	light.addColorStop(0, colours.top[0]);
	light.addColorStop(1, colours.top[1]);
	pen.fillStyle = light;
	pen.fill(shape);

	pen.clip(shape);
	pen.strokeStyle = colours.edge;
	pen.globalAlpha = colours.crack;
	for (const crack of cracks) {
		pen.beginPath();
		for (const point of crack) pen.lineTo(point.x, point.y);
		pen.stroke();
	}
	pen.globalAlpha = colours.rim;
	pen.lineWidth = 3;
	pen.stroke(shape);
	return { image, x, y };
}

export function startIce(): Stop {
	const el = document.querySelector<HTMLElement>(".s-ice");
	const canvas = document.createElement("canvas");
	canvas.setAttribute("aria-hidden", "true");
	const pen = canvas.getContext("2d");
	if (!el || !pen) return () => {};

	let width = 0;
	let height = 0;
	let lastWidth = 0;
	let lastHeight = 0;
	let scale = 1;
	let paintedDark: boolean | undefined;
	let floes: Floe[] = [];
	let pictures: Picture[] = [];

	const draw = () => {
		pen.setTransform(scale, 0, 0, scale, 0, 0);
		pen.clearRect(0, 0, width, height);
		floes.forEach(({ middle, x, y, turn }, i) => {
			const picture = pictures[i];
			if (!picture) return;
			const { image } = picture;
			pen.save();
			pen.translate(middle.x + x.at, middle.y + y.at);
			pen.rotate(turn.at);
			pen.drawImage(
				image,
				picture.x - middle.x,
				picture.y - middle.y,
				image.width / scale,
				image.height / scale,
			);
			pen.restore();
		});
	};
	const { wake, stop } = follow(el, ({ pointer, dt, still }) => {
		const box = canvas.getBoundingClientRect();
		const y = pointer ? pointer.y - box.top : 0;
		// The ice lets go a little below the first screen, not at its edge.
		const over =
			pointer && y > -80 && y < height + 80
				? {
						at: { x: pointer.x - box.left, y },
						lean: {
							x: (pointer.x / innerWidth) * 2 - 1,
							y: (pointer.y / innerHeight) * 2 - 1,
						},
					}
				: undefined;
		const moving = partIce(floes, width, over, dt, still);
		draw();
		return moving;
	});

	// Draws at once: a canvas is empty after a new size, and would blink until the next frame.
	// Skips theme flips that keep light/dark unchanged (such as frozen -> live).
	const repaint = (force = false) => {
		const dark = Boolean(
			document.documentElement.dataset.theme?.endsWith("dark"),
		);
		if (!force && dark === paintedDark) return;
		paintedDark = dark;
		pictures = floes.map((floe) => paint(floe, scale));
		draw();
	};
	const resize = () => {
		const nextWidth = el.clientWidth;
		const nextHeight = el.clientHeight;
		if (!nextWidth || !nextHeight) return;
		if (nextWidth === lastWidth && nextHeight === lastHeight) return;
		lastWidth = nextWidth;
		lastHeight = nextHeight;
		width = nextWidth;
		height = nextHeight;
		// Sharper than this costs memory and can't be seen on ice.
		scale = Math.min(1.5, devicePixelRatio);
		canvas.width = width * scale;
		canvas.height = height * scale;
		floes = breakIce(width, height);
		repaint(true);
		wake();
	};
	const size = new ResizeObserver(resize);
	return startAll([
		() => stop,
		() => onThemeChange(() => repaint()),
		() => {
			el.append(canvas);
			return () => canvas.remove();
		},
		() => {
			size.observe(el);
			return () => size.disconnect();
		},
		() => {
			resize();
			return () => {};
		},
	]);
}
